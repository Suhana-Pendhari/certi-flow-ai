import { Router } from 'express';
import {
  generateCertificates,
  generateSingleCertificate,
  getGeneratedCertificates,
} from '../controllers/generateController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/', generateCertificates);
router.post('/single', generateSingleCertificate);
router.get('/', getGeneratedCertificates);

export default router;
