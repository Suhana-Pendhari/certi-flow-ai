import crypto from 'crypto';
import CertificateDesign from '../models/CertificateDesign.js';
import GeneratedCertificate from '../models/GeneratedCertificate.js';
import { generateCertificatePDF, buildCertificateFileName } from '../services/pdfService.js';
import { readSavedCertificatePDF, saveLocalCertificatePDF, uploadCertificatePDF } from '../services/cloudinaryService.js';

const withoutPdfBuffer = (cert) => {
  const plain = typeof cert.toObject === 'function' ? cert.toObject() : { ...cert };
  delete plain.pdfBuffer;
  return plain;
};

const saveGeneratedCertificate = async ({ userId, designId, batchId, student, design }) => {
  const fileName = buildCertificateFileName(student.name, student.email);
  const payload = typeof design.toObject === 'function' ? design.toObject() : design;
  let pdfBuffer;
  try {
    ({ pdfBuffer } = await generateCertificatePDF(payload, student.name, fileName));
  } catch (err) {
    throw new Error(`Could not create PDF for ${student.name}: ${err.message}`);
  }
  if (!pdfBuffer?.length) {
    throw new Error('PDF generation produced an empty file');
  }

  const uploadResult = await uploadCertificatePDF(pdfBuffer, {
    userId: userId.toString(),
    batchId,
    fileName,
  });

  const cert = await GeneratedCertificate.create({
    userId,
    designId: design._id,
    batchId,
    studentName: student.name,
    studentEmail: student.email,
    fileName,
    pdfBuffer,
    cloudinaryUrl: uploadResult.secure_url,
    cloudinaryPublicId: uploadResult.public_id,
    filePath: uploadResult.filePath || uploadResult.secure_url,
    localFilePath: uploadResult.local_path || '',
    generationStatus: 'generated',
    emailStatus: 'pending',
  });

  const remoteUrl = uploadResult.secure_url || '';
  if (!/^https?:\/\//i.test(remoteUrl)) {
    const viewPath = `/api/generated-certificates/${cert._id}/pdf`;
    cert.cloudinaryUrl = viewPath;
    cert.filePath = viewPath;
    await cert.save();
  }

  return cert;
};

export const generateCertificates = async (req, res) => {
  try {
    const { designId, students } = req.body;
    if (!designId || !students?.length) {
      return res.status(400).json({ message: 'Design ID and valid students are required' });
    }

    const design = await CertificateDesign.findOne({ _id: designId, userId: req.user._id });
    if (!design) return res.status(404).json({ message: 'Certificate design not found' });

    const validStudents = students.filter((s) => s.name && s.email && s.status !== 'Invalid');
    if (validStudents.length === 0) {
      return res.status(400).json({ message: 'No valid students to generate certificates for' });
    }

    const batchId = crypto.randomUUID();
    const results = [];

    for (const student of validStudents) {
      try {
        const cert = await saveGeneratedCertificate({
          userId: req.user._id,
          designId,
          batchId,
          student,
          design,
        });
        results.push({ ...withoutPdfBuffer(cert), success: true });
      } catch (err) {
        results.push({
          studentName: student.name,
          studentEmail: student.email,
          success: false,
          error: err.message,
        });
      }
    }

    const generated = results.filter((r) => r.success).length;
    res.json({
      batchId,
      total: validStudents.length,
      generated,
      failed: validStudents.length - generated,
      certificates: results.filter((r) => r.success),
    });
  } catch (error) {
    console.error('Generation error:', error.message);
    res.status(500).json({ message: error.message || 'Certificate generation failed' });
  }
};

export const generateSingleCertificate = async (req, res) => {
  try {
    const { designId, student, batchId } = req.body;
    if (!designId || !student?.name || !student?.email) {
      return res.status(400).json({ message: 'Design ID and student name/email are required' });
    }
    if (!batchId) {
      return res.status(400).json({ message: 'Batch ID is required' });
    }

    const design = await CertificateDesign.findOne({ _id: designId, userId: req.user._id });
    if (!design) return res.status(404).json({ message: 'Certificate design not found' });

    const cert = await saveGeneratedCertificate({
      userId: req.user._id,
      designId,
      batchId,
      student,
      design,
    });

    res.status(201).json(withoutPdfBuffer(cert));
  } catch (error) {
    console.error('Single generation error:', error.message);
    res.status(500).json({ message: error.message || 'Certificate generation failed' });
  }
};

const safeFileName = (fileName = '') => {
  const decoded = decodeURIComponent(fileName);
  if (!decoded || decoded.includes('..') || decoded.includes('/') || decoded.includes('\\')) return '';
  return decoded;
};

const sendPdf = (res, buffer, fileName) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('Content-Disposition', `inline; filename="${String(fileName).replace(/"/g, '')}"`);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  res.send(buffer);
};

const loadCertificateBuffer = async (cert, { userId, batchId, fileName }) => {
  let buffer = cert?.pdfBuffer?.length ? Buffer.from(cert.pdfBuffer) : null;
  if (!buffer) {
    buffer = await readSavedCertificatePDF({
      userId,
      batchId,
      fileName,
      localFilePath: cert?.localFilePath,
    });
  }

  if (!buffer && cert?.designId) {
    const design = typeof cert.designId.toObject === 'function' ? cert.designId.toObject() : cert.designId;
    ({ pdfBuffer: buffer } = await generateCertificatePDF(design, cert.studentName, fileName));
    if (buffer?.length) {
      await GeneratedCertificate.updateOne({ _id: cert._id }, { pdfBuffer: buffer });
      await saveLocalCertificatePDF(buffer, { userId, batchId, fileName });
    }
  }

  return buffer?.length ? buffer : null;
};

export const serveCertificatePdf = async (req, res) => {
  try {
    const fileName = safeFileName(req.params.fileName);
    const { userId, batchId } = req.params;
    if (!fileName || !userId || !batchId) {
      return res.status(400).type('text/plain').send('Invalid certificate link');
    }

    const cert = await GeneratedCertificate.findOne({ userId, batchId, fileName })
      .select('+pdfBuffer')
      .populate('designId');
    const buffer = await loadCertificateBuffer(cert, { userId, batchId, fileName });
    if (!buffer) {
      return res.status(404).type('text/plain').send('Certificate PDF was not found');
    }
    sendPdf(res, buffer, fileName);
  } catch (error) {
    console.error('Certificate file error:', error.message);
    res.status(500).type('text/plain').send(error.message || 'Could not open certificate');
  }
};

export const serveGeneratedCertificateById = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id || '')) {
      return res.status(400).type('text/plain').send('Invalid certificate link');
    }

    const cert = await GeneratedCertificate.findById(req.params.id).select('+pdfBuffer').populate('designId');
    if (!cert) return res.status(404).type('text/plain').send('Certificate PDF was not found');

    const buffer = await loadCertificateBuffer(cert, {
      userId: cert.userId,
      batchId: cert.batchId,
      fileName: cert.fileName,
    });
    if (!buffer) {
      return res.status(404).type('text/plain').send('Certificate PDF was not found');
    }
    sendPdf(res, buffer, cert.fileName);
  } catch (error) {
    console.error('Certificate file error:', error.message);
    res.status(500).type('text/plain').send(error.message || 'Could not open certificate');
  }
};

export const getGeneratedCertificates = async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.batchId) filter.batchId = req.query.batchId;
    if (req.query.designId) filter.designId = req.query.designId;

    const certificates = await GeneratedCertificate.find(filter)
      .populate('designId', 'name title eventName organization')
      .sort({ createdAt: -1 });

    res.json(certificates);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch generated certificates' });
  }
};
