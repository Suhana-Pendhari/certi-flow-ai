import { Router } from 'express';
import { sendSingleEmail, sendAllEmails, retryFailedEmails } from '../controllers/emailController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/send', sendSingleEmail);
router.post('/send-all', sendAllEmails);
router.post('/retry', retryFailedEmails);

export default router;
