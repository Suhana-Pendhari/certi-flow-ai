import { Router } from 'express';
import { generateDesign, generateEmailContent } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/generate-design', generateDesign);
router.post('/generate-email', generateEmailContent);

export default router;
