import { Router } from 'express';
import { generateDesign } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/generate-design', generateDesign);

export default router;
