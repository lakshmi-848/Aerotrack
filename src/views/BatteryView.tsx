import { useState } from 'react';
import { BatteryChart } from '@/components/BatteryChart';
import { BatteryBar, STATUS_STYLES } from '@/components/ui';
import { DataBadge } from '@/data/DataSourceContext';
import { formatDuration } from '@/sim/engine';
import type { Drone } from '@/sim/types';
import { BatteryCharging, BatteryLow, Gauge, Thermometer } from 'lucide-react';

export function BatteryView({ drones, batteryHistory }: { drones: Drone[]; batteryHistory: Array<{ label: string; value: number }> }) {
  const [sortBy, setSortBy] = useState<'battery' | 'id'>('battery');
  const sorted = [...drones].sort((a, b) => (sortBy === 'battery' ? a.battery - b.battery : a.id.localeCompare(b.id)));
  const fleetAvg = drones.reduce((s, d) => s + d.battery, 0) / drones.length;
  const temps = drones.map((d) => 22 + (100 - d.battery) * 0.08 + (d.status === 'charging' ? 6 : 0));

  const stats = [
    { icon: BatteryCharging, label: 'Fleet Average', value: `${fleetAvg.toFixed(1)}%`, accent: 'text-cyan-400' },
    { icon: Gauge, label: 'Lowest Pack', value: `${Math.min(...drones.map((d) => d.battery)).toFixed(0)}%`, accent: 'text-rose-400' },
    { icon: BatteryLow, label: 'Cells Tracked', value: `${drones.length * 6}`, accent: 'text-electric' },
    { icon: Thermometer, label: 'Avg Pack Temp', value: `${(temps.reduce((s, t) => s + t, 0) / temps.length).toFixed(1)} °C`, accent: 'text-violet-soft' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{s.label}</span>
              <s.icon className={`h-4 w-4 ${s.accent}`} />
            </div>
            <div className="mt-2 font-display text-2xl font-semibold text-slate-100">{s.value}</div>
            <div className="text-[11px] text-slate-500">Simulated telemetry</div>
          </div>
        ))}
      </div>

      <div className="panel p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-200">Fleet Battery Level — Last 24h</h3>
          <DataBadge />
        </div>
        <div className="mt-2">
          <BatteryChart data={batteryHistory} />
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-navy-600/50 px-4 py-3">
          <h3 className="font-display text-sm font-semibold text-slate-200">Per-Drone Packs</h3>
          <div className="flex gap-2">
            {(['battery', 'id'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
                  sortBy === s ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-300' : 'border-navy-600 text-slate-500 hover:text-slate-300'
                }`}
              >
                Sort: {s}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-navy-700/50">
          {sorted.map((d, i) => (
            <div key={d.id} className="flex items-center gap-4 px-4 py-3 transition hover:bg-navy-800/40">
              <span className="w-16 font-mono text-xs font-semibold text-slate-200">{d.id}</span>
              <span className={`hidden w-24 rounded border px-2 py-0.5 text-center text-[11px] sm:block ${STATUS_STYLES[d.status].bg} ${STATUS_STYLES[d.status].text}`}>
                {STATUS_STYLES[d.status].label}
              </span>
              <div className="flex-1">
                <BatteryBar pct={d.battery} />
              </div>
              <span className="w-12 text-right font-mono text-sm text-slate-100">{d.battery.toFixed(0)}%</span>
              <span className="hidden w-28 text-right font-mono text-[11px] text-slate-500 md:block">{formatDuration(d.flightSeconds)}</span>
              <span className="hidden w-20 text-right font-mono text-[11px] text-slate-500 lg:block">{temps[i].toFixed(1)}°C</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
