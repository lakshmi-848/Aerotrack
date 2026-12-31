// Pure network analytics for the Network Analytics page. All functions are
// deterministic and side-effect free so they can be unit-tested with known
// inputs (see src/analytics/*.test.ts). Data may come from the live API, the
// simulation, or the bundled sample datasets — the math is identical.

export interface NetworkRecord {
  droneId: string;
  lat: number;
  lon: number;
  rssi: number; // dBm, negative (e.g. -55 strong, -85 weak)
  networkAvailable: boolean;
  timestamp: string; // ISO 8601
  txBytes?: number | null;
  rxBytes?: number | null;
  networkProvider?: string;
  networkType?: string; // '5G' | 'LTE' | '4G' | ...
}

export interface TrafficStat {
  meanTx: number;
  meanRx: number;
  peakTx: number;
  peakRx: number;
  totalTx: number;
  totalRx: number;
  samples: number;
}

export interface SignalQuality {
  strong: number;
  weak: number;
  unavailable: number;
  total: number;
}

export interface CoverageGap {
  droneId: string;
  lat: number;
  lon: number;
  rssi: number;
  timestamp: string;
  reason: 'weak-signal' | 'unavailable';
}

const WEAK_RSSI_DBM = -80;
const UNAVAILABLE_RSSI_DBM = -95;

export function isValidRecord(r: NetworkRecord): boolean {
  return (
    Number.isFinite(r.lat) &&
    Number.isFinite(r.lon) &&
    r.lat >= -90 &&
    r.lat <= 90 &&
    r.lon >= -180 &&
    r.lon <= 180 &&
    Number.isFinite(r.rssi) &&
    r.networkAvailable !== undefined &&
    !Number.isNaN(Date.parse(r.timestamp))
  );
}

export function trafficStats(samples: Array<{ tx: number; rx: number }>): TrafficStat {
  if (samples.length === 0) {
    return { meanTx: 0, meanRx: 0, peakTx: 0, peakRx: 0, totalTx: 0, totalRx: 0, samples: 0 };
  }
  const totalTx = samples.reduce((s, x) => s + x.tx, 0);
  const totalRx = samples.reduce((s, x) => s + x.rx, 0);
  return {
    meanTx: totalTx / samples.length,
    meanRx: totalRx / samples.length,
    peakTx: Math.max(...samples.map((s) => s.tx)),
    peakRx: Math.max(...samples.map((s) => s.rx)),
    totalTx,
    totalRx,
    samples: samples.length,
  };
}

export function signalQuality(records: NetworkRecord[]): SignalQuality {
  let strong = 0;
  let weak = 0;
  let unavailable = 0;
  for (const r of records) {
    if (!r.networkAvailable || r.rssi <= UNAVAILABLE_RSSI_DBM) unavailable += 1;
    else if (r.rssi < WEAK_RSSI_DBM) weak += 1;
    else strong += 1;
  }
  return { strong, weak, unavailable, total: records.length };
}

// Rule-based (explainable) coverage-gap identification: a record is a gap when
// the network is unavailable, or the signal is at/below the weak-signal
// threshold. Thresholds are constants so results can be verified by hand.
export function findCoverageGaps(records: NetworkRecord[]): CoverageGap[] {
  return records
    .filter((r) => !r.networkAvailable || r.rssi <= WEAK_RSSI_DBM)
    .map((r) => ({
      droneId: r.droneId,
      lat: r.lat,
      lon: r.lon,
      rssi: r.rssi,
      timestamp: r.timestamp,
      reason: !r.networkAvailable || r.rssi <= UNAVAILABLE_RSSI_DBM ? ('unavailable' as const) : ('weak-signal' as const),
    }));
}

// Explainable RSSI-based availability heuristic: exponential relationship
// between received signal strength and link availability — no trained model,
// the formula is shown on the page for judges to inspect.
export function availabilityProbability(rssi: number): number {
  if (!Number.isFinite(rssi)) return 0;
  return 1 / (1 + Math.exp(-(rssi + 88) / 4));
}

export function categorizeHourlyUsage(records: NetworkRecord[]): Array<{ hour: string; txKB: number; rxKB: number }> {
  const buckets = new Map<string, { tx: number; rx: number }>();
  for (const r of records) {
    if (!isValidRecord(r)) continue;
    const hour = r.timestamp.slice(0, 13) + ':00';
    const b = buckets.get(hour) ?? { tx: 0, rx: 0 };
    b.tx += (r.txBytes ?? 0) / 1024;
    b.rx += (r.rxBytes ?? 0) / 1024;
    buckets.set(hour, b);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, v]) => ({ hour, txKB: Math.round(v.tx), rxKB: Math.round(v.rx) }));
}

// Anomaly detection (rule-based, explainable): a record is an anomaly when its
// RSSI deviates from the running per-drone median by more than the threshold.
// This is a statistical outlier rule, not a trained model.
export function detectAnomalies(
  records: NetworkRecord[],
  sigmaThreshold = 12
): Array<{ record: NetworkRecord; deviation: number; kind: 'rssi-drop' | 'rssi-spike' }> {
  const byDrone = new Map<string, number[]>();
  for (const r of records) {
    if (!isValidRecord(r)) continue;
    const list = byDrone.get(r.droneId) ?? [];
    list.push(r.rssi);
    byDrone.set(r.droneId, list);
  }
  const out: Array<{ record: NetworkRecord; deviation: number; kind: 'rssi-drop' | 'rssi-spike' }> = [];
  for (const r of records) {
    if (!isValidRecord(r)) continue;
    const list = byDrone.get(r.droneId)!;
    const sorted = [...list].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const deviation = r.rssi - median;
    if (Math.abs(deviation) >= sigmaThreshold) {
      out.push({ record: r, deviation, kind: deviation < 0 ? 'rssi-drop' : 'rssi-spike' });
    }
  }
  return out;
}

// Clustering (deterministic, distance-threshold based): groups coverage-gap
// locations into at most maxClusters spatial clusters so repeated weak-signal
// areas can be named and counted. Gaps within ~5 km of a cluster's seed join
// it; otherwise a new cluster starts (until the cap). Purely geometric demo —
// not a trained model.
export interface GapCluster {
  lat: number;
  lon: number;
  count: number;
  droneIds: string[];
}

const CLUSTER_MERGE_KM = 5;

export function clusterGaps(gaps: CoverageGap[], maxClusters = 3): GapCluster[] {
  const clusters: GapCluster[] = [];
  for (const g of gaps) {
    let best: GapCluster | null = null;
    let bestDist = Infinity;
    for (const c of clusters) {
      const d = Math.hypot((c.lat - g.lat) * 111, (c.lon - g.lon) * 85);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (best && bestDist < CLUSTER_MERGE_KM) {
      best.count += 1;
      if (!best.droneIds.includes(g.droneId)) best.droneIds.push(g.droneId);
    } else if (clusters.length < maxClusters) {
      clusters.push({ lat: g.lat, lon: g.lon, count: 1, droneIds: [g.droneId] });
    } else if (best) {
      best.count += 1;
      if (!best.droneIds.includes(g.droneId)) best.droneIds.push(g.droneId);
    }
  }
  return clusters;
}

export const COVERAGE_THRESHOLDS = { WEAK_RSSI_DBM, UNAVAILABLE_RSSI_DBM };
