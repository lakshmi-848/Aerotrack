import { ArrowDown, ArrowUp, Globe, Signal, Users, Wifi } from 'lucide-react';
import type { Drone, TrafficSample } from '@/sim/types';
import { DatasetInsights } from '@/components/DatasetInsights';

interface Props {
  drones: Drone[];
  traffic: TrafficSample[];
  timeRange: string;
  onTimeRange: (r: string) => void;
  children?: (visible: TrafficSample[]) => React.ReactNode;
}

const RANGES = ['6h', '12h', '24h'];

export function NetworkView({ drones, traffic, timeRange, onTimeRange, children }: Props) {
  const visible = timeRange === '6h' ? traffic.slice(-6) : timeRange === '12h' ? traffic.slice(-12) : traffic;
  const last = traffic[traffic.length - 1];
  const prev = traffic[traffic.length - 2] ?? last;
  const connected = drones.filter((d) => d.status === 'active' || d.status === 'returning').length;
  const latency = 24 + (drones.length - connected) * 3;
  const packetLoss = (1 - connected / drones.length) * 4 + 0.4;

  const stats = [
    { icon: ArrowUp, label: 'Uplink (TX)', value: `${last.tx} KB/s`, delta: last.tx - prev.tx, accent: 'text-cyan-400' },
    { icon: ArrowDown, label: 'Downlink (RX)', value: `${last.rx} KB/s`, delta: last.rx - prev.rx, accent: 'text-violet-soft' },
    { icon: Users, label: 'Connected Nodes', value: `${connected}/${drones.length}`, accent: 'text-emerald-400' },
    { icon: Signal, label: 'Avg Latency', value: `${latency.toFixed(0)} ms`, accent: 'text-electric' },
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
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-2xl font-semibold text-slate-100">{s.value}</span>
              {s.delta !== undefined && (
                <span className={`font-mono text-[11px] ${s.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {s.delta >= 0 ? '▲' : '▼'} {Math.abs(s.delta)}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">vs previous hour · simulated</div>
          </div>
        ))}
      </div>

      <div className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-200">Mesh Network Traffic (SIMULATED)</h3>
          <div className="flex gap-1.5">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => onTimeRange(r)}
                className={`rounded border px-2.5 py-1 font-mono text-[11px] transition ${
                  timeRange === r ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300' : 'border-navy-600 text-slate-400 hover:text-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3">{children ? children(visible) : null}</div>
      </div>

      <DatasetInsights />

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Wifi className="h-4 w-4 text-cyan-400" /> Node Link Budget
          </h3>
          <div className="mt-3 space-y-3">
            {drones.map((d) => (
              <div key={d.id} className="flex items-center gap-3">
                <span className="w-16 font-mono text-xs text-slate-300">{d.id}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-navy-700">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-electric to-cyan-400 transition-all duration-700"
                    style={{ width: `${d.signal}%` }}
                  />
                </div>
                <span className="w-12 text-right font-mono text-xs text-slate-400">{d.signal.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Globe className="h-4 w-4 text-violet-soft" /> Mesh Topology Summary
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-4 font-mono text-xs">
            <div>
              <div className="text-slate-500">Packet loss</div>
              <div className="mt-1 text-lg text-emerald-300">{packetLoss.toFixed(2)}%</div>
            </div>
            <div>
              <div className="text-slate-500">Mesh hops (avg)</div>
              <div className="mt-1 text-lg text-cyan-300">2.4</div>
            </div>
            <div>
              <div className="text-slate-500">Bandwidth mode</div>
              <div className="mt-1 text-lg text-slate-200">20 MHz</div>
            </div>
            <div>
              <div className="text-slate-500">Radio band</div>
              <div className="mt-1 text-lg text-slate-200">5.8 GHz</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
