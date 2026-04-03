import { Request, Response } from 'express';
import { getDashboardMetrics, getQueueTimeSeriesMetrics } from '../services/metricsService';
import { getQueueMetrics } from '../queues/jobQueue';

export async function handleGetDashboardMetrics(_req: Request, res: Response) {
  const data = await getDashboardMetrics();
  res.json(data);
}

export async function handleGetQueueMetrics(_req: Request, res: Response) {
  const [queue, timeSeries] = await Promise.all([
    getQueueMetrics(),
    getQueueTimeSeriesMetrics(),
  ]);
  res.json({ queue, timeSeries });
}
