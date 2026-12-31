// Generates the SIMULATED sample datasets in public/data/. Deterministic
// (seeded PRNG) so the records are stable across runs. Output is labeled
// SIMULATED DATA and is separate from live API telemetry.
import { mkdirSync, writeFileSync } from 'fs';

let seed = 42;
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (a, b) => a + rand() * (b - a);

const DRONES = ['AERO-01', 'AERO-02', 'AERO-03', 'AERO-04', 'AERO-05', 'AERO-06'];
// Coordinates inside the existing map range (see src/sim/geo.ts RANGE).
const SPOTS = [
  { lat: 36.82, lon: -122.2 },
  { lat: 36.9, lon: -122.05 },
  { lat: 36.75, lon: -122.38 },
  { lat: 36.95, lon: -122.02 },
  { lat: 36.68, lon: -122.42 },
  { lat: 36.88, lon: -122.28 },
];
const PROVIDERS = ['SkyNet', 'AeroMesh', 'GlobalLink'];
const NETWORK_TYPES = ['5G', 'LTE', '4G'];
const HEADER = 'SIMULATED DATA - AeroTrack demo dataset, not real telemetry. Not mobile subscriber data.';

mkdirSync('public/data', { recursive: true });

// 1. Network coverage: one record per drone every 30 min for 24 h = 144 rows.
// Deliberate weak-signal and unavailable stretches around 03:00-05:00 UTC.
const covLines = [
  `# ${HEADER}`,
  'record_id,drone_id,lat,lon,rssi_dbm,network_available,network_provider,network_type,samples,timestamp',
];
let rid = 1;
for (let half = 0; half < 48; half++) {
  const hour = Math.floor(half / 2);
  const degraded = hour >= 3 && hour < 5;
  for (let d = 0; d < DRONES.length; d++) {
    const s = SPOTS[d];
    const jitter = () => between(-0.02, 0.02);
    let rssi;
    let avail = 'true';
    if (degraded && d >= 4) {
      rssi = between(-96, -84);
      avail = rand() < 0.5 ? 'false' : 'true';
    } else if (degraded) {
      rssi = between(-82, -68);
    } else {
      rssi = between(-72, -48);
    }
    covLines.push(
      `NC-${String(rid++).padStart(4, '0')},${DRONES[d]},${(s.lat + jitter()).toFixed(5)},${(s.lon + jitter()).toFixed(5)},${rssi.toFixed(1)},${avail},${PROVIDERS[d % 3]},${degraded && d >= 4 ? pick(NETWORK_TYPES) : NETWORK_TYPES[d % 3]},30,2026-12-30T${String(hour).padStart(2, '0')}:${half % 2 ? '30' : '00'}:00Z`
    );
  }
}
writeFileSync('public/data/network_coverage.csv', covLines.join('\n') + '\n');

// 2. Network traffic: per-drone TX/RX KB measurements every hour for 48 h = 288 rows.
const trafLines = [`# ${HEADER}`, 'record_id,drone_id,tx_kb,rx_kb,packets,timestamp'];
rid = 1;
for (let h = 0; h < 48; h++) {
  const hourOfDay = h % 24;
  const busy = hourOfDay >= 9 && hourOfDay <= 17;
  for (let d = 0; d < DRONES.length; d++) {
    const base = busy ? 320 : 90;
    const tx = Math.round(base * between(0.6, 1.5));
    const rx = Math.round(tx * between(0.6, 0.95));
    trafLines.push(
      `NT-${String(rid++).padStart(4, '0')},${DRONES[d]},${tx},${rx},${tx * between(4, 9) | 0},2026-12-29T${String(hourOfDay).padStart(2, '0')}:00:00Z`
    );
  }
}
writeFileSync('public/data/network_traffic.csv', trafLines.join('\n') + '\n');

// 3. Hourly data usage: fleet totals per hour for 48 h = 48 rows.
const usageLines = [`# ${HEADER}`, 'hour_utc,total_tx_kb,total_rx_kb,active_drones'];
for (let h = 0; h < 48; h++) {
  const hourOfDay = h % 24;
  const busy = hourOfDay >= 9 && hourOfDay <= 17;
  const tx = Math.round((busy ? 1900 : 540) * between(0.8, 1.2));
  usageLines.push(
    `2026-12-29T${String(hourOfDay).padStart(2, '0')}:00,${tx},${Math.round(tx * between(0.6, 0.9))},${busy ? 6 : pick([2, 3, 4])}`
  );
}
writeFileSync('public/data/hourly_usage.csv', usageLines.join('\n') + '\n');

// 4. Coverage gaps: the subset of coverage records that fail the analytics
// thresholds (rssi <= -80 dBm or network_available = false).
const gapLines = [
  `# ${HEADER}`,
  'gap_id,drone_id,lat,lon,rssi_dbm,network_provider,network_type,reason,timestamp',
];
let gid = 1;
for (const line of covLines.slice(2)) {
  const cols = line.split(',');
  const rssi = parseFloat(cols[4]);
  const available = cols[5] === 'true';
  if (!available || rssi <= -80) {
    gapLines.push(
      `CG-${String(gid++).padStart(3, '0')},${cols[1]},${cols[2]},${cols[3]},${cols[4]},${cols[6]},${cols[7]},${!available || rssi <= -95 ? 'unavailable' : 'weak-signal'},${cols[9]}`
    );
  }
}
writeFileSync('public/data/coverage_gaps.csv', gapLines.join('\n') + '\n');
console.log(`coverage=${covLines.length - 2} traffic=${trafLines.length - 2} usage=${usageLines.length - 1} gaps=${gid - 1}`);
