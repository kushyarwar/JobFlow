import { Router } from 'express';
import { handleListWorkers, handleWorkerHeartbeat } from '../controllers/workerController';

const router = Router();

router.get('/', handleListWorkers);
router.post('/:id/heartbeat', handleWorkerHeartbeat);

export { router as workerRoutes };
