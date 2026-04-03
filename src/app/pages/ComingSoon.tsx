import React from 'react';
import { Construction } from 'lucide-react';

export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[600px] animate-in fade-in zoom-in duration-500">
      <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mb-6 shadow-inner border border-slate-700/50">
        <Construction className="w-12 h-12 text-slate-400" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-slate-400 max-w-md text-center">
        This section is currently under construction. Check back later for updates.
      </p>
    </div>
  );
}
