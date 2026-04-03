import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Search, Filter, Play, Pause, Download, AlertCircle, Info, CheckCircle, Clock } from 'lucide-react';

type LogLevel = 'info' | 'warn' | 'error' | 'success';

interface LogEntry {
  id: string;
  timestamp: Date;
  level: LogLevel;
  worker: string;
  message: string;
}

const LOG_MESSAGES = [
  { level: 'info', msg: 'Worker node initialized and ready to accept jobs' },
  { level: 'success', msg: 'Job JOB-4829 completed successfully' },
  { level: 'info', msg: 'Pulling latest container image for task execution' },
  { level: 'warn', msg: 'High memory usage detected on worker-node-2' },
  { level: 'error', msg: 'Failed to connect to database for JOB-4832' },
  { level: 'info', msg: 'Starting processing for JOB-4830' },
  { level: 'success', msg: 'Data sync completed in 45s' },
  { level: 'info', msg: 'Heartbeat received from worker-node-4' },
  { level: 'warn', msg: 'Queue threshold exceeded, auto-scaling triggered' },
  { level: 'error', msg: 'Job timeout: execution exceeded maximum allowed time' },
];

const WORKERS = ['worker-node-1', 'worker-node-2', 'worker-node-3', 'worker-node-4'];

function generateMockLog(): LogEntry {
  const randomMsg = LOG_MESSAGES[Math.floor(Math.random() * LOG_MESSAGES.length)];
  return {
    id: Math.random().toString(36).substring(7),
    timestamp: new Date(),
    level: randomMsg.level as LogLevel,
    worker: WORKERS[Math.floor(Math.random() * WORKERS.length)],
    message: randomMsg.msg,
  };
}

export function SystemLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [filterLevel, setFilterLevel] = useState<LogLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Initial logs
  useEffect(() => {
    const initialLogs = Array.from({ length: 20 }).map((_, i) => ({
      ...generateMockLog(),
      timestamp: new Date(Date.now() - (20 - i) * 1500)
    }));
    setLogs(initialLogs);
  }, []);

  // Streaming logs
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setLogs(prev => [...prev.slice(-100), generateMockLog()]);
    }, 2000);

    return () => clearInterval(interval);
  }, [isPaused]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (!isPaused && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isPaused]);

  const filteredLogs = logs.filter(log => {
    const matchesLevel = filterLevel === 'all' || log.level === filterLevel;
    const matchesSearch = log.message.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          log.worker.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const getLevelColor = (level: LogLevel) => {
    switch(level) {
      case 'info': return 'text-blue-400';
      case 'success': return 'text-emerald-400';
      case 'warn': return 'text-amber-400';
      case 'error': return 'text-rose-400';
      default: return 'text-slate-400';
    }
  };

  const getLevelIcon = (level: LogLevel) => {
    switch(level) {
      case 'info': return <Info className="w-3.5 h-3.5" />;
      case 'success': return <CheckCircle className="w-3.5 h-3.5" />;
      case 'warn': return <AlertCircle className="w-3.5 h-3.5" />;
      case 'error': return <AlertCircle className="w-3.5 h-3.5" />;
      default: return <Info className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1 flex items-center gap-2">
            <Terminal className="w-6 h-6 text-blue-400" />
            System Logs
          </h1>
          <p className="text-slate-400 text-sm">Real-time streaming logs from all worker nodes.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search logs..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 w-64 transition-all"
            />
          </div>
          
          <select 
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value as LogLevel | 'all')}
            className="px-3 py-2 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <option value="all">All Levels</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warn">Warning</option>
            <option value="error">Error</option>
          </select>

          <button 
            onClick={() => setIsPaused(!isPaused)}
            className={`px-3 py-2 flex items-center gap-2 text-sm font-medium rounded-lg border transition-all ${
              isPaused 
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20' 
                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
            }`}
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>

          <button className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm text-slate-300 transition-all flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      <div className="flex-1 bg-[#0d1117] border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col font-mono text-sm">
        {/* Terminal Header */}
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-rose-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-emerald-500/80"></div>
            </div>
            <span className="ml-2 text-xs text-slate-500 font-sans tracking-wider">jobflow-cluster-logs</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                {!isPaused && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isPaused ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              </span>
              {isPaused ? 'Paused' : 'Live stream'}
            </span>
          </div>
        </div>

        {/* Terminal Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 font-sans">
              <Filter className="w-8 h-8 mb-2 opacity-50" />
              <p>No logs match your current filters.</p>
            </div>
          ) : (
            filteredLogs.map((log, i) => (
              <div key={log.id} className="group flex flex-col sm:flex-row hover:bg-white/[0.02] px-2 py-1 rounded transition-colors">
                <div className="flex items-center sm:w-64 shrink-0 text-slate-500 gap-3">
                  <span className="flex items-center gap-1.5 w-20">
                    <Clock className="w-3.5 h-3.5 opacity-50" />
                    {log.timestamp.toLocaleTimeString(undefined, { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
                  </span>
                  <span className={`flex items-center gap-1.5 w-24 capitalize ${getLevelColor(log.level)}`}>
                    {getLevelIcon(log.level)}
                    {log.level}
                  </span>
                  <span className="text-slate-600 hidden sm:inline-block w-24 truncate" title={log.worker}>
                    [{log.worker}]
                  </span>
                </div>
                <div className="text-slate-300 ml-4 sm:ml-0 break-words flex-1 group-hover:text-slate-200 transition-colors">
                  {log.message}
                </div>
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  );
}
