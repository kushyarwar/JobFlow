export const jobsData = [
  { id: 'JOB-4829', type: 'Video Encoding', status: 'completed', worker: 'worker-node-1', createdTime: '2026-03-11T09:24:00Z', processingTime: '45s' },
  { id: 'JOB-4830', type: 'Data Sync', status: 'processing', worker: 'worker-node-2', createdTime: '2026-03-11T10:05:00Z', processingTime: '12m' },
  { id: 'JOB-4831', type: 'Machine Learning', status: 'queued', worker: '-', createdTime: '2026-03-11T10:15:00Z', processingTime: '-' },
  { id: 'JOB-4832', type: 'Image Resize', status: 'failed', worker: 'worker-node-3', createdTime: '2026-03-11T10:10:00Z', processingTime: '15s' },
  { id: 'JOB-4833', type: 'Database Backup', status: 'completed', worker: 'worker-node-1', createdTime: '2026-03-11T08:00:00Z', processingTime: '5m' },
];

export const metrics = {
  totalJobs: 12543,
  processing: 42,
  completed: 12401,
  failed: 100
};

export const jobsOverTime = [
  { time: '00:00', completed: 120, failed: 2 },
  { time: '04:00', completed: 250, failed: 5 },
  { time: '08:00', completed: 800, failed: 12 },
  { time: '12:00', completed: 1500, failed: 8 },
  { time: '16:00', completed: 1200, failed: 15 },
  { time: '20:00', completed: 600, failed: 4 },
];

export const workerUtilization = [
  { name: 'Node 1', usage: 85 },
  { name: 'Node 2', usage: 40 },
  { name: 'Node 3', usage: 92 },
  { name: 'Node 4', usage: 15 },
  { name: 'Node 5', usage: 60 },
];

export const workers = [
  { id: 'worker-node-1', status: 'active', jobsProcessed: 4320, cpu: '85%', memory: '4.2GB / 8GB' },
  { id: 'worker-node-2', status: 'active', jobsProcessed: 3105, cpu: '40%', memory: '2.1GB / 8GB' },
  { id: 'worker-node-3', status: 'idle', jobsProcessed: 1245, cpu: '2%', memory: '1.0GB / 8GB' },
  { id: 'worker-node-4', status: 'active', jobsProcessed: 5690, cpu: '92%', memory: '6.5GB / 8GB' },
  { id: 'worker-node-5', status: 'idle', jobsProcessed: 430, cpu: '5%', memory: '1.2GB / 8GB' },
];

export const queueLengthData = [
  { time: '10:00', size: 10 },
  { time: '10:10', size: 45 },
  { time: '10:20', size: 80 },
  { time: '10:30', size: 20 },
  { time: '10:40', size: 5 },
  { time: '10:50', size: 30 },
];
