import { prisma } from '../config/database';
import { getQueueMetrics } from '../queues/jobQueue';

export async function getDashboardMetrics() {
  const [jobStats, queueMetrics, workers, recentJobs] = await Promise.all([
    prisma.job.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    getQueueMetrics(),
    prisma.workerNode.findMany(),
    prisma.job.findMany({
      orderBy: { created_at: 'desc' },
      take: 24,
      select: { created_at: true, status: true, duration_ms: true },
    }),
  ]);

  const statsMap = Object.fromEntries(
    jobStats.map((s) => [s.status, s._count.id])
  );

  // Build hourly chart data for last 24 hours
  const now = new Date();
  const hourlyData = Array.from({ length: 12 }, (_, i) => {
    const hour = new Date(now.getTime() - (11 - i) * 2 * 60 * 60 * 1000);
    const label = hour.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const completed = recentJobs.filter(
      (j) =>
        j.status === 'completed' &&
        Math.abs(j.created_at.getTime() - hour.getTime()) < 2 * 60 * 60 * 1000
    ).length;
    const failed = recentJobs.filter(
      (j) =>
        j.status === 'failed' &&
        Math.abs(j.created_at.getTime() - hour.getTime()) < 2 * 60 * 60 * 1000
    ).length;
    return { time: label, completed, failed };
  });

  const activeWorkers = workers.filter((w) => w.status === 'active').length;

  const workerUtilization = workers.map((w) => ({
    name: w.id.replace('worker-', 'Node '),
    usage: Math.round(w.cpu_usage),
  }));

  return {
    metrics: {
      totalJobs: Object.values(statsMap).reduce((a, b) => a + b, 0),
      queued: statsMap['queued'] || 0,
      processing: statsMap['processing'] || 0,
      completed: statsMap['completed'] || 0,
      failed: statsMap['failed'] || 0,
      activeWorkers,
      queueSize: queueMetrics.waiting,
    },
    jobsOverTime: hourlyData,
    workerUtilization,
    queueMetrics,
  };
}

export async function getQueueTimeSeriesMetrics() {
  // Return simulated queue size data over the last hour
  const now = new Date();
  const data = Array.from({ length: 12 }, (_, i) => {
    const t = new Date(now.getTime() - (11 - i) * 5 * 60 * 1000);
    return {
      time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      size: Math.floor(Math.random() * 80) + 5,
    };
  });
  return data;
}
