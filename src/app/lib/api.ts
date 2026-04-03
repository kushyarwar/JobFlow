const BASE_URL = (import.meta as { env: Record<string, string> }).env.VITE_API_URL || '';
const API_KEY = (import.meta as { env: Record<string, string> }).env.VITE_API_KEY || '';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

function authHeaders(): Record<string, string> {
  return API_KEY ? { 'x-api-key': API_KEY } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, (body as { error?: string }).error || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ─── Types ───────────────────────────────────────────────────────────────────
export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';
export type JobType = 'image_processing' | 'csv_analysis' | 'report_generation';

export interface JobLog {
  id: string;
  job_id: string;
  level: string;
  message: string;
  timestamp: string;
}

export interface Job {
  jobId: string;
  job_type: JobType;
  status: JobStatus;
  progress: number;
  worker_id: string | null;
  retry_count: number;
  duration_ms: number | null;
  payload: Record<string, unknown>;
  result_url: string | null;
  created_at: string;
  updated_at: string;
  logs?: JobLog[];
}

export interface JobListResponse {
  jobs: Job[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface JobStats {
  total: number;
  queued: number;
  processing: number;
  completed: number;
  failed: number;
  avg_duration_ms: number;
}

export interface WorkerNode {
  id: string;
  status: string;
  jobs_processed: number;
  cpu_usage: number;
  memory_used: number;
  memory_total: number;
  last_heartbeat: string;
}

export interface DashboardMetrics {
  metrics: {
    totalJobs: number;
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    activeWorkers: number;
    queueSize: number;
  };
  jobsOverTime: Array<{ time: string; completed: number; failed: number }>;
  workerUtilization: Array<{ name: string; usage: number }>;
  queueMetrics: { waiting: number; active: number; completed: number; failed: number; delayed: number };
}

// ─── Job API ─────────────────────────────────────────────────────────────────
export const jobsApi = {
  list: (params?: { status?: JobStatus; job_type?: JobType; page?: number; limit?: number }) => {
    // Strip undefined values — URLSearchParams turns them into the string "undefined"
    // which causes Zod enum validation to fail on the backend
    const clean = Object.fromEntries(
      Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== '')
    );
    const qs = new URLSearchParams(clean as Record<string, string>).toString();
    return request<JobListResponse>(`/api/jobs${qs ? `?${qs}` : ''}`);
  },

  get: (id: string) => request<Job>(`/api/jobs/${id}`),

  create: async (data: FormData | { job_type: JobType; payload: Record<string, unknown> }): Promise<{ jobId: string; status: string }> => {
    if (data instanceof FormData) {
      const res = await fetch(`${BASE_URL}/api/jobs`, { method: 'POST', headers: authHeaders(), body: data });
      const body = await res.json();
      if (!res.ok) {
        throw new ApiError(res.status, (body as { error?: string }).error || `HTTP ${res.status}`);
      }
      return body as { jobId: string; status: string };
    }
    return request<{ jobId: string; status: string }>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  retry: (id: string) =>
    request<{ jobId: string; status: string }>(`/api/jobs/${id}/retry`, { method: 'POST' }),

  result: (id: string) =>
    request<{ jobId: string; result_url: string; status: string }>(`/api/jobs/${id}/result`),

  stats: () => request<JobStats>('/api/jobs/stats'),

  seed: (count = 50) =>
    request<{ queued: number }>('/api/jobs/seed', {
      method: 'POST',
      body: JSON.stringify({ count }),
    }),
};

// ─── Metrics API ─────────────────────────────────────────────────────────────
export const metricsApi = {
  dashboard: () => request<DashboardMetrics>('/api/metrics/dashboard'),
  queue: () =>
    request<{
      queue: { waiting: number; active: number; completed: number; failed: number };
      timeSeries: Array<{ time: string; size: number }>;
    }>('/api/metrics/queue'),
};

// ─── Workers API ─────────────────────────────────────────────────────────────
export const workersApi = {
  list: () => request<WorkerNode[]>('/api/workers'),
};

// ─── Dead Letter Queue API ────────────────────────────────────────────────────
export interface DlqJob {
  jobId: string;
  job_type: JobType;
  status: JobStatus;
  retry_count: number;
  dlq_reason: string | null;
  created_at: string;
  updated_at: string;
}

export const dlqApi = {
  list: (page = 1, limit = 20) =>
    request<{ jobs: DlqJob[]; total: number; pages: number }>(`/api/jobs/dlq?page=${page}&limit=${limit}`),
  recover: (id: string) =>
    request<{ jobId: string; status: string; message: string }>(`/api/jobs/dlq/${id}/recover`, { method: 'POST' }),
};
