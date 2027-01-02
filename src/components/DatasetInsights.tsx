import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Database, MapPin } from 'lucide-react';
import { loadDatasets, type DatasetBundle } from '@/analytics/loadDatasets';
import { availabilityProbability, clusterGaps, COVERAGE_THRESHOLDS, detectAnomalies } from '@/analytics/network';
import { TrafficChart } from '@/components/TrafficChart';

// Explainable sample-data panel for the Network Analytics page. Loads the
// bundled SIMULATED datasets and shows rule-based (not AI) analytics results
// with the thresholds printed so judges can verify every number by hand.
export function DatasetInsights() {
  const [bundle, setBundle] = useState<DatasetBundle | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadDatasets()
      .then((b) => {
        if (!cancelled) setBundle(b);
      })
      .catch(() => {
        if (!cancelled) setError('Sample datasets unavailable (offline or missing /public/data).');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="panel flex items-center gap-3 p-4 text-sm text-slate-400">
        <Database className="h-4 w-4 shrink-0 text-slate-500" />
        <span>{error}</span>
      </div>
    );
  }
  if (!bundle) {
    return <div className="panel p-4 font-mono text-xs text-slate-500">Loading SIMULATED sample datasets…</div>;
  }

  const strongPct = bundle.coverage.length ? Math.round((bundle.coverage.filter((r) => r.networkAvailable && r.rssi > COVERAGE_THRESHOLDS.WEAK_RSSI_DBM).length / bundle.coverage.length) * 100) : 0;
  const anomalies = detectAnomalies(bundle.coverage);
  const gapClusters = clusterGaps(bundle.gaps);
  const providerCounts = countBy(bundle.coverage.map((r) => r.networkProvider).filter((p): p is string => !!p));
  const typeCounts = countBy(bundle.coverage.map((r) => r.networkType).filter((t): t is string => !!t));
  // Fleet-wide TX/RX per hour from network_traffic.csv, last 24 hours — the
  // one dataset previously loaded but not visualized.
  const trafficChart = useMemo(() => {
    const byHour = new Map<string, { tx: number; rx: number }>();
    for (const t of bundle.traffic) {
      const hour = t.timestamp.slice(0, 13);
      const b = byHour.get(hour) ?? { tx: 0, rx: 0 };
      b.tx += t.txKB;
      b.rx += t.rxKB;
      byHour.set(hour, b);
    }
    return [...byHour.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-24)
      .map(([hour, v]) => ({ label: `${hour.slice(11)}:00`, tx: v.tx, rx: v.rx }));
  }, [bundle.traffic]);

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Database className="h-4 w-4 text-cyan-400" />
        <h3 className="font-display text-sm font-semibold text-slate-200">Sample Dataset Insights — SIMULATED DATA</h3>
        <span className="sim-badge">Not real telemetry</span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">
          {bundle.coverage.length} coverage · {bundle.traffic.length} traffic · {bundle.usage.length} usage records
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Strong-signal records" value={`${strongPct}%`} note={`RSSI > ${COVERAGE_THRESHOLDS.WEAK_RSSI_DBM} dBm`} />
        <Stat label="Coverage gaps found" value={`${bundle.gaps.length}`} note={`RSSI ≤ ${COVERAGE_THRESHOLDS.WEAK_RSSI_DBM} dBm or unavailable`} accent="text-rose-300" />
        <Stat label="Signal anomalies" value={`${anomalies.length}`} note="RSSI deviating ≥12 dBm from drone median" accent="text-amber-300" />
        <Stat label="Gap clusters" value={`${gapClusters.length}`} note={gapClusters.map((c) => `${c.lat.toFixed(2)}, ${c.lon.toFixed(2)} (${c.count})`).join(' · ') || 'none'} accent="text-violet-soft" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-400">
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Providers / types:</span>
        {providerCounts.map(([p, n]) => (
          <span key={p}>{p}: <span className="text-slate-200">{n}</span></span>
        ))}
        {typeCounts.map(([t, n]) => (
          <span key={t} className="rounded border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 text-cyan-300">{t}: {n}</span>
        ))}
        <span className="text-slate-600">source: network_coverage.csv</span>
      </div>

      <div className="mt-3 rounded-xl border border-navy-600/40 bg-navy-900/50 p-3">
        <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
          <AlertTriangle className="h-3 w-3 text-amber-400" /> Rule-based gap analysis (no AI model — thresholds are printed)
        </div>
        <div className="mt-2 space-y-1.5">
          {bundle.gaps.slice(0, 5).map((g) => (
            <div key={`${g.droneId}-${g.timestamp}`} className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <MapPin className="h-3 w-3 shrink-0 text-rose-300" />
              <span className="text-slate-300">{g.droneId}</span>
              <span className="text-slate-500">{g.lat.toFixed(3)}, {g.lon.toFixed(3)}</span>
              <span className="text-slate-500">{g.rssi.toFixed(0)} dBm</span>
              <span className={`rounded border px-1.5 py-0.5 ${g.reason === 'unavailable' ? 'border-rose-400/40 bg-rose-400/10 text-rose-300' : 'border-amber-400/40 bg-amber-400/10 text-amber-300'}`}>
                {g.reason.toUpperCase()}
              </span>
              <span className="ml-auto text-slate-600">availability p ≈ {availabilityProbability(g.rssi).toFixed(2)}</span>
            </div>
          ))}
          {bundle.gaps.length > 5 && (
            <div className="font-mono text-[10px] text-slate-600">+ {bundle.gaps.length - 5} more gaps in dataset (see public/data/coverage_gaps.csv)</div>
          )}
          {bundle.coverageInvalidRows + bundle.trafficInvalidRows > 0 && (
            <div className="font-mono text-[10px] text-slate-600">
              Skipped {bundle.coverageInvalidRows + bundle.trafficInvalidRows} invalid row(s) safely.
            </div>
          )}
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Fleet traffic from dataset (KB/h, last 24 h)</span>
          <span className="font-mono text-[10px] text-slate-600">source: network_traffic.csv</span>
        </div>
        <TrafficChart data={trafficChart} />
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        Analytics here are deterministic threshold rules and a documented logistic curve (see docs/AI_NETWORK_ANALYSIS_PROPOSAL.md).
        No trained model is claimed; AI methods are proposed for future stages only.
      </p>
    </div>
  );
}

function countBy(values: string[]): Array<[string, number]> {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function Stat({ label, value, note, accent = 'text-cyan-300' }: { label: string; value: string; note: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-navy-600/40 bg-navy-900/50 p-3">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-1 font-mono text-lg font-semibold ${accent}`}>{value}</div>
      <div className="text-[10px] text-slate-600">{note}</div>
    </div>
  );
}
