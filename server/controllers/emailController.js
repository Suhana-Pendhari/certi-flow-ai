import GeneratedCertificate from '../models/GeneratedCertificate.js';
import CertificateDesign from '../models/CertificateDesign.js';
import { sendCertificateEmail } from '../services/emailService.js';

export const sendSingleEmail = async (req, res) => {
  try {
    const { certificateId } = req.body;
    const cert = await GeneratedCertificate.findOne({ _id: certificateId, userId: req.user._id })
      .select('+pdfBuffer')
      .populate('designId');
    if (!cert) return res.status(404).json({ message: 'Certificate not found' });

    const design = cert.designId;
    const designPayload = design?.toObject ? design.toObject() : design;
    await GeneratedCertificate.findByIdAndUpdate(cert._id, { emailStatus: 'sending' });

    try {
      const sent = await sendCertificateEmail({
        studentName: cert.studentName,
        studentEmail: cert.studentEmail,
        filePath: cert.filePath,
        localFilePath: cert.localFilePath,
        cloudinaryUrl: cert.cloudinaryUrl,
        pdfBuffer: cert.pdfBuffer,
        fileName: cert.fileName,
        eventName: design?.eventName,
        organization: design?.organization,
        certificateTitle: design?.title,
        design: designPayload,
      });
      if (!cert.pdfBuffer?.length && sent.pdfBuffer?.length) {
        await GeneratedCertificate.updateOne({ _id: cert._id }, { pdfBuffer: sent.pdfBuffer });
      }

      await GeneratedCertificate.findByIdAndUpdate(cert._id, { emailStatus: 'sent', emailError: '' });
      res.json({ success: true, message: 'Email sent successfully' });
    } catch (err) {
      await GeneratedCertificate.findByIdAndUpdate(cert._id, {
        emailStatus: 'failed',
        emailError: err.message,
      });
      res.status(500).json({ success: false, message: err.message });
    }
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to send email' });
  }
};

export const sendAllEmails = async (req, res) => {
  try {
    const { batchId, certificateIds } = req.body;
    const filter = { userId: req.user._id, emailStatus: { $in: ['pending', 'failed'] } };
    if (batchId) filter.batchId = batchId;
    if (certificateIds?.length) filter._id = { $in: certificateIds };

    const certificates = await GeneratedCertificate.find(filter).select('+pdfBuffer').populate('designId');
    if (certificates.length === 0) {
      return res.json({ sent: 0, failed: 0, results: [], message: 'No certificates to send' });
    }

    const results = [];
    for (const cert of certificates) {
      const design = cert.designId;
      await GeneratedCertificate.findByIdAndUpdate(cert._id, { emailStatus: 'sending' });

      try {
        const sent = await sendCertificateEmail({
          studentName: cert.studentName,
          studentEmail: cert.studentEmail,
          filePath: cert.filePath,
          localFilePath: cert.localFilePath,
          cloudinaryUrl: cert.cloudinaryUrl,
          pdfBuffer: cert.pdfBuffer,
          fileName: cert.fileName,
          eventName: design?.eventName,
          organization: design?.organization,
          certificateTitle: design?.title,
          design: design?.toObject ? design.toObject() : design,
        });
        if (!cert.pdfBuffer?.length && sent.pdfBuffer?.length) {
          await GeneratedCertificate.updateOne({ _id: cert._id }, { pdfBuffer: sent.pdfBuffer });
        }

        await GeneratedCertificate.findByIdAndUpdate(cert._id, { emailStatus: 'sent', emailError: '' });
        results.push({ id: cert._id, studentName: cert.studentName, status: 'sent' });
      } catch (err) {
        await GeneratedCertificate.findByIdAndUpdate(cert._id, {
          emailStatus: 'failed',
          emailError: err.message,
        });
        results.push({
          id: cert._id,
          studentName: cert.studentName,
          status: 'failed',
          error: err.message,
        });
      }
    }

    const sent = results.filter((r) => r.status === 'sent').length;
    const failed = results.filter((r) => r.status === 'failed').length;

    res.json({ sent, failed, total: results.length, results });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to send emails' });
  }
};

export const retryFailedEmails = async (req, res) => {
  req.body.certificateIds = req.body.certificateIds;
  return sendAllEmails(req, res);
};
