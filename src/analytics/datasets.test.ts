import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { loadDatasets } from './loadDatasets';
import { findCoverageGaps, signalQuality, trafficStats } from './network';

// End-to-end analytics checks against the bundled SIMULATED sample datasets
// (public/data/*.csv). fetch is shimmed with file:// URLs so the exact
// loadDatasets() code path used by the Network page runs in the test env.
const dataDir = fileURLToPath(new URL('../../public/data/', import.meta.url));

const originalFetch = globalThis.fetch;
globalThis.fetch = (async (input: string | URL | Request) => {
  const path = input.toString().replace(/^\/data\/?/, dataDir);
  const url = path.startsWith('file:') ? path : pathToFileURL(path).toString();
  const text = readFileSync(fileURLToPath(url), 'utf-8');
  return new Response(text);
}) as typeof fetch;
afterAll(() => {
  globalThis.fetch = originalFetch;
});

describe('sample datasets + analytics pipeline', () => {
  it('loads coverage records with valid schema and realistic coordinates', async () => {
    const bundle = await loadDatasets();
    expect(bundle.coverage.length).toBeGreaterThan(200);
    for (const r of bundle.coverage.slice(0, 50)) {
      expect(r.lat).toBeGreaterThan(36.5);
      expect(r.lat).toBeLessThan(37.1);
      expect(r.lon).toBeGreaterThan(-122.5);
      expect(r.lon).toBeLessThan(-121.9);
      expect(r.rssi).toBeLessThan(0);
      expect(typeof r.networkAvailable).toBe('boolean');
    }
  });

  it('includes weak-signal, unavailable and healthy scenarios', async () => {
    const bundle = await loadDatasets();
    const q = signalQuality(bundle.coverage);
    expect(q.strong).toBeGreaterThan(0);
    expect(q.weak + q.unavailable).toBeGreaterThan(0);
  });

  it('identifies coverage gaps matching the documented thresholds', async () => {
    const bundle = await loadDatasets();
    expect(bundle.gaps.length).toBeGreaterThan(0);
    for (const g of bundle.gaps) {
      expect(g.rssi).toBeLessThanOrEqual(-80);
      expect(['weak-signal', 'unavailable']).toContain(g.reason);
    }
    expect(bundle.gaps).toEqual(findCoverageGaps(bundle.coverage));
  });

  it('parses traffic and hourly usage rows safely', async () => {
    const bundle = await loadDatasets();
    expect(bundle.traffic.length).toBeGreaterThan(200);
    expect(bundle.usage.length).toBeGreaterThan(40);
    const stats = trafficStats(bundle.traffic.map((t) => ({ tx: t.txKB, rx: t.rxKB })));
    expect(stats.samples).toBe(bundle.traffic.length);
    expect(stats.meanTx).toBeGreaterThan(0);
  });
});
