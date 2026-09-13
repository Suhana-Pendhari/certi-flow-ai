import { Router } from 'express';
import {
  createCertificate,
  getCertificates,
  getCertificateById,
  updateCertificate,
  deleteCertificate,
  getDashboardStats,
} from '../controllers/certificateController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.post('/', createCertificate);
router.get('/', getCertificates);
router.get('/:id', getCertificateById);
router.put('/:id', updateCertificate);
router.delete('/:id', deleteCertificate);

export default router;
