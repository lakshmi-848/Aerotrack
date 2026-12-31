import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Bell,
  History,
  Map,
  Network,
  Radio,
  Shield,
  X,
} from 'lucide-react';

export type ViewId =
  | 'dashboard'
  | 'tracking'
  | 'geofencing'
  | 'network'
  | 'battery'
  | 'missions'
  | 'alerts';

export const NAV: Array<{ id: ViewId; label: string; icon: typeof Activity }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Activity },
  { id: 'tracking', label: 'Live Tracking', icon: Map },
  { id: 'geofencing', label: 'Geofencing', icon: Shield },
  { id: 'network', label: 'Network Analytics', icon: Network },
  { id: 'battery', label: 'Battery Monitoring', icon: BatteryCharging },
  { id: 'missions', label: 'Mission History', icon: History },
  { id: 'alerts', label: 'Alerts', icon: Bell },
];

export function Sidebar({
  view,
  onNavigate,
  unacked,
  open,
  onClose,
}: {
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  unacked: number;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-navy-600/40 bg-navy-900/90 backdrop-blur-xl transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-navy-600/40 px-5 py-4">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-electric shadow-glow-cyan">
            <Radio className="h-5 w-5 text-navy-950" />
            <span className="absolute inset-0 rounded-lg bg-cyan-400/40 blur-md" />
            <Radio className="absolute h-5 w-5 text-navy-950" />
          </div>
          <div className="flex-1">
            <div className="font-display text-base font-bold tracking-wide text-slate-100 text-glow-cyan">AeroTrack</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-cyan-400/80">Network Intelligence</div>
          </div>
          <button onClick={onClose} className="text-slate-500 transition hover:text-slate-300 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.map((item) => {
            const activeView = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition duration-200 ${
                  activeView
                    ? 'bg-gradient-to-r from-electric/20 to-cyan-400/10 text-cyan-300 shadow-[inset_2px_0_0_0_#22d3ee]'
                    : 'text-slate-400 hover:bg-navy-800/80 hover:text-slate-200 hover:shadow-[inset_2px_0_0_0_#1f3a6b]'
                }`}
              >
                <item.icon className={`h-4 w-4 ${activeView ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                {item.label}
                {item.id === 'alerts' && unacked > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500/90 px-1.5 font-mono text-[10px] font-bold text-white">
                    {unacked}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-navy-600/50 p-4">
          <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">Simulation Mode</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              All telemetry, routes and alerts on this platform are simulated for demonstration. No live aircraft are connected.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-slate-600">
            <span>AEROTACK v0.9.2</span>
            <span className="text-emerald-500">CORE ONLINE</span>
          </div>
        </div>
      </aside>
    </>
  );
}
