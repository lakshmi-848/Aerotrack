import { BatteryCharging, Compass, Gauge, MapPin, Mountain, Navigation } from 'lucide-react';
import { formatCoords } from '@/sim/geo';
import { formatDuration } from '@/sim/engine';
import type { Drone } from '@/sim/types';
import { BatteryBar, StatusChip } from '@/components/ui';
import { useDataSource } from '@/data/DataSourceContext';

function NACard({
  icon: Icon,
  label,
  unit,
  value,
  accent = 'text-cyan-300',
}: {
  icon: typeof Gauge;
  label: string;
  unit: string;
  value: string | null;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-navy-600/40 bg-navy-850/70 p-3.5 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-slate-500" />
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</span>
      </div>
      <div className="mt-1.5 font-mono text-lg font-semibold leading-none">
        {value === null ? <span className="text-base text-slate-600">N/A</span> : <span className={accent}>{value}</span>}
        {value !== null && <span className="ml-1 text-[11px] font-normal text-slate-500">{unit}</span>}
      </div>
    </div>
  );
}

export function DroneDetailPanel({ drone }: { drone: Drone | undefined }) {
  const { status } = useDataSource();

  if (!drone) {
    return (
      <div className="panel flex items-center justify-center p-10 text-sm text-slate-500">
        Select a drone from the map or fleet roster to see its details.
      </div>
    );
  }

  const live = status === 'live' && drone.live === true;
  const lowBattery = drone.battery < 30;
  const battColor = drone.battery >= 60 ? 'text-emerald-300' : drone.battery >= 30 ? 'text-amber-300' : 'text-rose-300';

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-navy-600/50 bg-navy-900/60 px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-400/10">
          <Navigation className="h-4 w-4 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold tracking-wide text-slate-100">{drone.id}</span>
            <StatusChip status={drone.status} />
          </div>
          <div className="truncate text-[11px] text-slate-500">
            {drone.name} · {drone.model}
          </div>
        </div>
        <span className={`ml-auto ${live ? 'live-badge' : 'sim-badge'}`}>
          {live ? 'Live telemetry' : status === 'live' ? 'API drone · sim fallback' : 'Simulated telemetry'}
        </span>
      </div>

      <div className="space-y-3 p-4">
        {/* GPS information card */}
        <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/[0.04] p-3.5">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-[10px] font-medium uppercase tracking-wider text-cyan-300/80">GPS Position</span>
            <span className="ml-auto font-mono text-[10px] text-slate-500">{drone.gpsSats} sats</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Latitude</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-cyan-300">{drone.lat.toFixed(5)}°</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Longitude</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-cyan-300">{drone.lon.toFixed(5)}°</div>
            </div>
          </div>
          <div className="mt-2 border-t border-navy-600/40 pt-2 font-mono text-[11px] text-slate-400">
            {formatCoords(drone.lat, drone.lon)}
          </div>
        </div>

        {/* Altitude / speed / heading cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <NACard icon={Mountain} label="Altitude" unit="m" value={Number.isFinite(drone.alt) ? drone.alt.toFixed(1) : null} />
          <NACard icon={Gauge} label="Ground speed" unit="m/s" value={Number.isFinite(drone.speed) ? drone.speed.toFixed(1) : null} />
          <NACard icon={Compass} label="Heading" unit="°" value={Number.isFinite(drone.heading) ? drone.heading.toFixed(0) : null} />
        </div>

        {/* Battery status card */}
        <div
          className={`rounded-xl border p-3.5 transition-colors ${
            lowBattery ? 'border-rose-400/35 bg-rose-400/[0.05]' : 'border-navy-600/40 bg-navy-850/70'
          }`}
        >
          <div className="flex items-center gap-2">
            <BatteryCharging className={`h-3.5 w-3.5 ${lowBattery ? 'text-rose-300' : 'text-slate-500'}`} />
            <span className={`text-[10px] font-medium uppercase tracking-wider ${lowBattery ? 'text-rose-300' : 'text-slate-500'}`}>
              Battery {lowBattery && '· LOW'}
            </span>
            <span className={`ml-auto font-mono text-lg font-semibold ${battColor}`}>{drone.battery.toFixed(0)}%</span>
          </div>
          <BatteryBar pct={drone.battery} className="mt-2 h-2" />
        </div>

        {/* Secondary readouts */}
        <div className="grid grid-cols-2 gap-3 font-mono text-[11px] sm:grid-cols-4">
          {[
            ['Signal', Number.isFinite(drone.signal) ? `${drone.signal.toFixed(0)}%` : null],
            ['Packets TX', drone.packets >= 0 ? drone.packets.toLocaleString() : null],
            ['Flight time', drone.flightSeconds >= 0 ? formatDuration(drone.flightSeconds) : null],
            ['Area covered', drone.areaCoveredHa >= 0 ? `${drone.areaCoveredHa.toFixed(2)} ha` : null],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-lg border border-navy-600/30 bg-navy-900/50 px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-wider text-slate-500">{k}</div>
              <div className="mt-0.5 text-slate-300">
                {v === null ? <span className="text-slate-600">N/A</span> : v}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
