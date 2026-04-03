import React from 'react';
import { NavLink, Outlet } from 'react-router';
import { 
  LayoutDashboard, 
  Send, 
  History, 
  Server, 
  Activity, 
  FileText, 
  Settings,
  Search,
  Bell,
  User,
  Zap,
  RefreshCw
} from 'lucide-react';

export function Layout() {
  return (
    <div className="flex h-screen bg-[#0F172A] text-slate-300 overflow-hidden font-sans selection:bg-blue-500/30">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900/50 border-r border-slate-800/60 backdrop-blur-xl flex flex-col z-20">
        <div className="h-16 flex items-center px-6 border-b border-slate-800/60 shrink-0">
          <Zap className="w-6 h-6 text-blue-500 mr-3" />
          <span className="text-white font-semibold text-lg tracking-tight">JobFlow</span>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
          <NavItem to="/" icon={<LayoutDashboard size={18} />} label="Dashboard" />
          <NavItem to="/submit" icon={<Send size={18} />} label="Submit Job" />
          <NavItem to="/history" icon={<History size={18} />} label="Job History" />
          <NavItem to="/workers" icon={<Server size={18} />} label="Workers" />
          <NavItem to="/metrics" icon={<Activity size={18} />} label="Queue Metrics" />
          
          <div className="pt-6 pb-2 px-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">System</p>
          </div>
          
          <NavItem to="/logs" icon={<FileText size={18} />} label="System Logs" />
          <NavItem to="/settings" icon={<Settings size={18} />} label="Settings" />
        </nav>
        
        <div className="p-4 border-t border-slate-800/60 text-xs text-slate-500 flex items-center">
          <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
          All systems operational
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Top Navbar */}
        <header className="h-16 bg-slate-900/40 backdrop-blur-md border-b border-slate-800/60 flex items-center justify-between px-8 z-10 shrink-0">
          <div className="flex items-center bg-slate-800/50 rounded-lg px-3 py-1.5 border border-slate-700/50 focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/50 transition-all w-80">
            <Search className="w-4 h-4 text-slate-400 mr-2" />
            <input 
              type="text" 
              placeholder="Search jobs, workers, or logs..." 
              className="bg-transparent border-none outline-none text-sm w-full placeholder:text-slate-500 text-slate-200"
            />
          </div>
          
          <div className="flex items-center space-x-4">
            <button onClick={() => window.location.reload()} className="flex items-center justify-center p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors rounded-full" title="Refresh System">
              <RefreshCw className="w-5 h-5" />
            </button>
            <button className="relative p-2 text-slate-400 hover:text-white transition-colors rounded-full hover:bg-slate-800" title="Notifications">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-500 rounded-full border-2 border-slate-900"></span>
            </button>
            <div className="w-px h-6 bg-slate-800"></div>
            <button className="flex items-center space-x-2 p-1.5 hover:bg-slate-800 rounded-lg transition-colors">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white font-medium text-sm border border-slate-700 shadow-sm">
                JD
              </div>
              <span className="text-sm font-medium hidden sm:block">Jane Doe</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8 relative scroll-smooth">
          {/* Subtle background glow */}
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>
          
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `
        flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all group relative
        ${isActive 
          ? 'bg-blue-500/10 text-blue-400' 
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }
      `}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-blue-500 rounded-r-full shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
          )}
          <span className={`mr-3 ${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
            {icon}
          </span>
          {label}
        </>
      )}
    </NavLink>
  );
}
