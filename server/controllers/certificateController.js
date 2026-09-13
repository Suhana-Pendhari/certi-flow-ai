import CertificateDesign from '../models/CertificateDesign.js';
import GeneratedCertificate from '../models/GeneratedCertificate.js';

export const createCertificate = async (req, res) => {
  try {
    const design = await CertificateDesign.create({ ...req.body, userId: req.user._id });
    res.status(201).json(design);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to save certificate design' });
  }
};

export const getCertificates = async (req, res) => {
  try {
    const designs = await CertificateDesign.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(designs);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch certificates' });
  }
};

export const getCertificateById = async (req, res) => {
  try {
    const design = await CertificateDesign.findOne({ _id: req.params.id, userId: req.user._id });
    if (!design) return res.status(404).json({ message: 'Certificate design not found' });
    res.json(design);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch certificate' });
  }
};

export const updateCertificate = async (req, res) => {
  try {
    const design = await CertificateDesign.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!design) return res.status(404).json({ message: 'Certificate design not found' });
    res.json(design);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update certificate' });
  }
};

export const deleteCertificate = async (req, res) => {
  try {
    const design = await CertificateDesign.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!design) return res.status(404).json({ message: 'Certificate design not found' });
    res.json({ message: 'Certificate design deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete certificate' });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const [totalDesigns, totalGenerated, totalSent] = await Promise.all([
      CertificateDesign.countDocuments({ userId: req.user._id }),
      GeneratedCertificate.countDocuments({ userId: req.user._id }),
      GeneratedCertificate.countDocuments({ userId: req.user._id, emailStatus: 'sent' }),
    ]);
    res.json({ totalDesigns, totalGenerated, totalSent });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch stats' });
  }
};
