import 'express-async-errors';
import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env';
import { logger } from './utils/logger';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import { apiKeyAuth } from './middleware/apiKeyAuth';
import { jobRoutes } from './routes/jobRoutes';
import { metricsRoutes } from './routes/metricsRoutes';
import { workerRoutes } from './routes/workerRoutes';
import { redisConnection } from './config/redis';
import { prisma } from './config/database';
import { initSocket } from './socket';
import { registry } from './metrics/prometheus';

const app = express();

// Security & parsing middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Static file serving for results
app.use('/results', express.static(env.RESULTS_DIR));
app.use('/uploads', express.static(env.UPLOAD_DIR));

// Prometheus metrics endpoint (no auth — standard practice for scraping)
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
});

// API key auth applied to all /api/* routes
app.use('/api', apiKeyAuth);

// API Routes
app.use('/api/jobs', jobRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/workers', workerRoutes);

// Health check
app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redisPing = await redisConnection.ping();
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        redis: redisPing === 'PONG' ? 'connected' : 'error',
      },
    });
  } catch (err) {
    res.status(503).json({ status: 'unhealthy', error: String(err) });
  }
});

app.use(errorHandler);

const httpServer = createServer(app);
initSocket(httpServer);

async function bootstrap() {
  try {
    await redisConnection.connect();
    await prisma.$connect();
    logger.info('Database connected');

    httpServer.listen(env.PORT, () => {
      logger.info(`JobFlow API running on port ${env.PORT} [${env.NODE_ENV}]`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  await redisConnection.quit();
  process.exit(0);
});

bootstrap();

export default app;
