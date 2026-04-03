import React, { useState } from 'react';
import {
  Filter, Search, ChevronDown, MoreVertical, Eye, PlayCircle, Clock, CheckCircle2, AlertCircle, RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { jobsApi, JobStatus, JobType } from '../lib/api';
import { useApi } from '../hooks/useApi';

const STATUS_OPTIONS: { label: string; value: JobStatus | '' }[] = [
  { label: 'All', value: '' },
  { label: 'Queued', value: 'queued' },
  { label: 'Processing', value: 'processing' },
  { label: 'Completed', value: 'completed' },
  { label: 'Failed', value: 'failed' },
];

const TYPE_LABELS: Record<JobType, string> = {
  image_processing: 'Image Processing',
  csv_analysis: 'CSV Analysis',
  report_generation: 'Report Generation',
};

export function JobHistory() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobStatus | ''>('');
  const [page, setPage] = useState(1);

  const { data, loading, refetch } = useApi(
    () => jobsApi.list({
      status: statusFilter || undefined,
      page,
      limit: 20,
    }),
    [statusFilter, page]
  );

  const jobs = data?.jobs ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;

  const filteredJobs = jobs.filter(
    (j) =>
      j.jobId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.job_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  function formatDuration(ms: number | null) {
    if (!ms) return '-';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Job History</h1>
          <p className="text-slate-400 text-sm">View and manage all historical job executions.</p>
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by ID or Type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-900/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all backdrop-blur-sm"
            />
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as JobStatus | ''); setPage(1); }}
              className="appearance-none pl-3 pr-8 py-2 bg-slate-800/80 border border-slate-700/60 rounded-lg text-sm font-medium text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors backdrop-blur-sm"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
          </div>
          <button
            onClick={refetch}
            className="p-2 bg-slate-800/80 border border-slate-700/60 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-md shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/50">
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Job ID</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Worker</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Created</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Duration</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider">Retries</th>
                <th className="py-3 px-6 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading && !jobs.length ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">Loading...</td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">No jobs found.</td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr key={job.jobId} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="py-4 px-6">
                      <span className="font-mono text-sm text-blue-400 font-medium">{job.jobId.slice(0, 12)}...</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-slate-200">{TYPE_LABELS[job.job_type]}</span>
                    </td>
                    <td className="py-4 px-6"><StatusBadge status={job.status} /></td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-slate-400 font-mono">{job.worker_id || '-'}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-slate-400">{new Date(job.created_at).toLocaleString()}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-slate-300">{formatDuration(job.duration_ms)}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`text-sm ${job.retry_count > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                        {job.retry_count}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => navigate(`/job/${job.jobId}`)}
                          className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-md transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-md transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/50 flex items-center justify-between text-sm text-slate-400">
          <span>Showing {filteredJobs.length} of {total} entries</span>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 transition-colors disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2">{page} / {pages}</span>
            <button
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={page >= pages}
              className="px-3 py-1 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 transition-colors disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'completed':
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><CheckCircle2 className="w-3 h-3 mr-1" /> Completed</span>;
    case 'processing':
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20"><PlayCircle className="w-3 h-3 mr-1 animate-pulse" /> Processing</span>;
    case 'queued':
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20"><Clock className="w-3 h-3 mr-1" /> Queued</span>;
    case 'failed':
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20"><AlertCircle className="w-3 h-3 mr-1" /> Failed</span>;
    default:
      return null;
  }
}

// Suppress unused import warnings
const _unused = { Filter };
void _unused;
