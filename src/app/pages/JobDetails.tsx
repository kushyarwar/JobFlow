import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  ArrowLeft, Download, RefreshCw, Terminal, Clock, Server, FileJson, CheckCircle2, AlertCircle
} from 'lucide-react';
import { jobsApi, type Job } from '../lib/api';
import { usePolling } from '../hooks/useApi';
import { useJobSocket } from '../hooks/useSocket';

const TYPE_LABELS: Record<string, string> = {
  image_processing: 'Image Processing',
  csv_analysis: 'CSV Analysis',
  report_generation: 'Report Generation',
};

export function JobDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [retrying, setRetrying] = useState(false);
  const [liveJob, setLiveJob] = useState<Partial<Job> | null>(null);

  // Poll as baseline (slower interval since socket handles real-time)
  const { data: fetchedJob, loading, refetch } = usePolling(
    () => jobsApi.get(id!),
    id ? 15000 : 999999,
    [id]
  );

  // Merge socket updates on top of polled data
  useJobSocket(id, (update) => {
    setLiveJob((prev) => ({ ...prev, ...update }));
    // When job reaches terminal state, do a full refetch to get logs
    if (update.status === 'completed' || update.status === 'failed') {
      setTimeout(() => refetch(), 500);
    }
  });

  const job = fetchedJob ? { ...fetchedJob, ...liveJob } as typeof fetchedJob : null;

  async function handleRetry() {
    if (!job) return;
    setRetrying(true);
    try {
      await jobsApi.retry(job.jobId);
      refetch();
    } finally {
      setRetrying(false);
    }
  }

  if (loading && !job) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading job details...</div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-400" />
        <p className="text-slate-400">Job not found: {id}</p>
        <button onClick={() => navigate('/history')} className="text-blue-400 hover:underline">
          Back to history
        </button>
      </div>
    );
  }

  const statusColor =
    job.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
    job.status === 'failed' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
    job.status === 'processing' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
    'bg-amber-500/10 text-amber-400 border-amber-500/20';

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-slate-800">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/history')}
            className="p-2 bg-slate-800/50 hover:bg-slate-700/50 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-700/50"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-3 mb-1">
              <h1 className="text-2xl font-bold tracking-tight text-white font-mono">{job.jobId.slice(0, 16)}...</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColor}`}>
                {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
              </span>
            </div>
            <p className="text-slate-400 text-sm">
              {TYPE_LABELS[job.job_type]} · Created {new Date(job.created_at).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {job.status === 'failed' && (
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="flex items-center px-4 py-2 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 rounded-lg text-sm font-medium text-slate-300 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${retrying ? 'animate-spin' : ''}`} />
              {retrying ? 'Retrying...' : 'Retry Job'}
            </button>
          )}
          {job.result_url && (
            <a
              href={`${(import.meta as { env: Record<string, string> }).env.VITE_API_URL || ''}${job.result_url}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors shadow-[0_0_15px_rgba(37,99,235,0.3)]"
            >
              <Download className="w-4 h-4 mr-2" /> Download Result
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Metadata */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 backdrop-blur-md shadow-lg">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
              <FileJson className="w-5 h-5 mr-2 text-slate-400" /> Job Metadata
            </h2>
            <div className="space-y-4">
              <MetaRow label="Type" value={TYPE_LABELS[job.job_type]} />
              <MetaRow
                label="Worker"
                value={job.worker_id || '-'}
                icon={<Server className="w-3.5 h-3.5 mr-1.5 text-blue-400" />}
              />
              <MetaRow
                label="Duration"
                value={job.duration_ms ? `${(job.duration_ms / 1000).toFixed(2)}s` : '-'}
                icon={<Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />}
              />
              <MetaRow label="Attempts" value={`${job.retry_count} / 3`} />
              <MetaRow label="Progress" value={`${job.progress}%`} />
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${
                    job.status === 'completed' ? 'bg-emerald-500' :
                    job.status === 'failed' ? 'bg-rose-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${job.progress}%` }}
                />
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Payload</h3>
              <div className="bg-slate-950 rounded-lg p-4 border border-slate-800 overflow-x-auto font-mono text-xs text-slate-300 shadow-inner">
                <pre>{JSON.stringify(job.payload, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Logs */}
        <div className="lg:col-span-2">
          <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-md shadow-lg flex flex-col h-full min-h-[500px]">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white flex items-center">
                <Terminal className="w-5 h-5 mr-2 text-slate-400" /> Execution Logs
              </h2>
              <div className="flex items-center gap-2">
                {job.status === 'processing' && (
                  <span className="flex items-center text-xs text-blue-400">
                    <span className="relative flex h-2 w-2 mr-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                    </span>
                    Live
                  </span>
                )}
                <span className="text-xs text-slate-500">{job.logs?.length ?? 0} entries</span>
              </div>
            </div>
            <div className="flex-1 p-4 bg-slate-950 overflow-y-auto font-mono text-xs shadow-inner space-y-1">
              {job.logs && job.logs.length > 0 ? (
                job.logs.map((log) => (
                  <div key={log.id} className="flex">
                    <span className="text-slate-500 w-24 shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className={`font-medium ml-2 w-16 shrink-0 ${
                      log.level === 'error' ? 'text-rose-400' :
                      log.level === 'warn' ? 'text-amber-400' :
                      log.level === 'success' ? 'text-emerald-400' :
                      'text-blue-400'
                    }`}>
                      [{log.level.toUpperCase()}]
                    </span>
                    <span className="text-slate-300 ml-3">{log.message}</span>
                  </div>
                ))
              ) : (
                <div className="flex items-center text-slate-600 mt-4">
                  <Clock className="w-3 h-3 mr-2" />
                  {job.status === 'queued' ? 'Waiting for available worker...' : 'No logs yet.'}
                </div>
              )}
              {job.status === 'processing' && (
                <div className="flex items-center mt-4">
                  <div className="w-2 h-4 bg-blue-500 animate-pulse"></div>
                </div>
              )}
              {job.status === 'completed' && (
                <div className="flex items-center mt-4 text-emerald-400">
                  <CheckCircle2 className="w-3 h-3 mr-2" /> Job completed successfully.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
      <span className="text-sm text-slate-500">{label}</span>
      <div className="flex items-center">
        {icon}
        <span className="text-sm text-slate-300 font-mono">{value}</span>
      </div>
    </div>
  );
}
