import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import {
  handleCreateJob,
  handleGetJob,
  handleListJobs,
  handleGetJobResult,
  handleRetryJob,
  handleGetJobStats,
  handleSeedJobs,
  handleListDlqJobs,
  handleRecoverDlqJob,
} from '../controllers/jobController';

const storage = multer.diskStorage({
  destination: env.UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
});

// 10 job submissions per IP per hour
const jobSubmitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'TOO_MANY_JOBS',
    message: 'You have submitted too many jobs. Limit: 10 per hour.',
  },
});

const router = Router();

router.get('/stats', handleGetJobStats);
router.post('/seed', handleSeedJobs);
router.get('/dlq', handleListDlqJobs);
router.post('/dlq/:id/recover', handleRecoverDlqJob);
router.get('/', handleListJobs);
router.post('/', jobSubmitLimiter, upload.single('file'), handleCreateJob);
router.get('/:id', handleGetJob);
router.get('/:id/result', handleGetJobResult);
router.post('/:id/retry', handleRetryJob);

export { router as jobRoutes };
