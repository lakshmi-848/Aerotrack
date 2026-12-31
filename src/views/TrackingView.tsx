import { Activity, Clock, MapPin } from 'lucide-react';
import { formatCoords } from '@/sim/geo';
import { formatDuration } from '@/sim/engine';
import type { Drone, GeofenceZone } from '@/sim/types';
import { BatteryBar, SignalBars, StatusChip } from '@/components/ui';
import { DroneDetailPanel } from '@/components/DroneDetailPanel';
import { useDataSource } from '@/data/DataSourceContext';
import { DroneMap } from '@/components/DroneMap';

interface Props {
  drones: Drone[];
  zones: GeofenceZone[];
  onToggleZone: (id: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function TrackingView({ drones, zones, onToggleZone, selectedId, onSelect }: Props) {
  const focus = drones.find((d) => d.id === selectedId) ?? drones[0];
  const { status } = useDataSource();

  return (
    <div className="space-y-4">
      <DroneDetailPanel drone={focus} />
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">

      <div className="panel flex flex-col overflow-hidden">
        <div className="border-b border-navy-600/50 px-4 py-3">
          <h3 className="font-display text-sm font-semibold text-slate-200">Fleet Roster</h3>
        </div>
        <div className="divide-y divide-navy-700/50 overflow-y-auto" style={{ maxHeight: 480 }}>
          {drones.map((d) => (
            <button
              key={d.id}
              onClick={() => onSelect(d.id)}
              className={`w-full px-4 py-3 text-left transition hover:bg-navy-800/50 ${d.id === focus?.id ? 'bg-electric/10 shadow-[inset_2px_0_0_0_#2f7bff]' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-100">{d.id}</span>
                <StatusChip status={d.status} />
              </div>
              <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px] text-slate-500">
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{formatCoords(d.lat, d.lon)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <BatteryBar pct={d.battery} />
                <span className="w-9 text-right font-mono text-[10px] text-slate-400">{d.battery.toFixed(0)}%</span>
              </div>
              <div className="mt-1 flex items-center gap-3 font-mono text-[10px] text-slate-500">
                <span className="flex items-center gap-1"><Activity className="h-3 w-3" />{d.speed.toFixed(1)} m/s</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDuration(d.flightSeconds)}</span>
                <span className="ml-auto"><SignalBars value={d.signal} /></span>
              </div>
            </button>
          ))}
        </div>
        <div className="border-t border-navy-600/50 p-3 text-center font-mono text-[10px] text-slate-600">
          {drones.length} AIRCRAFT ·{' '}
          {drones.some((d) => d.live)
            ? `${drones.filter((d) => d.live).length} LIVE API · ${drones.filter((d) => !d.live).length} SIMULATED`
            : status === 'live'
              ? 'LIVE API TELEMETRY'
              : 'TELEMETRY SIMULATED'}
        </div>
      </div>
      </div>

      <DroneMap
        drones={drones}
        zones={zones}
        selectedId={selectedId}
        onSelect={(id) => id && onSelect(id)}
        planMode={false}
        planPoints={[]}
        onPlanAdd={() => {}}
        onPlanClear={() => {}}
        onToggleZone={onToggleZone}
      />
    </div>
  );
}
