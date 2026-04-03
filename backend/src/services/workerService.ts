import { prisma } from '../config/database';

export async function listWorkers() {
  return prisma.workerNode.findMany({
    orderBy: { last_heartbeat: 'desc' },
  });
}

export async function upsertWorker(data: {
  id: string;
  status: string;
  cpu_usage: number;
  memory_used: number;
  memory_total: number;
  jobs_processed?: number;
}) {
  return prisma.workerNode.upsert({
    where: { id: data.id },
    update: {
      status: data.status,
      cpu_usage: data.cpu_usage,
      memory_used: data.memory_used,
      memory_total: data.memory_total,
      last_heartbeat: new Date(),
      ...(data.jobs_processed !== undefined && {
        jobs_processed: data.jobs_processed,
      }),
    },
    create: {
      id: data.id,
      status: data.status,
      cpu_usage: data.cpu_usage,
      memory_used: data.memory_used,
      memory_total: data.memory_total,
      jobs_processed: data.jobs_processed || 0,
    },
  });
}
