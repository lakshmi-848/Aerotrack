import { describe, it, expect } from 'vitest';
import {
  availabilityProbability,
  categorizeHourlyUsage,
  clusterGaps,
  detectAnomalies,
  findCoverageGaps,
  isValidRecord,
  signalQuality,
  trafficStats,
  type NetworkRecord,
} from './network';

function rec(overrides: Partial<NetworkRecord> = {}): NetworkRecord {
  return {
    droneId: 'AERO-01',
    lat: 36.82,
    lon: -122.2,
    rssi: -60,
    networkAvailable: true,
    timestamp: '2026-12-31T10:00:00Z',
    txBytes: 1024,
    rxBytes: 2048,
    ...overrides,
  };
}

describe('isValidRecord', () => {
  it('accepts a valid record', () => {
    expect(isValidRecord(rec())).toBe(true);
  });
  it('rejects out-of-range coordinates', () => {
    expect(isValidRecord(rec({ lat: 95 }))).toBe(false);
    expect(isValidRecord(rec({ lon: -200 }))).toBe(false);
  });
  it('rejects NaN coordinates and invalid timestamps', () => {
    expect(isValidRecord(rec({ lat: NaN }))).toBe(false);
    expect(isValidRecord(rec({ timestamp: 'not-a-date' }))).toBe(false);
  });
});

describe('trafficStats', () => {
  it('returns zeros for an empty dataset', () => {
    expect(trafficStats([])).toEqual({ meanTx: 0, meanRx: 0, peakTx: 0, peakRx: 0, totalTx: 0, totalRx: 0, samples: 0 });
  });
  it('computes known means, peaks and totals', () => {
    const s = trafficStats([
      { tx: 100, rx: 200 },
      { tx: 300, rx: 400 },
      { tx: 200, rx: 100 },
    ]);
    expect(s.meanTx).toBe(200);
    expect(s.meanRx).toBeCloseTo(233.33, 2);
    expect(s.peakTx).toBe(300);
    expect(s.peakRx).toBe(400);
    expect(s.totalTx).toBe(600);
    expect(s.totalRx).toBe(700);
    expect(s.samples).toBe(3);
  });
});

describe('signalQuality', () => {
  it('classifies strong / weak / unavailable by threshold', () => {
    const q = signalQuality([
      rec({ rssi: -55 }),
      rec({ rssi: -70 }),
      rec({ rssi: -82 }),
      rec({ rssi: -90, networkAvailable: false }),
    ]);
    expect(q).toEqual({ strong: 2, weak: 1, unavailable: 1, total: 4 });
  });
  it('returns zeros for empty input', () => {
    expect(signalQuality([])).toEqual({ strong: 0, weak: 0, unavailable: 0, total: 0 });
  });
});

describe('findCoverageGaps', () => {
  it('flags only weak and unavailable records', () => {
    const gaps = findCoverageGaps([
      rec({ rssi: -60 }),
      rec({ rssi: -85 }),
      rec({ rssi: -96 }),
      rec({ rssi: -60, networkAvailable: false }),
    ]);
    expect(gaps).toHaveLength(3);
    expect(gaps.map((g) => g.reason)).toEqual(['weak-signal', 'unavailable', 'unavailable']);
  });
  it('keeps coordinates and drone IDs for map plotting', () => {
    const gaps = findCoverageGaps([rec({ rssi: -88, lat: 36.9, lon: -122.1, droneId: 'AERO-02' })]);
    expect(gaps[0]).toMatchObject({ droneId: 'AERO-02', lat: 36.9, lon: -122.1, rssi: -88 });
  });
  it('returns empty list when all records are healthy', () => {
    expect(findCoverageGaps([rec(), rec({ rssi: -65 })])).toHaveLength(0);
  });
});

describe('availabilityProbability', () => {
  it('gives high availability for strong signal and low for unavailable', () => {
    expect(availabilityProbability(-50)).toBeGreaterThan(0.95);
    expect(availabilityProbability(-100)).toBeLessThan(0.05);
  });
  it('returns 0 for non-finite input', () => {
    expect(availabilityProbability(NaN)).toBe(0);
  });
});

describe('detectAnomalies', () => {
  it('flags a sudden RSSI drop as rssi-drop and ignores normal variation', () => {
    const records = [
      rec({ timestamp: '2026-12-31T10:00:00Z', rssi: -55 }),
      rec({ timestamp: '2026-12-31T10:01:00Z', rssi: -57 }),
      rec({ timestamp: '2026-12-31T10:02:00Z', rssi: -56 }),
      rec({ timestamp: '2026-12-31T10:03:00Z', rssi: -90 }),
      rec({ timestamp: '2026-12-31T10:04:00Z', rssi: -55 }),
    ];
    const anomalies = detectAnomalies(records, 12);
    expect(anomalies).toHaveLength(1);
    expect(anomalies[0].kind).toBe('rssi-drop');
    expect(anomalies[0].record.rssi).toBe(-90);
  });
  it('returns empty for stable signal and for empty input', () => {
    expect(detectAnomalies([])).toHaveLength(0);
    expect(detectAnomalies([rec({ rssi: -60 }), rec({ rssi: -65 })])).toHaveLength(0);
  });
});

describe('clusterGaps', () => {
  it('groups nearby gaps into one cluster and counts drones', () => {
    const clusters = clusterGaps(
      findCoverageGaps([
        rec({ rssi: -85, lat: 36.9, lon: -122.0, droneId: 'AERO-01' }),
        rec({ rssi: -86, lat: 36.901, lon: -122.001, droneId: 'AERO-02' }),
      ]),
      2
    );
    expect(clusters).toHaveLength(1);
    expect(clusters[0].count).toBe(2);
    expect(clusters[0].droneIds.sort()).toEqual(['AERO-01', 'AERO-02']);
  });
  it('separates far-apart gaps into distinct clusters and handles empty input', () => {
    const clusters = clusterGaps(
      findCoverageGaps([
        rec({ rssi: -85, lat: 36.7, lon: -122.4 }),
        rec({ rssi: -86, lat: 36.98, lon: -122.0 }),
      ]),
      2
    );
    expect(clusters).toHaveLength(2);
    expect(clusterGaps([])).toHaveLength(0);
  });
});

describe('categorizeHourlyUsage', () => {
  it('buckets valid records by hour and skips invalid ones', () => {
    const out = categorizeHourlyUsage([
      rec({ timestamp: '2026-12-31T10:15:00Z', txBytes: 1024, rxBytes: 2048 }),
      rec({ timestamp: '2026-12-31T10:45:00Z', txBytes: 1024, rxBytes: 0 }),
      rec({ timestamp: 'invalid-date', txBytes: 99999 }),
      rec({ timestamp: '2026-12-31T11:00:00Z', txBytes: 0, rxBytes: 1024 }),
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ hour: '2026-12-31T10:00', txKB: 2, rxKB: 2 });
    expect(out[1]).toEqual({ hour: '2026-12-31T11:00', txKB: 0, rxKB: 1 });
  });
  it('treats missing byte counts as zero without crashing', () => {
    const out = categorizeHourlyUsage([rec({ txBytes: null, rxBytes: undefined })]);
    expect(out[0].txKB).toBe(0);
    expect(out[0].rxKB).toBe(0);
  });
});
