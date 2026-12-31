import type { DroneStatus } from '@/sim/types';

export const STATUS_STYLES: Record<DroneStatus, { label: string; dot: string; text: string; bg: string }> = {
  active: { label: 'Active', dot: 'bg-emerald-400', text: 'text-emerald-300', bg: 'bg-emerald-400/10 border-emerald-400/30' },
  returning: { label: 'Returning', dot: 'bg-cyan-400', text: 'text-cyan-300', bg: 'bg-cyan-400/10 border-cyan-400/30' },
  charging: { label: 'Charging', dot: 'bg-amber-400', text: 'text-amber-300', bg: 'bg-amber-400/10 border-amber-400/30' },
  standby: { label: 'Standby', dot: 'bg-slate-400', text: 'text-slate-300', bg: 'bg-slate-400/10 border-slate-400/30' },
  paused: { label: 'Paused', dot: 'bg-rose-400', text: 'text-rose-300', bg: 'bg-rose-400/10 border-rose-400/30' },
};

export function StatusChip({ status }: { status: DroneStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${s.bg} ${s.text}`}>
      <span className="relative flex h-1.5 w-1.5">
        <span className={`absolute inline-flex h-full w-full rounded-full ${s.dot} opacity-75 animate-ping-slow`} />
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {s.label}
    </span>
  );
}

export function batteryColor(pct: number) {
  if (pct >= 60) return 'bg-emerald-400';
  if (pct >= 30) return 'bg-amber-400';
  return 'bg-rose-400';
}

export function BatteryBar({ pct, className = '' }: { pct: number; className?: string }) {
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-navy-700 ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-700 ${batteryColor(pct)}`}
        style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
      />
    </div>
  );
}

export function SignalBars({ value }: { value: number }) {
  const bars = [20, 40, 60, 80, 100];
  return (
    <div className="flex items-end gap-0.5" title={`Signal ${value.toFixed(0)}%`}>
      {bars.map((b) => (
        <div
          key={b}
          className={`w-1 rounded-sm ${value >= b - 15 ? 'bg-cyan-400' : 'bg-navy-600'}`}
          style={{ height: 3 + (b / 100) * 10 }}
        />
      ))}
    </div>
  );
}
