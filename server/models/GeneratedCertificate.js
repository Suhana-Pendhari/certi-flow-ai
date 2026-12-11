import mongoose from 'mongoose';

const generatedCertificateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    designId: { type: mongoose.Schema.Types.ObjectId, ref: 'CertificateDesign', required: true },
    batchId: { type: String, required: true },
    studentName: { type: String, required: true },
    studentEmail: { type: String, required: true },
    filePath: { type: String, default: '' },
    localFilePath: { type: String, default: '' },
    cloudinaryUrl: { type: String, default: '' },
    cloudinaryPublicId: { type: String, default: '' },
    fileName: { type: String, required: true },
    pdfBuffer: { type: Buffer, select: false },
    generationStatus: {
      type: String,
      enum: ['pending', 'generated', 'failed'],
      default: 'generated',
    },
    emailStatus: {
      type: String,
      enum: ['pending', 'sending', 'sent', 'failed'],
      default: 'pending',
    },
    emailError: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('GeneratedCertificate', generatedCertificateSchema);
