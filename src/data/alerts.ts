import type { Alert, Drone, GeofenceZone } from '@/sim/types';
import { distanceM } from '@/sim/geo';
import { evaluateZones, hasValidGps } from '@/sim/geofence';

export type AlertCategory =
  | 'geofence'
  | 'gps'
  | 'battery'
  | 'network'
  | 'flight'
  | 'system';

export const ALERT_CATEGORIES: Array<{ id: AlertCategory; label: string }> = [
  { id: 'geofence', label: 'Geofence Violations' },
  { id: 'gps', label: 'GPS & Location' },
  { id: 'battery', label: 'Battery' },
  { id: 'network', label: 'Network & Comms' },
  { id: 'flight', label: 'Flight & Mission' },
  { id: 'system', label: 'System' },
];

// Categories are derived from the alert's own message so the existing
// alert-generation logic stays untouched.
export function alertCategory(a: Alert): AlertCategory {
  const msg = a.message.toLowerCase();
  if (msg.includes('geofence') || msg.includes('restricted') || msg.includes('zone') || msg.includes('airspace')) return 'geofence';
  if (msg.includes('gps') || msg.includes('satellite') || msg.includes('position') || msg.includes('location')) return 'gps';
  if (msg.includes('battery')) return 'battery';
  if (msg.includes('signal') || msg.includes('link') || msg.includes('packet') || msg.includes('communication') || msg.includes('network')) return 'network';
  if (msg.includes('waypoint') || msg.includes('mission') || msg.includes('landing') || msg.includes('takeoff') || msg.includes('return-to-home')) return 'flight';
  return 'system';
}

// Five-level display severity mapped from the three-level data model:
// critical -> CRITICAL (red); warning -> HIGH (orange) for intrusions,
// MEDIUM (yellow) otherwise; info -> LOW (blue) for benign completions,
// INFO (neutral) otherwise.
export type DisplaySeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export function displaySeverity(a: Alert): DisplaySeverity {
  const msg = a.message.toLowerCase();
  const escalation = msg.includes('intrusion') || msg.includes('breach');
  if (a.severity === 'critical') return 'critical';
  if (a.severity === 'warning') return escalation ? 'high' : 'medium';
  return msg.includes('completed') ? 'low' : 'info';
}

export interface GeoViolationInfo {
  zone: GeofenceZone | undefined;
  drone: Drone | undefined;
  inside: boolean;
  distanceM: number | null;
  violating: boolean;
  kind: 'restricted-zone-intrusion' | 'perimeter-exit' | null;
}

// Geofence violations are matched to live zone/drone state via the same
// evaluated rule the engine uses (src/sim/geofence.ts): keep-out violating
// while inside the radius, keep-in violating while outside it. `inside` is
// pure geometry (drone inside the circle); `violating` is the breach state.
export function geofenceInfo(a: Alert, drones: Drone[], zones: GeofenceZone[]): GeoViolationInfo | null {
  if (alertCategory(a) !== 'geofence') return null;
  const drone = drones.find((d) => d.id.toUpperCase() === a.droneId.toUpperCase());
  const zone = zones.find((z) => a.message.includes(z.name));
  if (!zone) return { zone: undefined, drone, inside: false, distanceM: null, violating: false, kind: null };
  if (!drone || !hasValidGps(drone)) return { zone, drone, inside: false, distanceM: null, violating: false, kind: null };
  const dist = distanceM({ lat: drone.lat, lon: drone.lon }, zone);
  const violation = evaluateZones(drone, [zone]).find((v) => v.zone.id === zone.id) ?? null;
  return {
    zone,
    drone,
    inside: dist < zone.radiusM,
    distanceM: dist,
    violating: violation !== null,
    kind: violation?.kind ?? null,
  };
}
