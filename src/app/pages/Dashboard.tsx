import React, { useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { Activity, CheckCircle, Clock, XCircle, ArrowUpRight, Layers, Users, Zap } from 'lucide-react';
import { useNavigate } from 'react-router';
import { metricsApi, jobsApi } from '../lib/api';
import { usePolling } from '../hooks/useApi';
import { metrics as fallbackMetrics, jobsOverTime as fallbackJobsOverTime, workerUtilization as fallbackWorkerUtilization } from '../data';

export function Dashboard() {
  const navigate = useNavigate();
  const { data, loading, refetch } = usePolling(() => metricsApi.dashboard(), 10000);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState<string | null>(null);

  async function handleSeed() {
    setSeeding(true);
    setSeedMsg(null);
    try {
      const res = await jobsApi.seed(50);
      setSeedMsg(`${res.queued} jobs queued`);
      refetch();
      setTimeout(() => setSeedMsg(null), 4000);
    } catch {
      setSeedMsg('Failed to seed jobs');
    } finally {
      setSeeding(false);
    }
  }

  const m = data?.metrics ?? {
    totalJobs: fallbackMetrics.totalJobs,
    queued: 0,
    processing: fallbackMetrics.processing,
    completed: fallbackMetrics.completed,
    failed: fallbackMetrics.failed,
    activeWorkers: 3,
    queueSize: 30,
  };

  const jobsOverTime = data?.jobsOverTime ?? fallbackJobsOverTime;
  const workerUtilization = data?.workerUtilization?.length ? data.workerUtilization : fallbackWorkerUtilization;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Platform Overview</h1>
          <p className="text-slate-400 text-sm">Monitor job processing status and cluster health in real-time.</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="px-3 py-1.5 bg-slate-800/80 border border-slate-700/50 rounded-md text-xs font-medium text-slate-300 shadow-sm backdrop-blur-md">
            {loading ? 'Refreshing...' : 'Last updated: Just now'}
          </div>
          <button
            onClick={handleSeed}
            disabled={seeding}
            className={`flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-md shadow-[0_0_15px_rgba(147,51,234,0.3)] transition-all ${seeding ? 'opacity-75 cursor-not-allowed' : ''}`}
          >
            {seeding ? (
              <>
                <svg className="animate-spin -ml-0.5 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Seeding...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 mr-2" />
                {seedMsg ?? 'Generate 50 Test Jobs'}
              </>
            )}
          </button>
          <button
            onClick={refetch}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-md shadow-[0_0_15px_rgba(37,99,235,0.3)] transition-all flex items-center"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard title="Total Jobs"   value={m.totalJobs.toLocaleString()} icon={<Activity className="text-blue-400 w-5 h-5" />}   trend="+12%" color="blue" />
        <MetricCard title="Processing"   value={m.processing.toString()}       icon={<Clock className="text-amber-400 w-5 h-5" />}     trend="Live"  color="amber" />
        <MetricCard title="Completed"    value={m.completed.toLocaleString()}  icon={<CheckCircle className="text-emerald-400 w-5 h-5" />} trend="+15%" color="emerald" />
        <MetricCard title="Failed"       value={m.failed.toString()}           icon={<XCircle className="text-rose-400 w-5 h-5" />}    trend="-2%"  color="rose" />
      </div>

      {/* Second row: queue + workers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <MetricCard title="Queue Size"     value={m.queueSize.toString()}      icon={<Layers className="text-purple-400 w-5 h-5" />}  trend="Waiting" color="purple" />
        <MetricCard title="Active Workers" value={m.activeWorkers.toString()}  icon={<Users className="text-cyan-400 w-5 h-5" />}     trend="Online"  color="cyan" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800 rounded-xl p-6 backdrop-blur-md shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Jobs Processed (24h)</h2>
            <button onClick={() => navigate("/history")} className="text-xs text-blue-400 hover:text-blue-300 flex items-center">
              View full report <ArrowUpRight className="ml-1 w-3 h-3" />
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300} minWidth={0}>
            <AreaChart data={jobsOverTime} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorFailed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9', borderRadius: '8px' }} itemStyle={{ color: '#f1f5f9' }} />
              <Area type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorCompleted)" />
              <Area type="monotone" dataKey="failed" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorFailed)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Worker Utilization */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 backdrop-blur-md shadow-lg flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Worker Utilization</h2>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          </div>
          <ResponsiveContainer width="100%" height={250} minWidth={0}>
            <BarChart data={workerUtilization} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={true} vertical={false} />
              <XAxis type="number" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
              <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <RechartsTooltip cursor={{ fill: '#1e293b' }} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9', borderRadius: '8px' }} />
              <Bar dataKey="usage" radius={[0, 4, 4, 0]} fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title, value, icon, trend, color
}: {
  title: string; value: string; icon: React.ReactNode; trend: string;
  color: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'cyan';
}) {
  const bgColors: Record<string, string> = {
    blue: 'bg-blue-500/10', emerald: 'bg-emerald-500/10', amber: 'bg-amber-500/10',
    rose: 'bg-rose-500/10', purple: 'bg-purple-500/10', cyan: 'bg-cyan-500/10',
  };
  const textColors: Record<string, string> = {
    blue: 'text-blue-400', emerald: 'text-emerald-400', amber: 'text-amber-400',
    rose: 'text-rose-400', purple: 'text-purple-400', cyan: 'text-cyan-400',
  };
  const glowColors: Record<string, string> = {
    blue: 'bg-blue-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500',
    rose: 'bg-rose-500', purple: 'bg-purple-500', cyan: 'bg-cyan-500',
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 backdrop-blur-md shadow-lg flex flex-col relative overflow-hidden group">
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-[40px] opacity-20 -z-10 transition-opacity group-hover:opacity-40 ${glowColors[color]}`}></div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-slate-400 text-sm font-medium">{title}</h3>
        <div className={`p-2 rounded-lg ${bgColors[color]} shadow-inner`}>{icon}</div>
      </div>
      <div className="flex items-baseline space-x-2">
        <span className="text-3xl font-bold text-white tracking-tight">{value}</span>
        <span className={`text-xs font-semibold ${textColors[color]} bg-slate-800/80 px-1.5 py-0.5 rounded-md`}>
          {trend}
        </span>
      </div>
    </div>
  );
}
