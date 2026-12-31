// Pure geofence violation evaluation, shared by the sim engine and the UI.
// Semantics:
//   keep-out zone  -> violation while the drone is INSIDE the radius
//   keep-in zone   -> violation while the drone is OUTSIDE the radius
// Drones with missing/invalid GPS are never flagged (no false violations).
import { distanceM } from './geo';
import type { Drone, GeofenceZone } from './types';

export interface ZoneViolation {
  zone: GeofenceZone;
  distanceM: number;
  kind: 'restricted-zone-intrusion' | 'perimeter-exit';
}

export function hasValidGps(d: Pick<Drone, 'lat' | 'lon'>): boolean {
  return (
    Number.isFinite(d.lat) &&
    Number.isFinite(d.lon) &&
    Math.abs(d.lat) <= 90 &&
    Math.abs(d.lon) <= 180 &&
    !(d.lat === 0 && d.lon === 0)
  );
}

export function evaluateZones(
  drone: Pick<Drone, 'lat' | 'lon'>,
  zones: GeofenceZone[]
): ZoneViolation[] {
  if (!hasValidGps(drone)) return [];
  const out: ZoneViolation[] = [];
  for (const zone of zones) {
    if (!zone.enabled) continue;
    const dist = distanceM({ lat: drone.lat, lon: drone.lon }, zone);
    if (zone.type === 'keep-out' && dist < zone.radiusM) {
      out.push({ zone, distanceM: dist, kind: 'restricted-zone-intrusion' });
    } else if (zone.type === 'keep-in' && dist >= zone.radiusM) {
      out.push({ zone, distanceM: dist, kind: 'perimeter-exit' });
    }
  }
  return out;
}
