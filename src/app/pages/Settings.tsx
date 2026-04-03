import React, { useState } from 'react';
import { Settings as SettingsIcon, Bell, Shield, Key, Database, User, CreditCard, ChevronRight, Check } from 'lucide-react';

export function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleSave = () => {
    setSaveStatus('saving');
    setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }, 1000);
  };

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'api', label: 'API Keys', icon: Key },
    { id: 'cluster', label: 'Cluster Config', icon: Database },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1 flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-slate-400" />
            Platform Settings
          </h1>
          <p className="text-slate-400 text-sm">Manage your account, team preferences, and cluster configurations.</p>
        </div>
        
        <button 
          onClick={handleSave}
          disabled={saveStatus !== 'idle'}
          className={`px-4 py-2 text-sm font-medium rounded-md shadow-sm transition-all flex items-center justify-center min-w-[120px] ${
            saveStatus === 'saved' 
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)]'
          } disabled:opacity-70`}
        >
          {saveStatus === 'saving' ? (
            <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</span>
          ) : saveStatus === 'saved' ? (
            <span className="flex items-center gap-2"><Check className="w-4 h-4" /> Saved</span>
          ) : (
            'Save Changes'
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Settings Navigation */}
        <div className="md:col-span-1 space-y-1">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-blue-500/10 text-blue-400' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                  {tab.label}
                </div>
                {isActive && <ChevronRight className="w-4 h-4" />}
              </button>
            );
          })}
        </div>

        {/* Settings Content Area */}
        <div className="md:col-span-3">
          <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 md:p-8 backdrop-blur-md shadow-lg min-h-[500px]">
            {activeTab === 'general' && (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div>
                  <h3 className="text-lg font-medium text-white mb-4 border-b border-slate-800 pb-2">Workspace Preferences</h3>
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="text-sm font-medium text-slate-300">Workspace Name</label>
                        <p className="text-xs text-slate-500 mt-1">This is your organization's display name.</p>
                      </div>
                      <div className="sm:col-span-2">
                        <input type="text" defaultValue="Acme Corp Engineering" className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
                      </div>
                    </div>
                    
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="text-sm font-medium text-slate-300">Timezone</label>
                        <p className="text-xs text-slate-500 mt-1">Used for all dashboards and job schedules.</p>
                      </div>
                      <div className="sm:col-span-2">
                        <select className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50">
                          <option>UTC (Coordinated Universal Time)</option>
                          <option>PST (Pacific Standard Time)</option>
                          <option>EST (Eastern Standard Time)</option>
                          <option>CET (Central European Time)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-white mb-4 border-b border-slate-800 pb-2">Default Job Settings</h3>
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="text-sm font-medium text-slate-300">Global Timeout</label>
                        <p className="text-xs text-slate-500 mt-1">Maximum duration a job can run before being terminated.</p>
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-3">
                        <input type="number" defaultValue="3600" className="w-32 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
                        <span className="text-slate-400 text-sm">seconds</span>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="text-sm font-medium text-slate-300">Auto-Retry Strategy</label>
                        <p className="text-xs text-slate-500 mt-1">How failed jobs should be handled by default.</p>
                      </div>
                      <div className="sm:col-span-2">
                        <select className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mb-3">
                          <option>Exponential Backoff</option>
                          <option>Fixed Interval</option>
                          <option>No Retries</option>
                        </select>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-400 text-sm">Max attempts:</span>
                          <input type="number" defaultValue="3" className="w-20 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-slate-800">
                  <h3 className="text-lg font-medium text-rose-500 mb-2">Danger Zone</h3>
                  <p className="text-sm text-slate-400 mb-4">Irreversible actions for this workspace.</p>
                  <button className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 rounded-md text-sm font-medium transition-colors">
                    Delete Workspace
                  </button>
                </div>
              </div>
            )}

            {activeTab !== 'general' && (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4 min-h-[400px]">
                <SettingsIcon className="w-12 h-12 opacity-20" />
                <p>Configuration panel for <strong className="text-slate-300 font-medium">{tabs.find(t => t.id === activeTab)?.label}</strong> is under construction.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
