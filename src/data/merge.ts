import { bearing, distanceM } from '@/sim/geo';
import type { Drone, DroneStatus } from '@/sim/types';
import type { DroneReading } from './api';

export function mergeLiveDrones(drones: Drone[], readings: DroneReading[]): { drones: Drone[]; matched: number } {
  if (readings.length === 0) return { drones, matched: 0 };
  const byId = new Map(readings.map((r) => [r.droneId, r]));
  let matched = 0;

  const next = drones.map((d) => {
    const r = byId.get(d.id.toUpperCase());
    if (!r) return d;
    matched += 1;
    return applyReading(d, r);
  });

  // A live drone the sim doesn't know gets appended so its data is still shown.
  const known = new Set(drones.map((d) => d.id.toUpperCase()));
  for (const r of readings) {
    if (known.has(r.droneId)) continue;
    next.push(makeLiveDrone(r));
    matched += 1;
  }

  return { drones: next, matched };
}

function applyReading(d: Drone, r: DroneReading): Drone {
  const moved = distanceM({ lat: d.lat, lon: d.lon }, { lat: r.latitude, lon: r.longitude }) > 5;
  const trail = moved ? [...d.trail, { lat: r.latitude, lon: r.longitude }].slice(-90) : d.trail;
  return {
    ...d,
    lat: r.latitude,
    lon: r.longitude,
    battery: r.battery,
    status: r.status as DroneStatus,
    speed: moved ? Math.min(60, distanceM({ lat: d.lat, lon: d.lon }, { lat: r.latitude, lon: r.longitude }) / 1) : d.speed,
    heading: moved ? bearing({ lat: d.lat, lon: d.lon }, { lat: r.latitude, lon: r.longitude }) : d.heading,
    live: true,
    trail,
  };
}

function makeLiveDrone(r: DroneReading): Drone {
  return {
    id: r.droneId,
    name: `${r.droneId} (API)`,
    model: 'External telemetry',
    status: r.status,
    lat: r.latitude,
    lon: r.longitude,
    alt: 0,
    heading: 0,
    speed: 0,
    battery: r.battery,
    signal: 0,
    gpsSats: 0,
    flightSeconds: 0,
    areaCoveredHa: 0,
    packets: 0,
    routeIndex: 0,
    waypoints: [],
    trail: [{ lat: r.latitude, lon: r.longitude }],
    phaseTimer: 0,
    breachZoneId: null,
    live: true,
  };
}
