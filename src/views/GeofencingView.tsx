import { Power, PowerOff, Shield, ShieldAlert, Trash2, Waypoints } from 'lucide-react';
import type { Drone, GeofenceZone, Waypoint } from '@/sim/types';
import { distanceM } from '@/sim/geo';
import { DroneMap } from '@/components/DroneMap';

interface Props {
  drones: Drone[];
  zones: GeofenceZone[];
  planMode: boolean;
  planPoints: Waypoint[];
  onPlanToggle: () => void;
  onPlanClear: () => void;
  onPlanAdd: (p: Waypoint) => void;
  onToggleZone: (id: string) => void;
  onToggleDrone: (id: string) => void;
}

export function GeofencingView(p: Props) {
  // Live violation state derived from the same boundary rule the engine uses
  // (distance < radius on enabled zones). Invalid GPS is ignored, not treated
  // as a violation.
  const violations = p.zones
    .filter((z) => z.enabled)
    .flatMap((z) =>
      p.drones
        .filter((d) => Number.isFinite(d.lat) && Number.isFinite(d.lon) && Math.abs(d.lat) <= 90 && Math.abs(d.lon) <= 180)
        .filter((d) => distanceM({ lat: d.lat, lon: d.lon }, z) < z.radiusM)
        .map((d) => ({ droneId: d.id, droneLat: d.lat, droneLon: d.lon, zone: z }))
    );

  return (
    <div className="space-y-4">
      <div className={`panel flex flex-wrap items-center gap-3 p-4 ${violations.length > 0 ? 'border-rose-400/40' : ''}`}>
        <ShieldAlert className={`h-5 w-5 shrink-0 ${violations.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`} />
        <div className="min-w-0">
          <div className="font-display text-sm font-semibold text-slate-200">
            {violations.length === 0 ? 'All aircraft within permitted boundaries' : `${violations.length} active geofence event${violations.length > 1 ? 's' : ''}`}
          </div>
          <div className="text-[11px] text-slate-500">
            {violations.length === 0
              ? 'Continuous monitoring against all enforced zones · detection from live coordinates'
              : violations.map((v) => `${v.droneId} → ${v.zone.name} (${v.zone.type})`).join(' · ')}
          </div>
        </div>
        <span className={`ml-auto ${violations.length > 0 ? 'live-badge' : 'sim-badge'}`}>
          {violations.length > 0 ? 'Violation detected' : 'All clear'}
        </span>
        {violations.length > 0 && (
          <span className="w-full font-mono text-[10px] text-slate-600">
            Continuous violations raise alerts automatically with a 2-minute deduplication window (see Alerts page).
          </span>
        )}
      </div>

      <DroneMap
        drones={p.drones}
        zones={p.zones}
        selectedId={null}
        onSelect={() => {}}
        planMode={p.planMode}
        planPoints={p.planPoints}
        onPlanAdd={p.onPlanAdd}
        onPlanClear={p.onPlanClear}
        onToggleZone={p.onToggleZone}
      />

      <div className="panel p-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={p.onPlanToggle}
            className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
              p.planMode
                ? 'border-violet-signal/60 bg-violet-signal/15 text-violet-soft shadow-glow-violet'
                : 'border-navy-600 text-slate-300 hover:border-violet-signal/50 hover:text-violet-soft'
            }`}
          >
            <Waypoints className="h-4 w-4" />
            {p.planMode ? `Planning active (${p.planPoints.length} waypoints)` : 'Plan mission route'}
          </button>
          {p.planMode && (
            <button
              onClick={p.onPlanClear}
              className="flex items-center gap-2 rounded-lg border border-navy-600 px-3 py-2 text-sm text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" /> Clear route
            </button>
          )}
          <span className="text-xs text-slate-500">
            {p.planMode
              ? 'Click on the map to drop waypoints, then watch the planned route render.'
              : 'Enable planning to sketch a simulated route for any drone.'}
          </span>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {p.zones.map((z) => {
          const nearest = p.drones.reduce(
            (best, d) => Math.min(best, distanceM({ lat: d.lat, lon: d.lon }, z)),
            Infinity
          );
          const inside = p.drones.filter((d) => distanceM({ lat: d.lat, lon: d.lon }, z) < z.radiusM);
          return (
            <div key={z.id} className="panel p-4">
              <div className="flex items-center gap-2">
                <Shield className={`h-4 w-4 ${z.type === 'keep-out' ? 'text-rose-400' : 'text-electric'}`} />
                <span className="font-display text-sm font-semibold text-slate-200">{z.name}</span>
                <span
                  className={`ml-auto rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    z.enabled ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-navy-600 text-slate-500'
                  }`}
                >
                  {z.enabled ? 'Enforced' : 'Disabled'}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px]">
                <div>
                  <div className="text-slate-500">Type</div>
                  <div className={z.type === 'keep-out' ? 'text-rose-300' : 'text-cyan-300'}>{z.type.toUpperCase()}</div>
                </div>
                <div>
                  <div className="text-slate-500">Radius</div>
                  <div className="text-slate-200">{(z.radiusM / 1000).toFixed(1)} km</div>
                </div>
                <div>
                  <div className="text-slate-500">Nearest drone</div>
                  <div className="text-slate-200">{(nearest / 1000).toFixed(2)} km</div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {inside.length > 0 ? `${inside.map((d) => d.id).join(', ')} inside zone` : 'No simulated aircraft inside'}
                </span>
                <button
                  onClick={() => p.onToggleZone(z.id)}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    z.enabled
                      ? 'border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20'
                      : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20'
                  }`}
                >
                  {z.enabled ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                  {z.enabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
