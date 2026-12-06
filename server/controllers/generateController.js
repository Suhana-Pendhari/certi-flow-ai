import crypto from 'crypto';
import CertificateDesign from '../models/CertificateDesign.js';
import GeneratedCertificate from '../models/GeneratedCertificate.js';
import { generateCertificatePDF, buildCertificateFileName } from '../services/pdfService.js';
import { uploadCertificatePDF } from '../services/cloudinaryService.js';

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

  return GeneratedCertificate.create({
    userId,
    designId: design._id,
    batchId,
    studentName: student.name,
    studentEmail: student.email,
    fileName,
    cloudinaryUrl: uploadResult.secure_url,
    cloudinaryPublicId: uploadResult.public_id,
    filePath: uploadResult.filePath || uploadResult.secure_url,
    localFilePath: uploadResult.local_path || '',
    generationStatus: 'generated',
    emailStatus: 'pending',
  });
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
        results.push({ ...cert.toObject(), success: true });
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

    res.status(201).json(cert);
  } catch (error) {
    console.error('Single generation error:', error.message);
    res.status(500).json({ message: error.message || 'Certificate generation failed' });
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
