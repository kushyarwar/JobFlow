import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs/promises';
import { updateJobStatus, addJobLog } from './db';
import { logger } from './logger';
import { config } from './config';

interface ReportPayload {
  report_type?: string;
  date_range?: { from: string; to: string };
  include_charts?: boolean;
  format?: string;
  title?: string;
}

export async function processReportJob(job: Job) {
  const { jobId, payload } = job.data as { jobId: string; payload: ReportPayload };
  const startTime = Date.now();

  logger.info(`[report-generation] Starting job ${jobId}`);
  await addJobLog(jobId, 'info', `Starting report generation. Worker: ${config.WORKER_ID}`);

  await updateJobStatus(jobId, 'processing', {
    worker_id: config.WORKER_ID,
    progress: 0,
  });

  // Step 1: Gather data
  await sleep(2000);
  await job.updateProgress(20);
  await updateJobStatus(jobId, 'processing', { progress: 20 });
  const reportType = payload.report_type || 'summary';
  await addJobLog(jobId, 'info', `Gathering data for ${reportType} report`);

  // Step 2: Run aggregations
  await sleep(3000);
  await job.updateProgress(40);
  await updateJobStatus(jobId, 'processing', { progress: 40 });
  await addJobLog(jobId, 'info', `Running data aggregations and pivot tables`);

  // Step 3: Generate charts
  if (payload.include_charts !== false) {
    await sleep(2500);
    await job.updateProgress(60);
    await updateJobStatus(jobId, 'processing', { progress: 60 });
    await addJobLog(jobId, 'info', `Rendering ${Math.floor(Math.random() * 5) + 2} charts`);
  }

  // Step 4: Compile PDF
  await sleep(3500);
  await job.updateProgress(80);
  await updateJobStatus(jobId, 'processing', { progress: 80 });
  await addJobLog(jobId, 'info', `Compiling report into ${payload.format || 'PDF'} format`);

  // Step 5: Save and upload
  await sleep(1500);
  const format = payload.format || 'pdf';
  const resultFile = `${jobId}-report.${format}`;
  const resultPath = path.join(config.RESULTS_DIR, resultFile);

  await fs.mkdir(config.RESULTS_DIR, { recursive: true });
  await fs.writeFile(
    resultPath,
    JSON.stringify({
      jobId,
      type: 'report_generation',
      result: {
        title: payload.title || `${reportType} Report`,
        report_type: reportType,
        format,
        pages: Math.floor(Math.random() * 20) + 3,
        charts: payload.include_charts !== false ? Math.floor(Math.random() * 5) + 2 : 0,
        file_size_bytes: Math.floor(Math.random() * 2000000) + 500000,
        generated_at: new Date().toISOString(),
      },
    }, null, 2)
  );

  const duration = Date.now() - startTime;
  const resultUrl = `/results/${resultFile}`;

  await updateJobStatus(jobId, 'completed', {
    progress: 100,
    result_url: resultUrl,
    duration_ms: duration,
  });

  await addJobLog(jobId, 'success', `Report generated in ${duration}ms. Download: ${resultUrl}`);
  logger.info(`[report-generation] Job ${jobId} completed in ${duration}ms`);

  return { resultUrl, duration };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
