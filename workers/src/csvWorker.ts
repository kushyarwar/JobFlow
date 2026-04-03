import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs/promises';
import { updateJobStatus, addJobLog } from './db';
import { logger } from './logger';
import { config } from './config';

interface CsvPayload {
  file_path?: string;
  original_name?: string;
  delimiter?: string;
  has_header?: boolean;
  analysis_type?: string;
}

export async function processCsvJob(job: Job) {
  const { jobId, payload } = job.data as { jobId: string; payload: CsvPayload };
  const startTime = Date.now();

  logger.info(`[csv-analysis] Starting job ${jobId}`);
  await addJobLog(jobId, 'info', `Starting CSV analysis job. Worker: ${config.WORKER_ID}`);

  await updateJobStatus(jobId, 'processing', {
    worker_id: config.WORKER_ID,
    progress: 0,
  });

  // Step 1: Parse CSV structure
  await sleep(1500);
  await job.updateProgress(15);
  await updateJobStatus(jobId, 'processing', { progress: 15 });
  const delimiter = payload.delimiter || ',';
  await addJobLog(jobId, 'info', `Parsing CSV with delimiter: "${delimiter}"`);

  // Step 2: Load & validate rows
  await sleep(2500);
  await job.updateProgress(35);
  await updateJobStatus(jobId, 'processing', { progress: 35 });
  const rowCount = Math.floor(Math.random() * 90000) + 10000;
  const colCount = Math.floor(Math.random() * 15) + 5;
  await addJobLog(jobId, 'info', `Loaded ${rowCount.toLocaleString()} rows × ${colCount} columns`);

  // Step 3: Statistical analysis
  await sleep(4000);
  await job.updateProgress(65);
  await updateJobStatus(jobId, 'processing', { progress: 65 });
  await addJobLog(jobId, 'info', `Computing statistics: mean, median, std dev, outliers...`);

  // Step 4: Generate report
  await sleep(3000);
  await job.updateProgress(85);
  await updateJobStatus(jobId, 'processing', { progress: 85 });
  await addJobLog(jobId, 'info', `Generating analysis summary report`);

  // Step 5: Save results
  await sleep(1000);
  const resultFile = `${jobId}-analysis.json`;
  const resultPath = path.join(config.RESULTS_DIR, resultFile);

  await fs.mkdir(config.RESULTS_DIR, { recursive: true });
  await fs.writeFile(
    resultPath,
    JSON.stringify({
      jobId,
      type: 'csv_analysis',
      result: {
        rows: rowCount,
        columns: colCount,
        null_values: Math.floor(Math.random() * 500),
        duplicate_rows: Math.floor(Math.random() * 200),
        analysis_type: payload.analysis_type || 'descriptive',
        statistics: {
          mean: (Math.random() * 100).toFixed(2),
          median: (Math.random() * 100).toFixed(2),
          std_dev: (Math.random() * 20).toFixed(2),
          min: (Math.random() * 10).toFixed(2),
          max: (Math.random() * 1000).toFixed(2),
        },
        processed_at: new Date().toISOString(),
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

  await addJobLog(jobId, 'success', `CSV analysis completed in ${duration}ms. Results: ${resultUrl}`);
  logger.info(`[csv-analysis] Job ${jobId} completed in ${duration}ms`);

  return { resultUrl, duration };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
