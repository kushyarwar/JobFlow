import { Request, Response } from 'express';
import { z } from 'zod';
import {
  createJob,
  getJobById,
  listJobs,
  getJobResult,
  retryJob,
  getJobStats,
  listDlqJobs,
  recoverDlqJob,
} from '../services/jobService';
import { JobStatus, JobType } from '@prisma/client';

const createJobSchema = z.object({
  job_type: z.enum(['image_processing', 'csv_analysis', 'report_generation']),
  // When sent via multipart FormData, payload arrives as a JSON string — preprocess it
  payload: z.preprocess(
    (v) => {
      if (typeof v === 'string') {
        try { return JSON.parse(v); } catch { return {}; }
      }
      return v ?? {};
    },
    z.record(z.unknown()).default({})
  ),
});

const listJobsSchema = z.object({
  status: z.enum(['queued', 'processing', 'completed', 'failed']).optional(),
  job_type: z.enum(['image_processing', 'csv_analysis', 'report_generation']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export async function handleCreateJob(req: Request, res: Response) {
  const input = createJobSchema.parse(req.body);

  // Attach file path to payload if a file was uploaded
  if (req.file) {
    (input.payload as Record<string, unknown>).file_path = req.file.path;
    (input.payload as Record<string, unknown>).original_name = req.file.originalname;
  }

  const job = await createJob(input);

  res.status(201).json({
    jobId: job.id,
    status: job.status,
    job_type: job.job_type,
    created_at: job.created_at,
  });
}

export async function handleGetJob(req: Request, res: Response) {
  const job = await getJobById(req.params.id as string);
  res.json({
    jobId: job.id,
    job_type: job.job_type,
    status: job.status,
    progress: job.progress,
    worker_id: job.worker_id,
    retry_count: job.retry_count,
    duration_ms: job.duration_ms,
    payload: job.payload,
    result_url: job.result_url,
    created_at: job.created_at,
    updated_at: job.updated_at,
    logs: job.logs,
  });
}

export async function handleListJobs(req: Request, res: Response) {
  const filters = listJobsSchema.parse(req.query);
  const result = await listJobs(filters as {
    status?: JobStatus;
    job_type?: JobType;
    page?: number;
    limit?: number;
  });
  // Map id -> jobId so the response shape matches the single-job endpoint
  res.json({
    ...result,
    jobs: result.jobs.map((j) => ({
      jobId: j.id,
      job_type: j.job_type,
      status: j.status,
      progress: j.progress,
      worker_id: j.worker_id,
      retry_count: j.retry_count,
      duration_ms: j.duration_ms,
      payload: j.payload,
      result_url: j.result_url,
      created_at: j.created_at,
      updated_at: j.updated_at,
    })),
  });
}

export async function handleGetJobResult(req: Request, res: Response) {
  const result = await getJobResult(req.params.id as string);
  res.json(result);
}

export async function handleRetryJob(req: Request, res: Response) {
  const job = await retryJob(req.params.id as string);
  res.json({ jobId: job.id, status: job.status });
}

export async function handleGetJobStats(req: Request, res: Response) {
  const stats = await getJobStats();
  res.json(stats);
}

const seedCountSchema = z.object({
  count: z.coerce.number().int().positive().max(200).default(50),
});

const SEED_JOB_TYPES: Array<'image_processing' | 'csv_analysis' | 'report_generation'> = [
  'image_processing',
  'csv_analysis',
  'report_generation',
];

const SEED_PAYLOADS: Record<string, Record<string, unknown>[]> = {
  image_processing: [
    { width: 1920, height: 1080, format: 'jpeg', quality: 85 },
    { width: 1280, height: 720,  format: 'webp', quality: 90 },
    { width: 3840, height: 2160, format: 'png',  quality: 100 },
  ],
  csv_analysis: [
    { delimiter: ',',  has_header: true,  analysis_type: 'descriptive' },
    { delimiter: '\t', has_header: false, analysis_type: 'correlation' },
    { delimiter: ';',  has_header: true,  analysis_type: 'regression' },
  ],
  report_generation: [
    { report_type: 'summary',   include_charts: true,  format: 'pdf',  title: 'Monthly Summary' },
    { report_type: 'financial', include_charts: true,  format: 'pdf',  title: 'Q4 Financials' },
    { report_type: 'audit',     include_charts: false, format: 'html', title: 'Audit Log' },
  ],
};

export async function handleListDlqJobs(req: Request, res: Response) {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await listDlqJobs(page, limit);
  res.json({
    ...result,
    jobs: result.jobs.map((j) => ({
      jobId: j.id,
      job_type: j.job_type,
      status: j.status,
      retry_count: j.retry_count,
      dlq_reason: j.dlq_reason,
      created_at: j.created_at,
      updated_at: j.updated_at,
    })),
  });
}

export async function handleRecoverDlqJob(req: Request, res: Response) {
  const job = await recoverDlqJob(req.params.id as string);
  res.json({ jobId: job.id, status: job.status, message: 'Job recovered from DLQ and re-queued' });
}

export async function handleSeedJobs(req: Request, res: Response) {
  const { count } = seedCountSchema.parse(req.body);

  const jobs = await Promise.all(
    Array.from({ length: count }, (_, i) => {
      const type = SEED_JOB_TYPES[i % SEED_JOB_TYPES.length];
      const payloads = SEED_PAYLOADS[type];
      const payload = { ...payloads[i % payloads.length], seed: true, batch_index: i };
      return createJob({ job_type: type, payload });
    })
  );

  res.status(201).json({ queued: jobs.length });
}
