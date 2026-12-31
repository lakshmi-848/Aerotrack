import type { CoverageGap, NetworkRecord } from './network';
import { findCoverageGaps, isValidRecord, signalQuality, trafficStats } from './network';

export interface DatasetBundle {
  coverage: NetworkRecord[];
  coverageInvalidRows: number;
  traffic: Array<{ droneId: string; txKB: number; rxKB: number; timestamp: string }>;
  trafficInvalidRows: number;
  usage: Array<{ hour: string; txKB: number; rxKB: number; activeDrones: number }>;
  gaps: CoverageGap[];
}

// Number-comment lines and blank lines are skipped; malformed rows are counted
// and excluded rather than crashing the page.
function parseCsv(text: string): string[][] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'))
    .map((l) => l.split(','));
}

function num(v: string | undefined): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

function bool(v: string | undefined): boolean {
  return v === 'true' || v === '1';
}

export async function loadDatasets(base = '/data'): Promise<DatasetBundle> {
  const [coverageCsv, trafficCsv, usageCsv] = await Promise.all([
    fetch(`${base}/network_coverage.csv`).then((r) => r.text()),
    fetch(`${base}/network_traffic.csv`).then((r) => r.text()),
    fetch(`${base}/hourly_usage.csv`).then((r) => r.text()),
  ]);

  const covRows = parseCsv(coverageCsv);
  const covHeader = covRows[0] ?? [];
  const iDrone = covHeader.indexOf('drone_id');
  const iLat = covHeader.indexOf('lat');
  const iLon = covHeader.indexOf('lon');
  const iRssi = covHeader.indexOf('rssi_dbm');
  const iAvail = covHeader.indexOf('network_available');
  const iProvider = covHeader.indexOf('network_provider');
  const iType = covHeader.indexOf('network_type');
  const iTs = covHeader.indexOf('timestamp');

  const coverage: NetworkRecord[] = [];
  let coverageInvalidRows = 0;
  for (const row of covRows.slice(1)) {
    const r: NetworkRecord = {
      droneId: row[iDrone] ?? '',
      lat: num(row[iLat]),
      lon: num(row[iLon]),
      rssi: num(row[iRssi]),
      networkAvailable: bool(row[iAvail]),
      timestamp: row[iTs] ?? '',
      networkProvider: iProvider >= 0 ? row[iProvider] || undefined : undefined,
      networkType: iType >= 0 ? row[iType] || undefined : undefined,
    };
    if (isValidRecord(r)) coverage.push(r);
    else coverageInvalidRows += 1;
  }

  const trafRows = parseCsv(trafficCsv);
  const trafHeader = trafRows[0] ?? [];
  const tDrone = trafHeader.indexOf('drone_id');
  const tTx = trafHeader.indexOf('tx_kb');
  const tRx = trafHeader.indexOf('rx_kb');
  const tTs = trafHeader.indexOf('timestamp');

  const traffic: DatasetBundle['traffic'] = [];
  let trafficInvalidRows = 0;
  for (const row of trafRows.slice(1)) {
    const tx = num(row[tTx]);
    const rx = num(row[tRx]);
    const ts = row[tTs] ?? '';
    if (row[tDrone] && Number.isFinite(tx) && Number.isFinite(rx) && !Number.isNaN(Date.parse(ts))) {
      traffic.push({ droneId: row[tDrone], txKB: tx, rxKB: rx, timestamp: ts });
    } else {
      trafficInvalidRows += 1;
    }
  }

  const usageRows = parseCsv(usageCsv).slice(1);
  const usage = usageRows
    .map((row) => ({ hour: row[0] ?? '', txKB: num(row[1]), rxKB: num(row[2]), activeDrones: num(row[3]) }))
    .filter((u) => !Number.isNaN(Date.parse(u.hour.replace(' ', 'T'))) && Number.isFinite(u.txKB));

  return {
    coverage,
    coverageInvalidRows,
    traffic,
    trafficInvalidRows,
    usage,
    gaps: findCoverageGaps(coverage),
  };
}

export { signalQuality, trafficStats };
