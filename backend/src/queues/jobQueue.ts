import { Queue, QueueEvents } from 'bullmq';
import { redisConfig } from '../config/redis';
import { logger } from '../utils/logger';
import { emitJobUpdate } from '../socket';
import { jobsGauge, queueSizeGauge, jobDurationHistogram } from '../metrics/prometheus';
import { prisma } from '../config/database';

export const JOB_QUEUE_NAME = 'job-processing';

export const jobQueue = new Queue(JOB_QUEUE_NAME, {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 500 },
  },
});

export const queueEvents = new QueueEvents(JOB_QUEUE_NAME, {
  connection: redisConfig,
});

queueEvents.on('completed', async ({ jobId }) => {
  logger.info(`Job ${jobId} completed`);
  try {
    const job = await prisma.job.findUnique({ where: { id: jobId }, select: { job_type: true, duration_ms: true } });
    if (job?.duration_ms) {
      jobDurationHistogram.observe({ job_type: job.job_type, status: 'completed' }, job.duration_ms / 1000);
    }
    jobsGauge.set({ status: 'completed' }, await prisma.job.count({ where: { status: 'completed' } }));
  } catch { /* non-critical */ }
  emitJobUpdate(jobId, { status: 'completed', progress: 100 });
});

queueEvents.on('failed', async ({ jobId, failedReason }) => {
  logger.warn(`Job ${jobId} failed: ${failedReason}`);
  try {
    const job = await prisma.job.findUnique({ where: { id: jobId }, select: { job_type: true, duration_ms: true } });
    if (job?.duration_ms) {
      jobDurationHistogram.observe({ job_type: job.job_type, status: 'failed' }, job.duration_ms / 1000);
    }
    jobsGauge.set({ status: 'failed' }, await prisma.job.count({ where: { status: 'failed' } }));
  } catch { /* non-critical */ }
  emitJobUpdate(jobId, { status: 'failed', failedReason });
});

queueEvents.on('progress', ({ jobId, data }) => {
  logger.debug(`Job ${jobId} progress: ${data}%`);
  emitJobUpdate(jobId, { progress: data });
});

queueEvents.on('active', ({ jobId }) => {
  emitJobUpdate(jobId, { status: 'processing' });
  queueSizeGauge.set(0); // updated by getQueueMetrics()
});

// Timeout per job type (ms). Jobs that exceed this are killed and marked failed.
const JOB_TIMEOUTS: Record<string, number> = {
  image_processing:   5 * 60 * 1000, // 5 minutes
  csv_analysis:       5 * 60 * 1000,
  report_generation: 10 * 60 * 1000, // 10 minutes
};

// Map string priority label → BullMQ numeric priority (lower = higher priority)
const PRIORITY_MAP: Record<string, number> = {
  high:   1,
  normal: 2,
  low:    3,
};

export async function addJobToQueue(
  jobId: string,
  jobType: string,
  payload: Record<string, unknown>
) {
  const priorityLabel = typeof payload.priority === 'string' ? payload.priority : 'normal';
  const bullPriority = PRIORITY_MAP[priorityLabel] ?? PRIORITY_MAP.normal;
  const timeout = JOB_TIMEOUTS[jobType] ?? 5 * 60 * 1000;

  const job = await jobQueue.add(
    jobType,
    { jobId, jobType, payload, timeoutMs: timeout },
    { jobId, priority: bullPriority }
  );
  logger.info(`Job ${jobId} added to queue | type: ${jobType} | priority: ${priorityLabel} (${bullPriority}) | timeout: ${timeout}ms`);
  return job;
}

export async function getQueueMetrics() {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    jobQueue.getWaitingCount(),
    jobQueue.getActiveCount(),
    jobQueue.getCompletedCount(),
    jobQueue.getFailedCount(),
    jobQueue.getDelayedCount(),
  ]);

  return { waiting, active, completed, failed, delayed };
}
