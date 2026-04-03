import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Seed worker nodes
  const workers = [
    { id: 'worker-node-1', status: 'active', cpu_usage: 85, memory_used: 4.2, memory_total: 8, jobs_processed: 4320 },
    { id: 'worker-node-2', status: 'active', cpu_usage: 40, memory_used: 2.1, memory_total: 8, jobs_processed: 3105 },
    { id: 'worker-node-3', status: 'idle',   cpu_usage: 2,  memory_used: 1.0, memory_total: 8, jobs_processed: 1245 },
    { id: 'worker-node-4', status: 'active', cpu_usage: 92, memory_used: 6.5, memory_total: 8, jobs_processed: 5690 },
    { id: 'worker-node-5', status: 'idle',   cpu_usage: 5,  memory_used: 1.2, memory_total: 8, jobs_processed: 430 },
  ];

  for (const w of workers) {
    await prisma.workerNode.upsert({
      where: { id: w.id },
      update: w,
      create: w,
    });
  }

  // Seed sample jobs
  const jobTypes: Array<'image_processing' | 'csv_analysis' | 'report_generation'> = [
    'image_processing', 'csv_analysis', 'report_generation'
  ];
  const statuses: Array<'queued' | 'processing' | 'completed' | 'failed'> = [
    'completed', 'completed', 'completed', 'failed', 'queued', 'processing'
  ];

  for (let i = 0; i < 20; i++) {
    const job_type = jobTypes[Math.floor(Math.random() * jobTypes.length)];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const job = await prisma.job.create({
      data: {
        job_type,
        status,
        payload: { sample: true, index: i },
        worker_id: `worker-node-${(i % 4) + 1}`,
        progress: status === 'completed' ? 100 : status === 'processing' ? 50 : 0,
        retry_count: status === 'failed' ? Math.floor(Math.random() * 3) : 0,
        duration_ms: status === 'completed' ? Math.floor(Math.random() * 60000) + 1000 : null,
        result_url: status === 'completed' ? `/results/${Date.now()}-result.json` : null,
      },
    });

    await prisma.jobLog.create({
      data: {
        job_id: job.id,
        level: 'info',
        message: `Seed job ${job.id} created with status ${status}`,
      },
    });
  }

  console.log('Seeding complete!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
