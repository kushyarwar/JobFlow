import client from 'prom-client';

// Collect default Node.js metrics (event loop lag, memory, GC, etc.)
client.collectDefaultMetrics({ prefix: 'jobflow_' });

// ─── Custom metrics ──────────────────────────────────────────────────────────

/** Current count of jobs in each status */
export const jobsGauge = new client.Gauge({
  name: 'jobflow_jobs_total',
  help: 'Number of jobs by status',
  labelNames: ['status'] as const,
});

/** BullMQ queue depth (waiting jobs) */
export const queueSizeGauge = new client.Gauge({
  name: 'jobflow_queue_size',
  help: 'Number of jobs currently waiting in the queue',
});

/** Active worker nodes */
export const activeWorkersGauge = new client.Gauge({
  name: 'jobflow_active_workers',
  help: 'Number of active worker nodes',
});

/** Job processing duration in seconds */
export const jobDurationHistogram = new client.Histogram({
  name: 'jobflow_job_duration_seconds',
  help: 'Time from job start to completion in seconds',
  labelNames: ['job_type', 'status'] as const,
  buckets: [1, 5, 10, 30, 60, 120, 300],
});

/** Dead letter queue count */
export const dlqGauge = new client.Gauge({
  name: 'jobflow_dlq_total',
  help: 'Number of jobs in the dead letter queue',
});

export const registry = client.register;
