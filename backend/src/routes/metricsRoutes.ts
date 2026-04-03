import { Router } from 'express';
import { handleGetDashboardMetrics, handleGetQueueMetrics } from '../controllers/metricsController';

const router = Router();

router.get('/dashboard', handleGetDashboardMetrics);
router.get('/queue', handleGetQueueMetrics);

export { router as metricsRoutes };
