import { describe, it, expect } from 'vitest';
import { evaluateZones, hasValidGps } from './geofence';
import type { GeofenceZone } from './types';

// Real zone shapes from the sim (see engine.makeZones), frozen for tests.
const keepIn: GeofenceZone = { id: 'Z1', name: 'Operations Perimeter', lat: 36.82, lon: -122.2, radiusM: 9500, type: 'keep-in', enabled: true };
const keepOut: GeofenceZone = { id: 'Z2', name: 'Restricted Airspace', lat: 36.955, lon: -122.0, radiusM: 3200, type: 'keep-out', enabled: true };
const disabled: GeofenceZone = { ...keepOut, id: 'Z3', name: 'Disabled Zone', enabled: false };

describe('hasValidGps', () => {
  it('accepts sane coordinates and rejects NaN, out-of-range and (0,0)', () => {
    expect(hasValidGps({ lat: 36.82, lon: -122.2 })).toBe(true);
    expect(hasValidGps({ lat: NaN, lon: -122.2 })).toBe(false);
    expect(hasValidGps({ lat: 95, lon: 0 })).toBe(false);
    expect(hasValidGps({ lat: 0, lon: 0 })).toBe(false);
  });
});

describe('evaluateZones — keep-in semantics', () => {
  it('safe entry into a keep-in zone is NOT a violation', () => {
    // Well inside the 9.5 km Operations Perimeter.
    expect(evaluateZones({ lat: 36.82, lon: -122.2 }, [keepIn])).toHaveLength(0);
  });
  it('leaving the keep-in radius IS a perimeter-exit violation', () => {
    // ~14.5 km north of the centre — outside the 9.5 km radius.
    const v = evaluateZones({ lat: 36.95, lon: -122.2 }, [keepIn]);
    expect(v).toHaveLength(1);
    expect(v[0].kind).toBe('perimeter-exit');
    expect(v[0].zone.name).toBe('Operations Perimeter');
  });
});

describe('evaluateZones — keep-out semantics', () => {
  it('entering a keep-out zone IS a restricted-zone-intrusion', () => {
    const v = evaluateZones({ lat: 36.955, lon: -122.0 }, [keepOut]);
    expect(v).toHaveLength(1);
    expect(v[0].kind).toBe('restricted-zone-intrusion');
    expect(v[0].distanceM).toBeLessThan(100);
  });
  it('staying outside a keep-out zone is NOT a violation', () => {
    // ~15 km from the Restricted Airspace centre.
    expect(evaluateZones({ lat: 36.82, lon: -122.2 }, [keepOut])).toHaveLength(0);
  });
});

describe('evaluateZones — safety and edge cases', () => {
  it('disabled zones never raise violations', () => {
    expect(evaluateZones({ lat: 36.955, lon: -122.0 }, [disabled])).toHaveLength(0);
  });
  it('invalid GPS never raises violations', () => {
    expect(evaluateZones({ lat: NaN, lon: NaN }, [keepOut, keepIn])).toHaveLength(0);
    expect(evaluateZones({ lat: 0, lon: 0 }, [keepOut])).toHaveLength(0);
  });
  it('reports distance matching the actual position (sanity, ~2.8 km known gap)', () => {
    // One degree of latitude ≈ 111.32 km; 0.025° ≈ 2.8 km south of the
    // Restricted Airspace centre — inside its 3.2 km radius, so a violation
    // whose distance must match the real ~2.8 km separation.
    const v = evaluateZones({ lat: 36.93, lon: -122.0 }, [keepOut]);
    expect(v).toHaveLength(1);
    expect(v[0].distanceM).toBeGreaterThan(2600);
    expect(v[0].distanceM).toBeLessThan(3000);
  });
});
