import React from 'react';
import { Server, Cpu, HardDrive, CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import { workersApi } from '../lib/api';
import { usePolling } from '../hooks/useApi';
import { workers as fallbackWorkers } from '../data';

export function Workers() {
  const { data: apiWorkers, loading, refetch } = usePolling(() => workersApi.list(), 10000);

  const workers = apiWorkers?.length
    ? apiWorkers
    : fallbackWorkers.map((w) => ({
        id: w.id,
        status: w.status,
        jobs_processed: w.jobsProcessed,
        cpu_usage: parseFloat(w.cpu),
        memory_used: parseFloat(w.memory.split('/')[0].trim()),
        memory_total: parseFloat(w.memory.split('/')[1].trim().replace('GB', '')),
        last_heartbeat: new Date().toISOString(),
        created_at: new Date().toISOString(),
      }));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Worker Nodes</h1>
          <p className="text-slate-400 text-sm">Manage and monitor distributed computing resources.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={refetch}
            className="flex items-center px-4 py-2 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 rounded-lg text-sm font-medium text-slate-300 transition-colors backdrop-blur-sm"
          >
            <RotateCcw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <div className="flex items-center space-x-2 px-3 py-2 bg-slate-800/80 border border-slate-700/50 rounded-lg text-sm text-slate-300">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>{workers.filter((w) => w.status === 'active').length} active</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {workers.map((worker) => {
          const cpuPct = Math.round(worker.cpu_usage);
          const memPct = Math.round((worker.memory_used / worker.memory_total) * 100);

          return (
            <div
              key={worker.id}
              className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 backdrop-blur-md shadow-lg group relative overflow-hidden transition-all hover:bg-slate-800/40 hover:border-slate-700"
            >
              <div className={`absolute top-0 right-0 w-32 h-32 blur-[50px] opacity-10 -z-10 group-hover:opacity-30 transition-opacity rounded-full ${worker.status === 'active' ? 'bg-blue-500' : 'bg-amber-500'}`} />

              <div className="flex items-center justify-between mb-6 border-b border-slate-800/60 pb-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg shadow-inner ${worker.status === 'active' ? 'bg-blue-500/10 text-blue-400' : 'bg-amber-500/10 text-amber-400'}`}>
                    <Server className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium text-sm tracking-wide font-mono">{worker.id}</h3>
                    <div className="flex items-center text-xs mt-1">
                      {worker.status === 'active' ? (
                        <span className="flex items-center text-emerald-400">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Active
                        </span>
                      ) : (
                        <span className="flex items-center text-amber-400">
                          <Clock className="w-3 h-3 mr-1" /> Idle
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <UsageStat
                  icon={<Cpu className="w-4 h-4 mr-2 text-slate-400" />}
                  label="CPU Usage"
                  value={`${cpuPct}%`}
                  pct={cpuPct}
                  color={cpuPct > 80 ? 'bg-rose-500' : cpuPct > 40 ? 'bg-blue-500' : 'bg-emerald-500'}
                />
                <UsageStat
                  icon={<HardDrive className="w-4 h-4 mr-2 text-slate-400" />}
                  label="Memory"
                  value={`${worker.memory_used.toFixed(1)} / ${worker.memory_total.toFixed(0)} GB`}
                  pct={memPct}
                  color="bg-purple-500"
                />

                <div className="pt-4 border-t border-slate-800/60 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Jobs Processed</span>
                    <span className="text-slate-300 font-medium px-2 py-1 bg-slate-800 rounded">
                      {worker.jobs_processed.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Last Heartbeat</span>
                    <span className="text-slate-400">
                      {new Date(worker.last_heartbeat).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Add Node Card */}
        <div className="border-2 border-dashed border-slate-700/60 rounded-xl p-6 hover:bg-slate-800/30 hover:border-blue-500/50 transition-all group flex flex-col items-center justify-center cursor-pointer min-h-[280px]">
          <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-inner">
            <Server className="w-6 h-6 text-slate-400 group-hover:text-blue-400 transition-colors" />
          </div>
          <p className="text-sm font-medium text-slate-200 mb-1">Add Worker Node</p>
          <p className="text-xs text-slate-500 text-center px-4">Scale up by provisioning a new worker container.</p>
        </div>
      </div>
    </div>
  );
}

function UsageStat({
  icon, label, value, pct, color
}: {
  icon: React.ReactNode; label: string; value: string; pct: number; color: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500 flex items-center">{icon} {label}</span>
        <span className="text-slate-300 font-mono text-xs">{value}</span>
      </div>
      <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-800">
        <div className={`h-1.5 rounded-full transition-all duration-700 ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}
