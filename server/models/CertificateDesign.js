import mongoose from 'mongoose';

const certificateDesignSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    template: { type: String, required: true, default: 'classic-gold' },
    title: { type: String, default: 'Certificate of Completion' },
    subtitle: { type: String, default: '' },
    description: { type: String, default: 'This certificate is proudly presented to' },
    organization: { type: String, default: '' },
    eventName: { type: String, default: '' },
    date: { type: String, default: '' },
    issuerName: { type: String, default: '' },
    signatureText: { type: String, default: '' },
    certificateIdPrefix: { type: String, default: 'CERT' },
    designSettings: {
      primaryColor: { type: String, default: '#F97316' },
      secondaryColor: { type: String, default: '#111111' },
      fontFamily: { type: String, default: 'Georgia, serif' },
      borderStyle: { type: String, default: 'double' },
    },
  },
  { timestamps: true }
);

export default mongoose.model('CertificateDesign', certificateDesignSchema);
