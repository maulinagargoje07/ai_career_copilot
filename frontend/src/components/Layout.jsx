import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Upload, LayoutDashboard, Briefcase, MessageSquare, Cpu, Menu, X, Activity, ChevronRight } from 'lucide-react'
import { getHealth } from '../services/api'

const NAV = [
  { to: '/upload',    icon: Upload,          label: 'Upload Resume',  desc: 'AI parsing & ATS' },
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard',      desc: 'Career overview' },
  { to: '/jobs',      icon: Briefcase,       label: 'Job Matches',    desc: 'Smart matching' },
  { to: '/chat',      icon: MessageSquare,   label: 'AI Assistant',   desc: 'Career coaching' },
]

export default function Layout() {
  const [ollamaOk, setOllamaOk] = useState(null)
  const [sideOpen, setSideOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    getHealth()
      .then(r => setOllamaOk(r.data.ollama?.online))
      .catch(() => setOllamaOk(false))
  }, [])

  useEffect(() => { setSideOpen(false) }, [location])

  return (
    <div className="flex min-h-screen">
      {/* Mobile overlay */}
      {sideOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-20 lg:hidden animate-fade-in" onClick={() => setSideOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-72 z-30
        flex flex-col transition-transform duration-300 ease-out
        bg-surface-1/80 backdrop-blur-xl border-r border-white/[0.04]
        ${sideOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Brand */}
        <div className="flex items-center gap-3.5 px-6 py-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-mint-400 flex items-center justify-center flex-shrink-0 shadow-lg shadow-brand-500/20">
            <Activity size={18} className="text-white" />
          </div>
          <div>
            <div className="font-bold text-[15px] text-white tracking-tight">AI Career Copilot</div>
            <div className="text-[11px] text-white/30 font-mono">v2.0 · Pro</div>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-5 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 mt-2">
          <p className="text-[10px] uppercase tracking-[0.15em] text-white/20 font-semibold px-3 mb-3">Navigation</p>
          {NAV.map(({ to, icon: Icon, label, desc }) => (
            <NavLink
              key={to} to={to}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-all duration-200 relative ${
                  isActive
                    ? 'nav-active text-white'
                    : 'text-white/40 hover:text-white/70 hover:bg-white/[0.03]'
                }`
              }
            >
              <div className="nav-indicator absolute left-0 top-1/2 -translate-y-1/2" />
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                location.pathname === to
                  ? 'bg-brand-500/20 text-brand-400'
                  : 'bg-white/[0.03] text-white/30 group-hover:text-white/50'
              }`}>
                <Icon size={15} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-[13px] leading-tight">{label}</div>
                <div className="text-[10px] text-white/20 mt-0.5">{desc}</div>
              </div>
              <ChevronRight size={12} className="opacity-0 group-hover:opacity-40 transition-opacity" />
            </NavLink>
          ))}
        </nav>

        {/* Ollama status */}
        <div className="p-4">
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-2.5">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                ollamaOk ? 'bg-emerald-500/10' : 'bg-red-500/10'
              }`}>
                <Cpu size={13} className={ollamaOk ? 'text-emerald-400' : 'text-red-400'} />
              </div>
              <div className="flex-1">
                <div className="text-[11px] text-white/40">AI Engine</div>
                <div className={`text-[11px] font-mono font-semibold ${ollamaOk ? 'text-emerald-400' : 'text-red-400'}`}>
                  {ollamaOk === null ? 'Checking...' : ollamaOk ? 'CONNECTED' : 'OFFLINE'}
                </div>
              </div>
              {ollamaOk && <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" />}
            </div>
            {ollamaOk === false && (
              <p className="mt-2.5 text-[10px] text-white/25 leading-relaxed">
                Run <span className="font-mono text-white/40 bg-white/[0.04] px-1.5 py-0.5 rounded">ollama serve</span> to start
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:ml-72 flex flex-col min-h-screen">
        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center gap-3 px-5 py-4 bg-surface-0/80 backdrop-blur-xl border-b border-white/[0.04] sticky top-0 z-10">
          <button onClick={() => setSideOpen(true)} className="text-white/40 hover:text-white transition-colors">
            <Menu size={20} />
          </button>
          <span className="font-bold text-sm grad">AI Career Copilot</span>
        </header>

        <main className="flex-1 p-5 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
