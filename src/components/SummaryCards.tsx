import { Activity, BatteryCharging, Clock, Radio, Route, Satellite } from 'lucide-react';
import type { Drone } from '@/sim/types';
import { formatDuration } from '@/sim/engine';
import { formatCoords } from '@/sim/geo';
import { BatteryBar, StatusChip } from './ui';

interface Props {
  drones: Drone[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function SummaryCards({ drones, selectedId, onSelect }: Props) {
  const active = drones.filter((d) => d.status === 'active' || d.status === 'returning');
  const focus = drones.find((d) => d.id === selectedId) ?? drones[0];
  if (!focus) return null;

  const cards = [
    {
      icon: Activity,
      label: 'Fleet Status',
      value: `${active.length}/${drones.length}`,
      sub: 'airborne / total',
      accent: 'text-emerald-400',
    },
    {
      icon: Satellite,
      label: 'GPS Coordinates',
      value: focus.lat.toFixed(4) + '°',
      sub: formatCoords(focus.lat, focus.lon),
      accent: 'text-cyan-400',
      mono: true,
    },
    {
      icon: BatteryCharging,
      label: 'Battery',
      value: `${focus.battery.toFixed(0)}%`,
      sub: `${focus.id} · ${focus.model}`,
      accent: 'text-electric',
      bar: focus.battery,
    },
    {
      icon: Clock,
      label: 'Flight Duration',
      value: formatDuration(focus.flightSeconds),
      sub: `${focus.id} total airborne`,
      accent: 'text-violet-soft',
      mono: true,
    },
    {
      icon: Route,
      label: 'Area Covered',
      value: `${focus.areaCoveredHa.toFixed(2)} ha`,
      sub: `${(focus.packets / 1000).toFixed(1)}k packets sent`,
      accent: 'text-cyan-400',
    },
    {
      icon: Radio,
      label: 'Link Quality',
      value: `${focus.signal.toFixed(0)}%`,
      sub: `${focus.gpsSats} satellites locked`,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((c, i) => (
        <div
          key={c.label}
          onClick={() => onSelect(focus.id)}
          style={{ animationDelay: `${i * 60}ms` }}
          className="panel panel-hover animate-rise cursor-default p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{c.label}</span>
            <span className="icon-chip">
              <c.icon className={`h-4 w-4 ${c.accent}`} />
            </span>
          </div>
          <div className={`mt-2.5 truncate font-display text-xl font-semibold tracking-tight text-slate-100 ${c.mono ? 'font-mono text-lg' : ''}`}>
            {c.value}
          </div>
          {c.bar !== undefined ? (
            <BatteryBar pct={c.bar} className="mt-2" />
          ) : (
            <div className="mt-1.5 truncate text-[11px] text-slate-500">{c.sub}</div>
          )}
          {c.bar !== undefined && <div className="mt-1.5 truncate text-[11px] text-slate-500">{c.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export function FleetStrip({ drones, selectedId, onSelect }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {drones.map((d) => (
        <button
          key={d.id}
          onClick={() => onSelect(d.id)}
          className={`panel flex min-w-[190px] flex-1 items-center gap-3 px-3 py-2.5 text-left transition ${
            selectedId === d.id ? 'border-cyan-400/60 shadow-glow-cyan' : 'hover:border-cyan-400/30'
          }`}
        >
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-slate-200">{d.id}</span>
              <StatusChip status={d.status} />
            </div>
            <BatteryBar pct={d.battery} className="mt-2" />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>{d.battery.toFixed(0)}% batt</span>
              <span>{d.signal.toFixed(0)}% link</span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
