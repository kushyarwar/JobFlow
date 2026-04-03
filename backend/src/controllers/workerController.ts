import { Request, Response } from 'express';
import { listWorkers, upsertWorker } from '../services/workerService';

export async function handleListWorkers(_req: Request, res: Response) {
  const workers = await listWorkers();
  res.json(workers);
}

export async function handleWorkerHeartbeat(req: Request, res: Response) {
  const id = req.params.id as string;
  const { status, cpu_usage, memory_used, memory_total, jobs_processed } = req.body;

  const worker = await upsertWorker({
    id,
    status: status || 'active',
    cpu_usage: cpu_usage ?? 0,
    memory_used: memory_used ?? 0,
    memory_total: memory_total ?? 8,
    jobs_processed,
  });

  res.json(worker);
}
