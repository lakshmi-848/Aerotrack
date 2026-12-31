import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  History,
  MapPin,
  Play,
  Radio,
  Route,
  Square,
  Timer,
  X,
} from 'lucide-react';
import type { Mission, MissionStatus } from '@/sim/types';
import { formatDuration } from '@/sim/engine';

const STATUS_STYLE: Record<MissionStatus, { chip: string; label: string; icon: typeof Play }> = {
  active: { chip: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300', label: 'Active', icon: Play },
  completed: { chip: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300', label: 'Completed', icon: CheckCircle2 },
  scheduled: { chip: 'border-electric/40 bg-electric/10 text-cyan-300', label: 'Scheduled', icon: Clock },
  aborted: { chip: 'border-rose-400/40 bg-rose-400/10 text-rose-300', label: 'Aborted', icon: Square },
};

const fmtTime = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const fmtDate = (t: number) =>
  new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

// No progress field exists in the mission data, so active missions get a
// stable demo percentage derived from the mission ID (no flicker between renders).
function patrolProgress(m: Mission): { kind: 'pct'; value: number } | { kind: 'aborted' } {
  if (m.status === 'completed') return { kind: 'pct', value: 100 };
  if (m.status === 'scheduled') return { kind: 'pct', value: 0 };
  if (m.status === 'aborted') return { kind: 'aborted' };
  let h = 0;
  for (let i = 0; i < m.id.length; i++) h = (h * 31 + m.id.charCodeAt(i)) % 997;
  return { kind: 'pct', value: 15 + (h % 71) };
}

export function MissionsView({ missions }: { missions: Mission[] }) {
  const [filter, setFilter] = useState<'all' | MissionStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  const filtered = filter === 'all' ? missions : missions.filter((m) => m.status === filter);
  const selected = missions.find((m) => m.id === selectedId) ?? null;

  // Drives the live elapsed timer for active missions.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const exportCsv = () => {
    const header = 'id,name,drone,status,start,duration_s,distance_km,area_ha,waypoints\n';
    const rows = missions
      .map((m) => [m.id, `"${m.name}"`, m.droneId, m.status, new Date(m.startTime).toISOString(), m.durationS, m.distanceKm, m.areaHa, m.waypointCount].join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([header + rows], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aerotrack-missions-simulated.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <History className="h-4 w-4 text-slate-500" />
        {(['all', 'active', 'completed', 'scheduled', 'aborted'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
              filter === f ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300' : 'border-navy-600 text-slate-400 hover:text-slate-200'
            }`}
          >
            {f}
          </button>
        ))}
        <button
          onClick={exportCsv}
          className="ml-auto flex items-center gap-1.5 rounded-lg border border-navy-600 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-300"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-navy-600/50 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Mission</th>
                <th className="px-4 py-3">Drone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Patrol Progress</th>
                <th className="px-4 py-3">Takeoff</th>
                <th className="px-4 py-3">Flight Duration</th>
                <th className="px-4 py-3 text-right">Distance</th>
                <th className="px-4 py-3 text-right">Area</th>
                <th className="px-4 py-3 text-right">WPs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700/50">
              {filtered.map((m) => {
                const isSel = selected?.id === m.id;
                return (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedId(isSel ? null : m.id)}
                    className={`cursor-pointer transition ${isSel ? 'bg-electric/10 shadow-[inset_2px_0_0_0_#2f7bff]' : 'hover:bg-navy-800/40'}`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-100">{m.name}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{m.id}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-cyan-300">{m.droneId}</td>
                    <td className="px-4 py-3.5">
                      <StatusChip status={m.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <ProgressCell mission={m} progress={patrolProgress(m)} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-400">
                      {m.status === 'scheduled' ? '—' : fmtDate(m.startTime)}
                    </td>
                    <td className="px-4 py-3.5">
                      <DurationCell mission={m} now={now} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-300">{m.distanceKm ? `${m.distanceKm.toFixed(1)} km` : '—'}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-300">{m.areaHa ? `${m.areaHa.toFixed(1)} ha` : '—'}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-400">{m.waypointCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="xl:sticky xl:top-20 xl:self-start">
          {selected ? (
            <MissionDetails mission={selected} onClose={() => setSelectedId(null)} />
          ) : (
            <div className="panel hidden items-center justify-center gap-2 p-10 text-sm text-slate-500 xl:flex">
              <History className="h-4 w-4" /> Select a mission to inspect details.
            </div>
          )}
        </div>
      </div>

      <p className="text-center font-mono text-[10px] uppercase tracking-widest text-slate-600">
        Mission records are demonstration data — history is not yet fed by the API · patrol progress and flight times are simulated
      </p>
    </div>
  );
}

function StatusChip({ status }: { status: MissionStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${s.chip}`}>
      <s.icon className="h-3 w-3" />
      {s.label}
    </span>
  );
}

function DurationCell({ mission, now }: { mission: Mission; now: number }) {
  const landingTime = fmtTime(mission.startTime + mission.durationS * 1000);

  if (mission.status === 'scheduled') {
    return <span className="font-mono text-xs text-slate-500">Waiting to start</span>;
  }

  if (mission.status === 'active') {
    const elapsedS = Math.max(0, Math.floor((now - mission.startTime) / 1000));
    return (
      <div>
        <div className="flex items-center gap-2 font-mono text-xs text-cyan-300">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-cyan-400" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" />
          </span>
          {formatDuration(elapsedS)}
          <span className="font-mono text-[9px] uppercase tracking-wider text-slate-600">sim</span>
        </div>
        <div className="mt-0.5 font-mono text-[10px] text-amber-300/80">Landing time: Waiting for landing</div>
      </div>
    );
  }

  if (mission.status === 'aborted') {
    return (
      <div>
        <div className="font-mono text-xs text-rose-300">{formatDuration(mission.durationS)}</div>
        <div className="mt-0.5 font-mono text-[10px] text-slate-500">Aborted at {landingTime} (sim)</div>
      </div>
    );
  }

  return (
    <div>
      <div className="font-mono text-xs text-slate-200">{formatDuration(mission.durationS)}</div>
      <div className="mt-0.5 font-mono text-[10px] text-emerald-300/80">Landed {landingTime} (sim)</div>
    </div>
  );
}

function ProgressCell({ mission, progress }: { mission: Mission; progress: ReturnType<typeof patrolProgress> }) {
  if (progress.kind === 'aborted') {
    return <span className="rounded border border-rose-400/40 bg-rose-400/10 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-rose-300">Aborted</span>;
  }
  const active = mission.status === 'active';
  return (
    <div className="flex min-w-[130px] items-center gap-2">
      <div className="h-2 w-full max-w-[110px] overflow-hidden rounded-full bg-navy-700 ring-1 ring-inset ring-white/5">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            progress.value >= 100 ? 'bg-emerald-400' : active ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]' : 'bg-electric'
          }`}
          style={{ width: `${progress.value}%` }}
        />
      </div>
      <span className={`w-10 text-right font-mono text-xs font-semibold ${progress.value >= 100 ? 'text-emerald-300' : 'text-slate-200'}`}>
        {progress.value}%
      </span>
    </div>
  );
}

function MissionDetails({ mission, onClose }: { mission: Mission; onClose: () => void }) {
  const progress = patrolProgress(mission);
  const hasLanding = mission.status === 'completed' || mission.status === 'aborted';

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center gap-2 border-b border-navy-600/50 bg-navy-900/60 px-4 py-3">
        <History className="h-4 w-4 text-cyan-400" />
        <h3 className="section-title">Mission Details</h3>
        <button onClick={onClose} className="ml-auto text-slate-500 transition hover:text-slate-200">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4">
        <div>
          <div className="font-display text-base font-semibold text-slate-100">{mission.name}</div>
          <div className="mt-0.5 font-mono text-xs text-slate-500">{mission.id}</div>
        </div>

        <div className="flex items-center gap-2">
          <StatusChip status={mission.status} />
          <span className="sim-badge">Simulated record</span>
        </div>

        <div>
          <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <span>Patrol progress</span>
            <span className="text-slate-300">{progress.kind === 'aborted' ? 'Aborted' : `${progress.value}%`}</span>
          </div>
          {progress.kind === 'aborted' ? (
            <div className="rounded border border-rose-400/30 bg-rose-400/10 px-2 py-1 text-center font-mono text-[11px] uppercase tracking-wider text-rose-300">
              Aborted — mission ended early
            </div>
          ) : (
            <div className="h-2 overflow-hidden rounded-full bg-navy-700 ring-1 ring-inset ring-white/5">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  progress.value >= 100 ? 'bg-emerald-400' : mission.status === 'active' ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]' : 'bg-electric'
                }`}
                style={{ width: `${progress.value}%` }}
              />
            </div>
          )}
        </div>

        <div className="space-y-2.5 border-t border-navy-600/50 pt-3">
          <DetailRow icon={Radio} label="Drone" value={mission.droneId} mono accent="text-cyan-300" />
          <DetailRow
            icon={Play}
            label="Takeoff"
            value={mission.status === 'scheduled' ? 'Data unavailable — waiting to start' : fmtDate(mission.startTime)}
          />
          <DetailRow
            icon={MapPin}
            label="Landing time"
            value={
              mission.status === 'active'
                ? 'Waiting for landing'
                : hasLanding
                  ? `${fmtTime(mission.startTime + mission.durationS * 1000)} (sim)`
                  : 'Data unavailable'
            }
          />
          <DetailRow
            icon={Timer}
            label="Final flight duration"
            value={
              mission.status === 'active'
                ? 'in flight — see live timer'
                : mission.durationS > 0
                  ? `${formatDuration(mission.durationS)} (sim)`
                  : 'Data unavailable'
            }
          />
          <DetailRow icon={Route} label="Distance travelled" value={mission.distanceKm ? `${mission.distanceKm.toFixed(1)} km (sim)` : 'Data unavailable'} />
          <DetailRow icon={MapPin} label="Area covered" value={mission.areaHa ? `${mission.areaHa.toFixed(1)} ha (sim)` : 'Data unavailable'} />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value, mono = false, accent = 'text-slate-200' }: {
  icon: typeof Play;
  label: string;
  value: string;
  mono?: boolean;
  accent?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500">
        <Icon className="h-3.5 w-3.5 text-slate-600" /> {label}
      </span>
      <span className={`text-right text-xs font-medium ${mono ? 'font-mono' : ''} ${accent}`}>{value}</span>
    </div>
  );
}
