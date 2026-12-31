import { useRef, useState } from 'react';
import { BatteryBar, STATUS_STYLES } from '@/components/ui';
import { Crosshair, Layers, Trash2, X } from 'lucide-react';
import { formatCoords, HOME, project, RANGE, unproject } from '@/sim/geo';
import { DataBadge } from '@/data/DataSourceContext';
import { formatDuration } from '@/sim/engine';
import type { Drone, GeofenceZone, Waypoint } from '@/sim/types';

interface Props {
  drones: Drone[];
  zones: GeofenceZone[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  planMode: boolean;
  planPoints: Waypoint[];
  onPlanAdd: (p: Waypoint) => void;
  onPlanClear: () => void;
  onToggleZone: (id: string) => void;
}

export function DroneMap(props: Props) {
  const { drones, zones, selectedId, onSelect, planMode, planPoints, onPlanAdd, onPlanClear, onToggleZone } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [showTrails, setShowTrails] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [cursor, setCursor] = useState<Waypoint | null>(null);
  const [popupId, setPopupId] = useState<string | null>(null);

  const W = 1000;
  const H = 640;

  const handleMove = (e: React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setCursor(unproject(((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H, W, H));
  };

  const handleClick = (e: React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const p = unproject(((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H, W, H);
    if (planMode) onPlanAdd(p);
    else {
      setPopupId(null);
      onSelect(null);
    }
  };

  const openPopup = (d: Drone) => {
    setPopupId(d.id);
    onSelect(d.id);
  };

  const popupDrone = drones.find((d) => d.id === popupId) ?? null;

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-navy-600/50 px-4 py-2.5">
        <Crosshair className="h-4 w-4 text-cyan-400" />
        <span className="font-display text-sm font-semibold text-slate-200">Tactical Map</span>
        <DataBadge />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <MapToggle label="Trails" on={showTrails} onClick={() => setShowTrails((v) => !v)} />
          <MapToggle label="Zones" on={showZones} onClick={() => setShowZones((v) => !v)} />
          {planMode && (
            <>
              <span className="rounded border border-violet-signal/50 bg-violet-signal/15 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-violet-soft">
                Planning · {planPoints.length} pts
              </span>
              <button
                onClick={onPlanClear}
                className="flex items-center gap-1 rounded border border-navy-600 px-2 py-1 text-xs text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row">
        <div
          ref={ref}
          onClick={handleClick}
          onMouseMove={handleMove}
          onMouseLeave={() => setCursor(null)}
          className={`relative flex-1 cursor-crosshair bg-navy-950 ${planMode ? '' : ''}`}
          style={{ aspectRatio: `${W} / ${H}` }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full">
            <defs>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#0f1d38" strokeWidth="1" />
              </pattern>
              <radialGradient id="homeGlow">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </radialGradient>
              <filter id="markerGlow" x="-120%" y="-120%" width="340%" height="340%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="routeGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="labelHalo" x="-40%" y="-60%" width="180%" height="220%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#04070f" floodOpacity="0.95" />
              </filter>
            </defs>
            <rect width={W} height={H} fill="url(#grid)" />
            <path d="M0,140 C160,180 240,120 380,190 C520,260 640,180 760,240 C860,290 940,260 1000,300 L1000,340 C900,330 820,370 700,340 C560,310 480,380 340,330 C200,285 100,330 0,300 Z" fill="#0a1a30" opacity="0.85" />
            <path d="M0,140 C160,180 240,120 380,190 C520,260 640,180 760,240 C860,290 940,260 1000,300" fill="none" stroke="#1f3a6b" strokeWidth="1.5" />
            <text x="760" y="215" className="fill-slate-600 font-mono" fontSize="11" letterSpacing="2">PACIFIC OCEAN — SIM</text>
            <text x="120" y="480" className="fill-slate-600 font-mono" fontSize="11" letterSpacing="2">MONTEREY BAY SECTOR (SIM)</text>

            {showZones &&
              zones.map((z) => {
                const { x, y } = project(z.lat, z.lon, W, H);
                const r = (z.radiusM / 111320) * H;
                const color = z.type === 'keep-out' ? '#f43f5e' : '#2f7bff';
                return (
                  <g key={z.id} opacity={z.enabled ? 1 : 0.3}>
                    <circle cx={x} cy={y} r={r} fill={color} fillOpacity="0.06" stroke={color} strokeWidth="1.5" strokeDasharray={z.type === 'keep-out' ? '8 5' : '3 5'} />
                    <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth="0.5" strokeOpacity="0.4" transform={`translate(0,${(r * 0.06)})`} />
                    <text x={x} y={y - r - 8} textAnchor="middle" fill={color} fontSize="11" className="font-mono">
                      {z.enabled ? '' : '[OFF] '}{z.name}
                    </text>
                  </g>
                );
              })}

            {drones.map((d) => {
              const { x, y } = project(d.lat, d.lon, W, H);
              const col =
                d.status === 'active' ? '#34d399' : d.status === 'returning' ? '#22d3ee' : d.status === 'charging' ? '#fbbf24' : '#64748b';
              return (
                <g key={d.id}>
                  {showTrails && d.trail.length > 1 && (
                    <path
                      d={d.trail.map((p, i) => `${i === 0 ? 'M' : 'L'}${project(p.lat, p.lon, W, H).x.toFixed(1)},${project(p.lat, p.lon, W, H).y.toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke={col}
                      strokeWidth="1.6"
                      strokeOpacity="0.5"
                      strokeLinecap="round"
                      style={{ filter: 'drop-shadow(0 0 4px currentColor)' }}
                    />
                  )}
                  {d.status === 'active' && d.waypoints.length > 0 && (
                    <path
                      d={d.waypoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${project(p.lat, p.lon, W, H).x.toFixed(1)},${project(p.lat, p.lon, W, H).y.toFixed(1)}`).join(' ') + ' Z'}
                      fill="none"
                      stroke={col}
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      strokeOpacity="0.5"
                    />
                  )}
                  {selectedId === d.id && (
                    <circle cx={x} cy={y} r="22" fill="none" stroke={col} strokeWidth="1.5" strokeDasharray="4 3">
                      <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur="6s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle cx={x} cy={y} r="18" fill={col} fillOpacity="0.08" />
                  <circle cx={x} cy={y} r="26" fill={col} fillOpacity="0.04" />
                  <circle
                    cx={x}
                    cy={y}
                    r="26"
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPopup(d);
                    }}
                  />
                  <g
                    transform={`translate(${x},${y})`}
                    filter="url(#markerGlow)"
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPopup(d);
                    }}
                  >
                    <circle r="5.5" fill={col} stroke="#04070f" strokeWidth="1">
                      <animate attributeName="r" values="5.5;6.5;5.5" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                    <path d="M0,-9 L2.5,-3 L-2.5,-3 Z" fill={col} transform={`rotate(${d.heading})`} />
                  </g>
                  <g filter="url(#labelHalo)" className="cursor-pointer" onClick={(e) => { e.stopPropagation(); openPopup(d); }}>
                    <text x={x + 14} y={y - 8} fill="#f1f5f9" fontSize="11" className="font-mono font-semibold">
                      {d.id}
                    </text>
                    <text x={x + 14} y={y + 6} fill="#94a3b8" fontSize="10" className="font-mono">
                      {d.alt.toFixed(0)}m · {d.speed.toFixed(1)}m/s
                    </text>
                  </g>
                </g>
              );
            })}

            {planPoints.length > 0 && (
              <g>
                <path
                  d={planPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${project(p.lat, p.lon, W, H).x.toFixed(1)},${project(p.lat, p.lon, W, H).y.toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                {planPoints.map((p, i) => {
                  const { x, y } = project(p.lat, p.lon, W, H);
                  return (
                    <g key={i}>
                      <rect x={x - 5} y={y - 5} width="10" height="10" fill="#8b5cf6" stroke="#04070f" strokeWidth="1.5" transform={`rotate(45 ${x} ${y})`} />
                      <text x={x + 9} y={y + 4} fill="#c4b5fd" fontSize="10" className="font-mono">WP{i + 1}</text>
                    </g>
                  );
                })}
              </g>
            )}

            {(() => {
              const h = project(HOME.lat, HOME.lon, W, H);
              return (
                <g>
                  <circle cx={h.x} cy={h.y} r="34" fill="url(#homeGlow)" />
                  <circle cx={h.x} cy={h.y} r="7" fill="none" stroke="#22d3ee" strokeWidth="2" />
                  <circle cx={h.x} cy={h.y} r="2" fill="#22d3ee" />
                  <text x={h.x} y={h.y + 22} textAnchor="middle" fill="#67e8f9" fontSize="10" className="font-mono">GCS HOME</text>
                </g>
              );
            })()}

            {planMode && cursor && planPoints.length > 0 && (() => {
              const last = project(planPoints[planPoints.length - 1].lat, planPoints[planPoints.length - 1].lon, W, H);
              const cur = project(cursor.lat, cursor.lon, W, H);
              return (
                <line x1={last.x} y1={last.y} x2={cur.x} y2={cur.y} stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 4" strokeOpacity="0.6" />
              );
            })()}
          </svg>

          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 rounded-md border border-navy-600/60 bg-navy-950/85 px-3 py-2 font-mono text-[10px] text-slate-400 backdrop-blur">
            <span>{cursor ? formatCoords(cursor.lat, cursor.lon) : formatCoords(RANGE.minLat, RANGE.minLon)}</span>
            <span className="text-slate-600">GRID 50px · MERCATOR PROJ · {drones.length} ASSETS</span>
          </div>

          {popupDrone && <DronePopup drone={popupDrone} onClose={() => setPopupId(null)} mapW={W} mapH={H} />}
        </div>

        <div className="w-full shrink-0 border-t border-navy-600/50 lg:w-60 lg:border-l lg:border-t-0">
          <div className="flex items-center gap-2 px-4 py-2.5">
            <Layers className="h-4 w-4 text-violet-soft" />
            <span className="font-display text-xs font-semibold uppercase tracking-wider text-slate-300">Geofence Zones</span>
          </div>
          <div className="flex flex-col gap-1.5 px-3 pb-3">
            {zones.map((z) => (
              <button
                key={z.id}
                onClick={() => onToggleZone(z.id)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                  z.enabled
                    ? z.type === 'keep-out'
                      ? 'border-rose-400/30 bg-rose-400/5 hover:bg-rose-400/10'
                      : 'border-electric/30 bg-electric/5 hover:bg-electric/10'
                    : 'border-navy-600 bg-navy-900/60 hover:bg-navy-800'
                }`}
              >
                <div>
                  <div className={`text-xs font-medium ${z.enabled ? 'text-slate-200' : 'text-slate-500'}`}>{z.name}</div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {z.type === 'keep-out' ? 'KEEP-OUT' : 'KEEP-IN'} · {(z.radiusM / 1000).toFixed(1)} km
                  </div>
                </div>
                <span className={`h-2 w-2 rounded-full ${z.enabled ? (z.type === 'keep-out' ? 'bg-rose-400' : 'bg-electric') : 'bg-navy-500'}`} />
              </button>
            ))}
            {planMode && (
              <div className="mt-1 rounded-lg border border-violet-signal/30 bg-violet-signal/5 px-3 py-2 text-[11px] text-violet-soft">
                Click the map to add waypoints to the mission plan.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MapToggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
        on ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-300' : 'border-navy-600 text-slate-500 hover:text-slate-300'
      }`}
    >
      {label} {on ? 'ON' : 'OFF'}
    </button>
  );
}

function DronePopup({ drone, onClose, mapW, mapH }: { drone: Drone; onClose: () => void; mapW: number; mapH: number }) {
  const { x, y } = project(drone.lat, drone.lon, mapW, mapH);
  const col =
    drone.status === 'active' ? '#34d399' : drone.status === 'returning' ? '#22d3ee' : drone.status === 'charging' ? '#fbbf24' : '#64748b';
  const flipX = x > mapW * 0.62;
  const flipY = y < mapH * 0.3;

  return (
    <div
      className="absolute z-10 w-60"
      style={{
        left: `${(x / mapW) * 100}%`,
        top: `${(y / mapH) * 100}%`,
        transform: `translate(${flipX ? 'calc(-100% - 20px)' : '20px'}, ${flipY ? '14px' : 'calc(-100% + 14px)'})`,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="pointer-events-auto rounded-xl border border-navy-500/70 bg-navy-900/95 shadow-glow-cyan backdrop-blur-md">
        <div className="flex items-center gap-2 border-b border-navy-600/60 px-3.5 py-2.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col, boxShadow: `0 0 8px ${col}` }} />
          <span className="font-mono text-sm font-semibold text-slate-100">{drone.id}</span>
          <span className={`ml-auto rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${STATUS_STYLES[drone.status].bg} ${STATUS_STYLES[drone.status].text}`}>
            {STATUS_STYLES[drone.status].label}
          </span>
          <button onClick={onClose} className="text-slate-500 transition hover:text-slate-200">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-2 px-3.5 py-3">
          <div className="font-mono text-[11px] text-cyan-300">{formatCoords(drone.lat, drone.lon)}</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              ['ALT', `${drone.alt.toFixed(0)}m`],
              ['SPD', `${drone.speed.toFixed(1)}m/s`],
              ['HDG', `${drone.heading.toFixed(0)}°`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-md border border-navy-600/50 bg-navy-850/80 px-2 py-1.5">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">{k}</div>
                <div className="font-mono text-xs font-semibold text-slate-100">{v}</div>
              </div>
            ))}
          </div>
          <div>
            <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>BATTERY</span>
              <span className="text-slate-300">{drone.battery.toFixed(0)}%</span>
            </div>
            <BatteryBar pct={drone.battery} />
          </div>
          <div className="flex items-center justify-between pt-0.5 font-mono text-[10px] text-slate-500">
            <span>FLIGHT TIME</span>
            <span className="text-slate-300">{formatDuration(drone.flightSeconds)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-navy-600/50 pt-1.5 font-mono text-[10px] text-slate-500">
            <span>
              AREA COVERED <span className="text-slate-600">(sim est.)</span>
            </span>
            <span className="text-slate-300">{drone.areaCoveredHa.toFixed(2)} ha</span>
          </div>
        </div>
      </div>
      <div
        className={`h-2 w-2 rotate-45 border border-navy-500/70 ${flipX ? 'ml-auto mr-5' : 'ml-5'} ${flipY ? '-mt-1 border-t-0 border-l-0 bg-navy-900' : '-mb-1 border-b-0 border-r-0 bg-navy-900'}`}
        style={{ marginTop: flipY ? '-4px' : undefined, backgroundColor: flipY ? 'transparent' : '#0a1428' }}
      />
    </div>
  );
}
