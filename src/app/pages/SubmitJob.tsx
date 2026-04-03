import React, { useState, useRef } from 'react';
import { Upload, FileCode, Send, ShieldAlert, CheckCircle2, X, Layers } from 'lucide-react';
import { useNavigate } from 'react-router';
import { jobsApi, JobType } from '../lib/api';

const JOB_TYPES: { value: JobType; label: string; description: string }[] = [
  { value: 'image_processing',  label: 'Image Processing',  description: 'Resize, convert, and optimize images' },
  { value: 'csv_analysis',      label: 'CSV Analysis',      description: 'Analyze datasets, generate statistics' },
  { value: 'report_generation', label: 'Report Generation', description: 'Generate PDF/HTML reports' },
];

const DEFAULT_PAYLOADS: Record<JobType, string> = {
  image_processing:  JSON.stringify({ width: 1920, height: 1080, format: 'jpeg', quality: 85 }, null, 2),
  csv_analysis:      JSON.stringify({ delimiter: ',', has_header: true, analysis_type: 'descriptive' }, null, 2),
  report_generation: JSON.stringify({ report_type: 'summary', include_charts: true, format: 'pdf', title: 'Monthly Report' }, null, 2),
};

export function SubmitJob() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [jobType, setJobType]   = useState<JobType>('image_processing');
  const [payload, setPayload]   = useState(DEFAULT_PAYLOADS.image_processing);
  const [priority, setPriority] = useState<'low' | 'normal' | 'high'>('normal');
  const [files, setFiles]       = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting]   = useState(false);
  const [submitProgress, setSubmitProgress] = useState({ done: 0, total: 0 });
  const [error, setError]       = useState<string | null>(null);
  const [batchDone, setBatchDone] = useState(false);
  const [lastJobId, setLastJobId] = useState<string | null>(null);

  function handleTypeChange(type: JobType) {
    setJobType(type);
    setPayload(DEFAULT_PAYLOADS[type]);
  }

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const arr = Array.from(incoming);
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const fresh = arr.filter((f) => !existing.has(`${f.name}-${f.size}`));
      return [...prev, ...fresh];
    });
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    addFiles(e.dataTransfer.files);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    let parsedPayload: Record<string, unknown> = {};
    try {
      parsedPayload = JSON.parse(payload);
    } catch {
      setError('Invalid JSON in parameters field');
      setIsSubmitting(false);
      return;
    }
    parsedPayload.priority = priority;

    // No files — single job with no file attachment
    if (files.length === 0) {
      try {
        const result = await jobsApi.create({ job_type: jobType, payload: parsedPayload });
        setLastJobId(result.jobId);
        setBatchDone(true);
        setSubmitProgress({ done: 1, total: 1 });
        setTimeout(() => navigate(`/job/${result.jobId}`), 1800);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to submit job');
        setIsSubmitting(false);
      }
      return;
    }

    // Batch mode — one job per file, submitted sequentially
    const total = files.length;
    setSubmitProgress({ done: 0, total });
    let succeeded = 0;
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const form = new FormData();
        form.append('job_type', jobType);
        form.append('file', files[i]);
        form.append('payload', JSON.stringify({ ...parsedPayload, original_name: files[i].name }));
        await jobsApi.create(form);
        succeeded++;
      } catch (err) {
        errors.push(`${files[i].name}: ${err instanceof Error ? err.message : 'failed'}`);
      }
      setSubmitProgress({ done: i + 1, total });
    }

    if (succeeded === 0) {
      setError(`All ${total} jobs failed.\n${errors.join('\n')}`);
      setIsSubmitting(false);
      return;
    }

    setBatchDone(true);
    if (errors.length > 0) setError(`${errors.length} of ${total} failed: ${errors[0]}`);
    setTimeout(() => navigate('/history'), 2000);
  }

  // ── Success screen ───────────────────────────────────────────────────────
  if (batchDone) {
    const { done, total } = submitProgress;
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[600px] animate-in zoom-in duration-300">
        <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(16,185,129,0.2)] relative">
          <div className="absolute inset-0 rounded-full border border-emerald-500/50 animate-ping" />
          <CheckCircle2 className="w-10 h-10 text-emerald-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">
          {total === 1 ? 'Job Submitted!' : `${done} Jobs Queued!`}
        </h2>
        <p className="text-slate-400 mb-1">
          {total === 1
            ? 'Your job is now in the processing queue.'
            : `${done} jobs are now processing in parallel across workers.`}
        </p>
        {total === 1 && lastJobId && (
          <p className="text-slate-500 font-mono text-xs mb-2">{lastJobId}</p>
        )}
        {error && <p className="text-amber-400 text-sm mt-2">{error}</p>}
        <p className="text-slate-500 text-sm mt-3">
          Redirecting to {total === 1 ? 'job details' : 'job history'}...
        </p>
      </div>
    );
  }

  // ── Main form ────────────────────────────────────────────────────────────
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Submit New Job</h1>
        <p className="text-slate-400 text-sm">
          Upload one or more files — each file becomes a separate job processed in parallel by the worker cluster.
        </p>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-md shadow-xl relative">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500" />

        <form onSubmit={handleSubmit} className="p-8 space-y-8">

          {/* Job Type */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-300">
              Job Type <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {JOB_TYPES.map((type) => (
                <label key={type.value} className="cursor-pointer">
                  <input
                    type="radio" name="jobType" value={type.value}
                    checked={jobType === type.value}
                    onChange={() => handleTypeChange(type.value)}
                    className="sr-only"
                  />
                  <div className={`p-4 rounded-lg border transition-all ${
                    jobType === type.value
                      ? 'bg-slate-800 border-blue-500/50 text-blue-400'
                      : 'border-slate-700/60 bg-slate-950/50 text-slate-400 hover:bg-slate-800/50'
                  }`}>
                    <span className="block text-sm font-semibold mb-1">{type.label}</span>
                    <span className="text-xs text-slate-500">{type.description}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Multi-file upload */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-300">
                Input Files
                <span className="ml-2 text-xs text-slate-500 font-normal">each file = 1 job</span>
              </label>
              {files.length > 0 && (
                <span className="flex items-center gap-1.5 text-xs text-blue-400">
                  <Layers className="w-3.5 h-3.5" />
                  {files.length} file{files.length !== 1 ? 's' : ''} selected
                </span>
              )}
            </div>

            {/* Drop zone */}
            <div
              onDrop={handleFileDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700/60 rounded-xl p-8 hover:bg-slate-800/30 hover:border-blue-500/50 transition-all group flex flex-col items-center justify-center cursor-pointer"
            >
              <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-inner">
                <Upload className="w-6 h-6 text-slate-400 group-hover:text-blue-400 transition-colors" />
              </div>
              <p className="text-sm font-medium text-slate-200 mb-1">Click to select files or drag and drop</p>
              <p className="text-xs text-slate-500">
                Select multiple files to watch them queue and process in parallel
              </p>
              <p className="text-xs text-slate-600 mt-1">ZIP, JSON, CSV, PNG, JPG — up to 100MB each</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />

            {/* File list */}
            {files.length > 0 && (
              <div className="space-y-2 mt-1">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-lg px-4 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileCode className="w-4 h-4 text-blue-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-slate-200 truncate">{file.name}</p>
                        <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 ml-4">
                      <span className="text-xs text-slate-600 font-mono bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/50">
                        Job #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="p-1 text-slate-600 hover:text-rose-400 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {files.length > 1 && (
                  <p className="flex items-center gap-2 text-xs text-slate-500 pt-1 pl-1">
                    <Layers className="w-3.5 h-3.5 text-blue-400" />
                    <span>
                      <span className="text-blue-400 font-medium">{files.length} jobs</span> will be queued
                      simultaneously and distributed across available workers
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Priority */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-300">Execution Priority</label>
            <div className="grid grid-cols-3 gap-4">
              {(['low', 'normal', 'high'] as const).map((p) => (
                <label key={p} className="cursor-pointer">
                  <input type="radio" name="priority" value={p} checked={priority === p} onChange={() => setPriority(p)} className="sr-only" />
                  <div className={`px-4 py-3 rounded-lg border text-center transition-all ${
                    priority === p
                      ? `bg-slate-800 ${p === 'high' ? 'border-rose-500/50 text-rose-400' : 'border-blue-500/50 text-blue-400'}`
                      : 'border-slate-700/60 bg-slate-950/50 hover:bg-slate-800/50'
                  }`}>
                    <span className="block text-sm font-medium capitalize">{p}</span>
                    <span className="text-xs text-slate-500 mt-1 block">
                      {p === 'low' ? 'Background tasks' : p === 'normal' ? 'Standard queue' : 'Skip the queue'}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Parameters JSON */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-300 flex items-center">
                <FileCode className="w-4 h-4 mr-2 text-slate-400" /> Parameters (JSON)
                <span className="ml-2 text-xs text-slate-500 font-normal">applied to all jobs</span>
              </label>
              <button
                type="button"
                onClick={() => setPayload(DEFAULT_PAYLOADS[jobType])}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Load Template
              </button>
            </div>
            <textarea
              rows={6}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-700/60 rounded-lg p-4 font-mono text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all shadow-inner"
            />
            <div className="flex items-start text-xs text-amber-500 bg-amber-500/10 p-2 rounded border border-amber-500/20">
              <ShieldAlert className="w-4 h-4 mr-2 shrink-0" />
              Parameters are applied to every job in the batch.
            </div>
          </div>

          {/* Batch progress bar (shown while submitting) */}
          {isSubmitting && submitProgress.total > 1 && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Submitting jobs to queue...</span>
                <span>{submitProgress.done} / {submitProgress.total}</span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-800 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${(submitProgress.done / submitProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {error && !batchDone && (
            <div className="flex items-start text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 text-sm">
              <ShieldAlert className="w-4 h-4 mr-2 mt-0.5 shrink-0" />
              <pre className="whitespace-pre-wrap break-words font-sans">{error}</pre>
            </div>
          )}

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <div className="text-sm text-slate-500">
              {files.length > 1 && (
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-400 font-medium">{files.length} jobs</span> ready to queue
                </span>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <button
                type="button"
                className="px-6 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                onClick={() => navigate('/history')}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`flex items-center px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)] ${isSubmitting ? 'opacity-75 cursor-not-allowed' : ''}`}
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {submitProgress.total > 1
                      ? `Submitting ${submitProgress.done + 1} of ${submitProgress.total}...`
                      : 'Submitting...'}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    {files.length > 1 ? `Submit ${files.length} Jobs` : 'Submit Job'}
                  </>
                )}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
