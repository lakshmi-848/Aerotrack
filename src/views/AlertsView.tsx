import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  BellOff,
  BellRing,
  Check,
  CheckCheck,
  ChevronRight,
  Compass,
  Cpu,
  Info,
  MapPin,
  Navigation,
  ShieldAlert,
  Wifi,
  X,
} from 'lucide-react';
import { useDataSource } from '@/data/DataSourceContext';
import { alertCategory, ALERT_CATEGORIES, displaySeverity, geofenceInfo, type AlertCategory, type DisplaySeverity } from '@/data/alerts';
import { formatCoords } from '@/sim/geo';
import type { Alert, AlertSeverity, Drone, GeofenceZone } from '@/sim/types';

const SEV: Record<DisplaySeverity, { label: string; badge: string; text: string; edge: string; card: string; icon: typeof Info }> = {
  critical: { label: 'CRITICAL', badge: 'border-rose-400/50 bg-rose-400/15 text-rose-300', text: 'text-rose-300', edge: 'before:bg-rose-400', card: 'border-rose-400/25 bg-rose-400/[0.04]', icon: ShieldAlert },
  high: { label: 'HIGH', badge: 'border-orange-400/50 bg-orange-400/15 text-orange-300', text: 'text-orange-300', edge: 'before:bg-orange-400', card: 'border-orange-400/25 bg-orange-400/[0.04]', icon: AlertTriangle },
  medium: { label: 'MEDIUM', badge: 'border-yellow-400/50 bg-yellow-400/15 text-yellow-300', text: 'text-yellow-300', edge: 'before:bg-yellow-400', card: 'border-yellow-400/25 bg-yellow-400/[0.04]', icon: AlertTriangle },
  low: { label: 'LOW', badge: 'border-blue-400/50 bg-blue-400/15 text-blue-300', text: 'text-blue-300', edge: 'before:bg-blue-400', card: 'border-blue-400/25 bg-blue-400/[0.04]', icon: Info },
  info: { label: 'INFO', badge: 'border-slate-400/40 bg-slate-400/10 text-slate-300', text: 'text-slate-300', edge: 'before:bg-slate-400', card: 'border-navy-600 bg-navy-850/60', icon: Info },
};

const CAT_ICON: Record<AlertCategory, typeof Info> = {
  geofence: ShieldAlert,
  gps: Compass,
  battery: BatteryCharging,
  network: Wifi,
  flight: Navigation,
  system: Cpu,
};

interface AlertGroup {
  key: string;
  droneId: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  alerts: Alert[];
  acked: boolean;
  latest: number;
}

function splitMessage(message: string): { title: string; description: string } {
  const sep = message.indexOf(' — ');
  if (sep !== -1) return { title: message.slice(0, sep), description: message.slice(sep + 3) };
  const colon = message.indexOf(': ');
  if (colon !== -1) return { title: message.slice(0, colon), description: message.slice(colon + 2) };
  return { title: message, description: message };
}

function groupAlerts(alerts: Alert[]): AlertGroup[] {
  const map = new Map<string, AlertGroup>();
  for (const a of [...alerts].sort((x, y) => y.time - x.time)) {
    const key = `${a.droneId}|${a.severity}|${a.message.replace(/\d+/g, '#')}`;
    const existing = map.get(key);
    const { title, description } = splitMessage(a.message);
    if (existing) {
      existing.alerts.push(a);
      existing.acked = existing.acked && a.acked;
    } else {
      map.set(key, { key, droneId: a.droneId, severity: a.severity, title, description, alerts: [a], acked: a.acked, latest: a.time });
    }
  }
  return [...map.values()].sort((a, b) => b.latest - a.latest);
}

type FilterId = 'all' | 'unacked' | AlertSeverity | AlertCategory;

export function AlertsView({
  alerts,
  drones,
  zones,
  onAck,
  onAckAll,
  onViewOnMap,
}: {
  alerts: Alert[];
  drones: Drone[];
  zones: GeofenceZone[];
  onAck: (id: number) => void;
  onAckAll: () => void;
  onViewOnMap: (droneId: string) => void;
}) {
  const [filter, setFilter] = useState<FilterId>('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const { status } = useDataSource();

  const counts = useMemo(
    () => ({
      critical: alerts.filter((a) => a.severity === 'critical').length,
      unacked: alerts.filter((a) => !a.acked).length,
      total: alerts.length,
      byCategory: Object.fromEntries(ALERT_CATEGORIES.map((c) => [c.id, alerts.filter((a) => alertCategory(a) === c.id).length])) as Record<AlertCategory, number>,
    }),
    [alerts]
  );

  const groups = useMemo(() => groupAlerts(alerts), [alerts]);
  const filtered = groups.filter((g) => {
    if (filter === 'all') return true;
    if (filter === 'unacked') return !g.acked;
    if (filter === 'critical' || filter === 'warning' || filter === 'info') return g.severity === filter;
    return g.alerts.some((a) => alertCategory(a) === filter);
  });

  const selected = groups.find((g) => g.key === selectedKey) ?? filtered[0] ?? null;
  const selectedDrone = selected ? drones.find((d) => d.id.toUpperCase() === selected.droneId.toUpperCase()) : undefined;
  const selectedCategory: AlertCategory | null = selected ? alertCategory(selected.alerts[0]) : null;
  const selectedSev: DisplaySeverity | null = selected ? displaySeverity(selected.alerts[0]) : null;
  const selectedGeo = selected && selectedDrone && zones ? geofenceInfo(selected.alerts[0], drones, zones) : null;

  const FILTERS: Array<{ id: FilterId; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.total },
    { id: 'unacked', label: 'Unacknowledged', count: counts.unacked },
    { id: 'critical', label: 'Critical', count: counts.critical },
    ...ALERT_CATEGORIES.map((c) => ({ id: c.id as FilterId, label: c.label, count: counts.byCategory[c.id] })),
  ];

  const ackGroup = (g: AlertGroup) => g.alerts.filter((a) => !a.acked).forEach((a) => onAck(a.id));

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={ShieldAlert} label="Critical" value={counts.critical} accent="text-rose-300" ring="border-rose-400/30" chip="bg-rose-400/10" />
        <StatCard icon={BellOff} label="Unacknowledged" value={counts.unacked} accent="text-amber-300" ring="border-amber-400/30" chip="bg-amber-400/10" />
        <StatCard icon={BellRing} label="Total Alerts" value={counts.total} accent="text-cyan-300" ring="border-cyan-400/30" chip="bg-cyan-400/10" />
        <StatCard icon={CheckCheck} label="Acknowledged" value={counts.total - counts.unacked} accent="text-emerald-300" ring="border-emerald-400/30" chip="bg-emerald-400/10" />
      </div>

      {/* Filters */}
      <div className="panel flex flex-wrap items-center gap-2 px-3 py-2.5">
        <BellOff className="h-4 w-4 shrink-0 text-slate-500" />
        {FILTERS.map((f) => {
          const Icon = typeof f.id === 'string' && CAT_ICON[f.id as AlertCategory] ? CAT_ICON[f.id as AlertCategory] : null;
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                filter === f.id ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300 shadow-glow-soft' : 'border-navy-600 text-slate-400 hover:border-slate-500 hover:text-slate-200'
              }`}
            >
              {Icon && <Icon className="h-3 w-3" />}
              {f.label}
              <span className="ml-0.5 font-mono text-[10px] opacity-70">{f.count}</span>
            </button>
          );
        })}
        <span className={`ml-auto ${status === 'live' ? 'live-badge' : 'sim-badge'}`}>
          {status === 'live' ? 'API events' : 'Simulated events'}
        </span>
        <button
          onClick={onAckAll}
          disabled={counts.unacked === 0}
          className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" /> Acknowledge all ({counts.unacked})
        </button>
      </div>

      {/* List + details */}
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-2.5">
          {filtered.length === 0 && (
            <div className="panel flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
              <BellRing className="h-4 w-4" /> No alerts in this view.
            </div>
          )}
          {filtered.map((g) => {
            const sev = SEV[displaySeverity(g.alerts[0])];
            const cat = alertCategory(g.alerts[0]);
            const CatIcon = CAT_ICON[cat];
            const isSel = selected?.key === g.key;
            const geo = geofenceInfo(g.alerts[0], drones, zones);
            return (
              <div
                key={g.key}
                onClick={() => setSelectedKey(g.key)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedKey(g.key)}
                className={`panel relative flex cursor-pointer flex-col gap-2 overflow-hidden p-4 transition duration-200 before:absolute before:inset-y-0 before:left-0 before:w-1 ${sev.edge} ${
                  isSel ? 'border-cyan-400/50 shadow-glow-cyan' : ''
                } ${g.acked ? 'border-emerald-400/20 bg-emerald-400/[0.03] opacity-70' : `${sev.card}`} hover:border-cyan-400/40`}
              >
                <div className="flex items-start gap-3">
                  <span className={`icon-chip mt-0.5 shrink-0 ${g.acked ? 'border-emerald-400/30 bg-emerald-400/10' : ''}`}>
                    {g.acked ? <Check className="h-4 w-4 text-emerald-300" /> : <CatIcon className={`h-4 w-4 ${sev.text}`} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold tracking-wide text-slate-100">{g.droneId}</span>
                      <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${g.acked ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : sev.badge}`}>
                        {g.acked ? 'ACKNOWLEDGED' : sev.label}
                      </span>
                      <span className="flex items-center gap-1 rounded border border-navy-600 bg-navy-900/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                        <CatIcon className="h-3 w-3 text-slate-500" />
                        {ALERT_CATEGORIES.find((c) => c.id === cat)?.label}
                      </span>
                      {g.alerts.length > 1 && (
                        <span className="rounded border border-violet-signal/40 bg-violet-signal/10 px-1.5 py-0.5 font-mono text-[10px] text-violet-soft">
                          ×{g.alerts.length} grouped
                        </span>
                      )}
                      {!g.acked && Date.now() - g.latest < 20_000 && (
                        <span className="flex items-center gap-1 rounded border border-amber-400/50 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-300" /> NEW
                        </span>
                      )}
                      <span className="ml-auto font-mono text-[10px] text-slate-500">{new Date(g.latest).toLocaleTimeString()}</span>
                    </div>
                    <div className="mt-1 truncate text-sm font-medium text-slate-200">{g.title}</div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">{g.description}</div>
                    {geo && geo.zone && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/[0.05] px-2.5 py-1.5 font-mono text-[10px]">
                        <MapPin className="h-3 w-3 shrink-0 text-rose-300" />
                        <span className="text-rose-200">{geo.zone.name}</span>
                        <span className="text-slate-500">{geo.drone ? formatCoords(geo.drone.lat, geo.drone.lon) : 'position unknown'}</span>
                        {geo.distanceM !== null && <span className="text-slate-500">· {(geo.distanceM / 1000).toFixed(2)} km from zone centre</span>}
                        <span className={`rounded border px-1.5 py-0.5 ${geo.violating ? 'border-rose-400/40 bg-rose-400/15 text-rose-300' : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'}`}>
                          {geo.violating
                            ? geo.kind === 'perimeter-exit'
                              ? 'VIOLATION — OUTSIDE PERIMETER'
                              : 'VIOLATION — INSIDE RESTRICTED ZONE'
                            : geo.inside
                              ? 'INSIDE BOUNDARY — SAFE'
                              : 'OUTSIDE BOUNDARY — SAFE'}
                        </span>
                        {geo.drone && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onViewOnMap(geo.drone!.id);
                            }}
                            className="ml-auto flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-400/10 px-2 py-0.5 text-cyan-300 transition hover:bg-cyan-400/20"
                          >
                            View on map <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {!g.acked && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        ackGroup(g);
                      }}
                      className="shrink-0 rounded-lg border border-navy-600 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-emerald-400/50 hover:bg-emerald-400/10 hover:text-emerald-300"
                    >
                      Ack
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Details panel */}
        <div className="xl:sticky xl:top-20 xl:self-start">
          {selected ? (
            (() => {
              const sev = SEV[selectedSev!];
              const CatIcon = CAT_ICON[selectedCategory!];
              return (
                <div className={`panel overflow-hidden ${selected.acked ? 'border-emerald-400/25' : 'border-navy-600/50'}`}>
                  <div className="flex items-center gap-2 border-b border-navy-600/50 bg-navy-900/60 px-4 py-3">
                    <CatIcon className={`h-4 w-4 ${selected.acked ? 'text-emerald-300' : sev.text}`} />
                    <h3 className="section-title">Alert Details</h3>
                    <button onClick={() => setSelectedKey(null)} className="ml-auto text-slate-600 transition hover:text-slate-300">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-4 p-4">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Title</div>
                      <div className="mt-1 text-sm font-medium text-slate-100">{selected.title}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Description</div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">{selected.description}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Severity</div>
                        <div className="mt-1">
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${selected.acked ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : sev.badge}`}>
                            {selected.acked ? 'ACKNOWLEDGED' : sev.label}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Category</div>
                        <div className="mt-1 flex items-center gap-1.5 text-slate-200">
                          <CatIcon className="h-3.5 w-3.5 text-slate-400" /> {ALERT_CATEGORIES.find((c) => c.id === selectedCategory)?.label}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Drone</div>
                        <div className="mt-1 text-cyan-300">{selected.droneId}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Status</div>
                        <div className={`mt-1 ${selected.acked ? 'text-emerald-300' : 'text-amber-300'}`}>{selected.acked ? 'Acknowledged' : 'Open'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">First seen</div>
                        <div className="mt-1 text-slate-300">{new Date(Math.min(...selected.alerts.map((a) => a.time))).toLocaleTimeString()}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Last seen</div>
                        <div className="mt-1 text-slate-300">{new Date(selected.latest).toLocaleTimeString()}</div>
                      </div>
                    </div>

                    {selectedGeo && selectedGeo.zone && (
                      <div className="rounded-lg border border-rose-400/25 bg-rose-400/[0.05] p-3">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-rose-300">
                          <ShieldAlert className="h-3 w-3" /> Geofence violation details
                        </div>
                        <div className="mt-2 space-y-1.5 font-mono text-[11px]">
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500">Zone</span>
                            <span className="text-right text-slate-200">{selectedGeo.zone.name}</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500">Zone type</span>
                            <span className={selectedGeo.zone.type === 'keep-out' ? 'text-rose-300' : 'text-cyan-300'}>{selectedGeo.zone.type.toUpperCase()}</span>
                          </div>
                          {selectedGeo.drone && (
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-500">Drone position</span>
                              <span className="text-right text-cyan-300">{formatCoords(selectedGeo.drone.lat, selectedGeo.drone.lon)}</span>
                            </div>
                          )}
                          {selectedGeo.distanceM !== null && (
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-500">Distance to centre</span>
                              <span className="text-slate-200">{(selectedGeo.distanceM / 1000).toFixed(2)} km</span>
                            </div>
                          )}
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500">Boundary status</span>
                            <span className={selectedGeo.violating ? 'text-rose-300' : 'text-emerald-300'}>
                              {selectedGeo.violating
                                ? selectedGeo.kind === 'perimeter-exit'
                                  ? 'VIOLATION — outside permitted boundary'
                                  : 'VIOLATION — inside restricted zone'
                                : selectedGeo.inside
                                  ? 'Inside boundary — safe'
                                  : 'Outside boundary — safe'}
                            </span>
                          </div>
                        </div>
                        {selectedGeo.drone && (
                          <button
                            onClick={() => onViewOnMap(selectedGeo.drone!.id)}
                            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-300 transition hover:bg-cyan-400/20"
                          >
                            <MapPin className="h-3.5 w-3.5" /> View affected location on map
                          </button>
                        )}
                      </div>
                    )}

                    {selectedDrone && !selectedGeo && (
                      <div className="rounded-lg border border-navy-600/50 bg-navy-900/60 p-3">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-500">
                          <MapPin className="h-3 w-3 text-cyan-400" /> Last known GPS position
                        </div>
                        <div className="mt-1.5 font-mono text-xs text-cyan-300">{formatCoords(selectedDrone.lat, selectedDrone.lon)}</div>
                      </div>
                    )}

                    {selected.alerts.length > 1 && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Occurrence history ({selected.alerts.length})</div>
                        <div className="mt-1.5 max-h-40 space-y-1 overflow-y-auto pr-1">
                          {selected.alerts.map((a) => (
                            <div key={a.id} className="flex items-center gap-2 rounded border border-navy-600/40 bg-navy-900/50 px-2 py-1.5 font-mono text-[11px]">
                              <span className="text-slate-500">#{a.id}</span>
                              <span className="text-slate-400">{new Date(a.time).toLocaleTimeString()}</span>
                              <span className={`ml-auto ${a.acked ? 'text-emerald-400' : 'text-amber-400'}`}>{a.acked ? 'ack' : 'open'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2 border-t border-navy-600/50 pt-3">
                      {!selected.acked && (
                        <button
                          onClick={() => ackGroup(selected)}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/20"
                        >
                          <Check className="h-3.5 w-3.5" /> Acknowledge {selected.alerts.length > 1 ? `group (${selected.alerts.length})` : 'alert'}
                        </button>
                      )}
                      <span className={`ml-auto self-center ${status === 'live' ? 'live-badge' : 'sim-badge'}`}>
                        {status === 'live' ? 'API event' : 'Simulated'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="panel flex items-center justify-center p-10 text-sm text-slate-500">Select an alert to see details.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
  ring,
  chip,
}: {
  icon: typeof Info;
  label: string;
  value: number;
  accent: string;
  ring: string;
  chip: string;
}) {
  return (
    <div className={`panel panel-hover flex items-center gap-3 p-4 ${ring}`}>
      <span className={`icon-chip h-10 w-10 ${chip}`}>
        <Icon className={`h-5 w-5 ${accent}`} />
      </span>
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</div>
        <div className="font-display text-2xl font-semibold text-slate-100">{value}</div>
      </div>
    </div>
  );
}
