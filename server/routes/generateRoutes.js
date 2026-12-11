import { Router } from 'express';
import {
  generateCertificates,
  generateSingleCertificate,
  getGeneratedCertificates,
  serveGeneratedCertificateById,
} from '../controllers/generateController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Public route — must be registered before protect middleware so
// direct browser navigation (no Authorization header) works in production.
router.get('/:id/pdf', serveGeneratedCertificateById);

router.use(protect);

router.post('/', generateCertificates);
router.post('/single', generateSingleCertificate);
router.get('/', getGeneratedCertificates);

export default router;
