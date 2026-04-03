import { Worker, Job } from 'bullmq';
import { config, redisConfig } from './config';
import { logger } from './logger';
import { updateJobStatus, addJobLog, prisma } from './db';
import { processImageJob } from './imageWorker';
import { processCsvJob } from './csvWorker';
import { processReportJob } from './reportWorker';

const JOB_QUEUE_NAME = 'job-processing';

// Report heartbeat to API
async function sendHeartbeat(status: string, cpuUsage: number) {
  try {
    await fetch(`${config.API_BASE_URL}/api/workers/${config.WORKER_ID}/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        cpu_usage: cpuUsage,
        memory_used: process.memoryUsage().heapUsed / 1024 / 1024 / 1024,
        memory_total: 8,
      }),
    });
  } catch {
    // Silently ignore heartbeat failures
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, jobId: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Job ${jobId} timed out after ${ms / 1000}s`)), ms)
    ),
  ]);
}

async function processJob(job: Job): Promise<unknown> {
  const { jobId, jobType, timeoutMs } = job.data;
  const timeout: number = typeof timeoutMs === 'number' ? timeoutMs : 5 * 60 * 1000;
  logger.info(`Processing job: ${jobId} | type: ${jobType} | attempt: ${job.attemptsMade + 1} | timeout: ${timeout / 1000}s`);

  await sendHeartbeat('active', Math.random() * 60 + 20);

  try {
    let resultPromise: Promise<unknown>;
    switch (jobType) {
      case 'image_processing':
        resultPromise = processImageJob(job);
        break;
      case 'csv_analysis':
        resultPromise = processCsvJob(job);
        break;
      case 'report_generation':
        resultPromise = processReportJob(job);
        break;
      default:
        throw new Error(`Unknown job type: ${jobType}`);
    }
    return await withTimeout(resultPromise, timeout, jobId);
  } catch (err) {
    const isLastAttempt = job.attemptsMade >= (job.opts.attempts || 3) - 1;

    if (isLastAttempt) {
      const reason = String(err);
      await updateJobStatus(jobId, 'failed', {
        retry_count: job.attemptsMade + 1,
        in_dlq: true,
        dlq_reason: reason.slice(0, 1000), // cap to avoid giant strings
      });
      await addJobLog(jobId, 'error', `Job moved to dead letter queue after ${job.attemptsMade + 1} failed attempts: ${reason}`);
    } else {
      await addJobLog(
        jobId,
        'warn',
        `Attempt ${job.attemptsMade + 1} failed. Retrying... Error: ${String(err)}`
      );
    }

    throw err;
  }
}

const worker = new Worker(JOB_QUEUE_NAME, processJob, {
  connection: redisConfig,
  concurrency: config.CONCURRENCY,
});

worker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed successfully`);
  sendHeartbeat('active', Math.random() * 40 + 10);
});

worker.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed: ${err.message}`);
});

worker.on('error', (err) => {
  logger.error('Worker error:', err);
});

worker.on('active', (job) => {
  logger.debug(`Job ${job.id} is now active`);
});

// Heartbeat interval
const heartbeatInterval = setInterval(() => {
  sendHeartbeat('active', Math.random() * 50 + 10);
}, 30000);

async function shutdown() {
  logger.info(`Worker ${config.WORKER_ID} shutting down...`);
  clearInterval(heartbeatInterval);
  await sendHeartbeat('idle', 0);
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

logger.info(`Worker ${config.WORKER_ID} started | concurrency: ${config.CONCURRENCY} | queue: ${JOB_QUEUE_NAME}`);
sendHeartbeat('active', 5);
