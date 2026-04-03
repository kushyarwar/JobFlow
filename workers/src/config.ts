import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// __dirname = workers/src — so ../../backend/results = JobFlow/backend/results
const PROJECT_ROOT = path.resolve(__dirname, '../..');

export const config = {
  WORKER_ID: process.env.WORKER_ID || `worker-${process.pid}`,
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT || '6379', 10),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || '',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://jobflow:jobflow@localhost:5432/jobflow',
  API_BASE_URL: process.env.API_BASE_URL || 'http://localhost:4000',
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.join(PROJECT_ROOT, 'backend/uploads'),
  RESULTS_DIR: process.env.RESULTS_DIR || path.join(PROJECT_ROOT, 'backend/results'),
  CONCURRENCY: parseInt(process.env.WORKER_CONCURRENCY || '2', 10),
};

export const redisConfig = {
  host: config.REDIS_HOST,
  port: config.REDIS_PORT,
  password: config.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null as null,
  enableReadyCheck: false,
};
