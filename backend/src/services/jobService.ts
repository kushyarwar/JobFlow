import { prisma } from '../config/database';
import { addJobToQueue } from '../queues/jobQueue';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { JobStatus, JobType, Prisma } from '@prisma/client';

export interface CreateJobInput {
  job_type: JobType;
  payload: Record<string, unknown>;
}

export async function createJob(input: CreateJobInput) {
  const job = await prisma.job.create({
    data: {
      job_type: input.job_type,
      status: 'queued',
      payload: input.payload as Prisma.InputJsonValue,
    },
  });

  await prisma.jobLog.create({
    data: {
      job_id: job.id,
      level: 'info',
      message: `Job ${job.id} submitted to queue. Type: ${job.job_type}`,
    },
  });

  await addJobToQueue(job.id, job.job_type, input.payload as Record<string, unknown>);

  logger.info(`Job created: ${job.id} | type: ${job.job_type}`);
  return job;
}

export async function getJobById(id: string) {
  const job = await prisma.job.findUnique({
    where: { id },
    include: { logs: { orderBy: { timestamp: 'asc' } } },
  });

  if (!job) throw new AppError(`Job ${id} not found`, 404, 'JOB_NOT_FOUND');
  return job;
}

export async function listJobs(filters: {
  status?: JobStatus;
  job_type?: JobType;
  page?: number;
  limit?: number;
}) {
  const { status, job_type, page = 1, limit = 20 } = filters;
  const skip = (page - 1) * limit;

  const where: { status?: JobStatus; job_type?: JobType } = {};
  if (status) where.status = status;
  if (job_type) where.job_type = job_type;

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip,
      take: limit,
    }),
    prisma.job.count({ where }),
  ]);

  return { jobs, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function getJobResult(id: string) {
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) throw new AppError(`Job ${id} not found`, 404, 'JOB_NOT_FOUND');

  if (job.status !== 'completed') {
    throw new AppError(
      `Job ${id} has not completed yet (status: ${job.status})`,
      400,
      'JOB_NOT_COMPLETED'
    );
  }

  return { jobId: job.id, result_url: job.result_url, status: job.status };
}

export async function retryJob(id: string) {
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) throw new AppError(`Job ${id} not found`, 404, 'JOB_NOT_FOUND');

  if (job.status !== 'failed') {
    throw new AppError(`Only failed jobs can be retried`, 400, 'INVALID_STATUS');
  }

  const updated = await prisma.job.update({
    where: { id },
    data: { status: 'queued', progress: 0 },
  });

  await prisma.jobLog.create({
    data: {
      job_id: id,
      level: 'info',
      message: `Job manually re-queued by user`,
    },
  });

  await addJobToQueue(id, job.job_type, job.payload as Record<string, unknown>);
  return updated;
}

export async function listDlqJobs(page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where: { in_dlq: true },
      orderBy: { updated_at: 'desc' },
      skip,
      take: limit,
    }),
    prisma.job.count({ where: { in_dlq: true } }),
  ]);
  return { jobs, total, page, limit, pages: Math.ceil(total / limit) };
}

export async function recoverDlqJob(id: string) {
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) throw new AppError(`Job ${id} not found`, 404, 'JOB_NOT_FOUND');
  if (!job.in_dlq) throw new AppError(`Job ${id} is not in the dead letter queue`, 400, 'NOT_IN_DLQ');

  const updated = await prisma.job.update({
    where: { id },
    data: { status: 'queued', progress: 0, in_dlq: false, dlq_reason: null, retry_count: 0 },
  });

  await prisma.jobLog.create({
    data: { job_id: id, level: 'info', message: 'Job recovered from dead letter queue and re-queued' },
  });

  await addJobToQueue(id, job.job_type, job.payload as Record<string, unknown>);
  return updated;
}

export async function getJobStats() {
  const [total, queued, processing, completed, failed] = await Promise.all([
    prisma.job.count(),
    prisma.job.count({ where: { status: 'queued' } }),
    prisma.job.count({ where: { status: 'processing' } }),
    prisma.job.count({ where: { status: 'completed' } }),
    prisma.job.count({ where: { status: 'failed' } }),
  ]);

  const avgDuration = await prisma.job.aggregate({
    where: { status: 'completed', duration_ms: { not: null } },
    _avg: { duration_ms: true },
  });

  return {
    total,
    queued,
    processing,
    completed,
    failed,
    avg_duration_ms: Math.round(avgDuration._avg.duration_ms || 0),
  };
}
