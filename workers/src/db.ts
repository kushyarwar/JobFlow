import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function updateJobStatus(
  jobId: string,
  status: 'queued' | 'processing' | 'completed' | 'failed',
  extras: {
    progress?: number;
    result_url?: string;
    worker_id?: string;
    duration_ms?: number;
    retry_count?: number;
    in_dlq?: boolean;
    dlq_reason?: string;
  } = {}
) {
  return prisma.job.update({
    where: { id: jobId },
    data: {
      status,
      updated_at: new Date(),
      ...extras,
    },
  });
}

export async function addJobLog(jobId: string, level: string, message: string) {
  return prisma.jobLog.create({
    data: { job_id: jobId, level, message },
  });
}
