import { Router } from 'express';
import multer from 'multer';
import { uploadStudents } from '../controllers/studentController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.csv', '.xlsx', '.xls'];
    const ext = file.originalname.split('.').pop().toLowerCase();
    if (allowed.includes(`.${ext}`)) cb(null, true);
    else cb(new Error('Only CSV and Excel files are allowed'));
  },
});

router.use(protect);
router.post('/upload', upload.single('file'), uploadStudents);

export default router;
