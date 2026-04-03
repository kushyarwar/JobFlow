import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs/promises';
import { updateJobStatus, addJobLog } from './db';
import { logger } from './logger';
import { config } from './config';

interface ImagePayload {
  file_path?: string;
  original_name?: string;
  width?: number;
  height?: number;
  format?: string;
  quality?: number;
}

export async function processImageJob(job: Job) {
  const { jobId, payload } = job.data as { jobId: string; payload: ImagePayload };
  const startTime = Date.now();

  logger.info(`[image-processing] Starting job ${jobId}`);
  await addJobLog(jobId, 'info', `Starting image processing job. Worker: ${config.WORKER_ID}`);

  await updateJobStatus(jobId, 'processing', { worker_id: config.WORKER_ID, progress: 0 });

  await sleep(1500);
  await job.updateProgress(10);
  await updateJobStatus(jobId, 'processing', { progress: 10 });
  await addJobLog(jobId, 'info', `Input validated. File: ${payload.original_name || 'N/A'}`);

  await sleep(2500);
  await job.updateProgress(30);
  await updateJobStatus(jobId, 'processing', { progress: 30 });
  await addJobLog(jobId, 'info', `Image loaded into processing buffer`);

  const width = payload.width || 1920;
  const height = payload.height || 1080;
  const format = payload.format || 'jpeg';
  await sleep(3500);
  await job.updateProgress(60);
  await updateJobStatus(jobId, 'processing', { progress: 60 });
  await addJobLog(jobId, 'info', `Resizing to ${width}x${height}, converting to ${format}`);

  await sleep(3000);
  // Always save as .json — this is a simulation; real results would be binary files
  const resultFile = `${jobId}-result.json`;
  const resultPath = path.join(config.RESULTS_DIR, resultFile);

  await fs.mkdir(config.RESULTS_DIR, { recursive: true });
  await fs.writeFile(
    resultPath,
    JSON.stringify({
      jobId,
      type: 'image_processing',
      result: {
        original_file: payload.original_name || 'unknown',
        output_width: width,
        output_height: height,
        output_format: format,
        quality: payload.quality || 85,
        size_bytes: Math.floor(Math.random() * 500000) + 100000,
        processed_at: new Date().toISOString(),
      },
    }, null, 2)
  );

  await job.updateProgress(90);
  await updateJobStatus(jobId, 'processing', { progress: 90 });
  await addJobLog(jobId, 'info', `Output saved to results/${resultFile}`);

  await sleep(1000);
  const duration = Date.now() - startTime;
  const resultUrl = `/results/${resultFile}`;

  await updateJobStatus(jobId, 'completed', {
    progress: 100,
    result_url: resultUrl,
    duration_ms: duration,
  });

  await addJobLog(jobId, 'success', `Image processing completed in ${duration}ms. Output: ${resultUrl}`);
  logger.info(`[image-processing] Job ${jobId} completed in ${duration}ms`);

  return { resultUrl, duration };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
