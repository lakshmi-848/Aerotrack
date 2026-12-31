import { bearing, distanceM, HOME } from './geo';
import { evaluateZones } from './geofence';
import type {
  AlertSeverity,
  BatterySample,
  Drone,
  DroneStatus,
  FleetState,
  GeofenceZone,
  Mission,
  TrafficSample,
} from './types';

const ROUTE_POOL = [
  [
    { lat: 36.86, lon: -122.3 },
    { lat: 36.94, lon: -122.12 },
    { lat: 36.88, lon: -121.98 },
    { lat: 36.74, lon: -122.05 },
  ],
  [
    { lat: 36.7, lon: -122.4 },
    { lat: 36.82, lon: -122.3 },
    { lat: 36.9, lon: -122.38 },
    { lat: 36.78, lon: -122.44 },
  ],
  [
    { lat: 36.98, lon: -122.05 },
    { lat: 36.99, lon: -121.98 },
    { lat: 36.9, lon: -121.98 },
    { lat: 36.95, lon: -122.08 },
  ],
];

const STANDBY_SPOTS = [
  { lat: 36.745, lon: -122.28 },
  { lat: 36.88, lon: -122.05 },
  { lat: 36.95, lon: -122.3 },
];

function droneIndexToId(i: number) {
  return `AERO-0${i + 1}`;
}

function makeDrones(): Drone[] {
  const drones: Drone[] = [];
  for (let i = 0; i < 6; i++) {
    const status: DroneStatus = i < 3 ? 'active' : i < 4 ? 'charging' : i < 5 ? 'standby' : 'returning';
    const spot = STANDBY_SPOTS[i % STANDBY_SPOTS.length];
    const route = ROUTE_POOL[i % ROUTE_POOL.length];
    const jitter = (Math.random() - 0.5) * 0.02;
    const start = status === 'active' || status === 'returning'
      ? route[i % route.length]
      : { lat: spot.lat + jitter, lon: spot.lon + jitter };
    drones.push({
      id: droneIndexToId(i),
      name: `SkyWarden ${String.fromCharCode(65 + i)}`,
      model: i % 2 === 0 ? 'VX-4 Surveyor' : 'Talon-X2',
      status,
      lat: start.lat,
      lon: start.lon,
      alt: 40 + Math.random() * 80,
      heading: Math.random() * 360,
      speed: status === 'active' || status === 'returning' ? 8 + Math.random() * 8 : 0,
      battery: status === 'charging' ? 15 + Math.random() * 20 : 45 + Math.random() * 50,
      signal: 70 + Math.random() * 29,
      gpsSats: 9 + Math.floor(Math.random() * 7),
      flightSeconds: 600 + Math.floor(Math.random() * 7200),
      areaCoveredHa: 1.2 + Math.random() * 9,
      packets: 4000 + Math.floor(Math.random() * 20000),
      routeIndex: Math.floor(Math.random() * route.length),
      waypoints: route,
      trail: [],
      phaseTimer: 0,
      breachZoneId: null,
    });
    for (let t = 0; t < 24; t++) {
      drones[i].trail.push({
        lat: start.lat + (Math.random() - 0.5) * 0.008,
        lon: start.lon + (Math.random() - 0.5) * 0.008,
      });
    }
  }
  return drones;
}

export function makeZones(): GeofenceZone[] {
  return [
    { id: 'Z1', name: 'Operations Perimeter', lat: 36.82, lon: -122.2, radiusM: 9500, type: 'keep-in', enabled: true },
    { id: 'Z2', name: 'Restricted Airspace', lat: 36.955, lon: -122.0, radiusM: 3200, type: 'keep-out', enabled: true },
    { id: 'Z3', name: 'Coastal Corridor', lat: 36.75, lon: -122.4, radiusM: 2800, type: 'keep-out', enabled: true },
    { id: 'Z4', name: 'Test Range Alpha', lat: 36.92, lon: -122.3, radiusM: 2200, type: 'keep-in', enabled: false },
  ];
}

function makeMissions(): Mission[] {
  const now = Date.now();
  const defs: Array<[string, number, Mission['status'], number, number, number]> = [
    ['Coastline Survey 07', 0, 'completed', 5400, 14.2, 11.8],
    ['Ridge Inspection Sweep', 1, 'completed', 4100, 9.6, 7.4],
    ['Perimeter Patrol B', 2, 'active', 1800, 4.1, 3.2],
    ['Relay Antenna Audit', 3, 'completed', 6200, 16.8, 13.1],
    ['Night Battery Endurance', 4, 'completed', 7800, 18.4, 15.6],
    ['Radio Coverage Mapping', 5, 'completed', 4900, 11.3, 9.0],
    ['Emergency Route Scan', 0, 'aborted', 900, 1.8, 1.1],
    ['Dawn Mapping Grid', 1, 'scheduled', 0, 0, 0],
    ['Reservoir Waterline', 2, 'scheduled', 0, 0, 0],
    ['Payload Drop Trial', 3, 'scheduled', 0, 0, 0],
  ];
  return defs.map((d, i) => ({
    id: `MSN-${String(i + 1).padStart(3, '0')}`,
    name: d[0],
    droneId: droneIndexToId(d[1]),
    startTime: now - (i + 1) * 3600_000,
    durationS: d[2] === 'active' ? d[3] : d[3],
    distanceKm: d[4],
    areaHa: d[5],
    status: d[2],
    waypointCount: 4 + (i % 5),
  }));
}

function makeTraffic(): TrafficSample[] {
  const out: TrafficSample[] = [];
  const hour = new Date().getHours();
  for (let i = 23; i >= 0; i--) {
    const h = (hour - i + 24) % 24;
    const day = Math.sin(((h - 5) / 24) * Math.PI * 2) * 0.5 + 0.6;
    out.push({
      label: `${String(h).padStart(2, '0')}:00`,
      tx: Math.round(120 + day * 340 + Math.random() * 90),
      rx: Math.round(90 + day * 250 + Math.random() * 70),
    });
  }
  return out;
}

function makeBatteryHistory(): BatterySample[] {
  const out: BatterySample[] = [];
  let v = 82;
  for (let i = 23; i >= 0; i--) {
    v = Math.max(18, Math.min(100, v + (Math.random() - 0.45) * 9));
    out.push({ label: `${String((new Date().getHours() - i + 24) % 24).padStart(2, '0')}:00`, value: Math.round(v) });
  }
  return out;
}

export function makeFleet(): FleetState {
  return {
    drones: makeDrones(),
    zones: makeZones(),
    alerts: [
      { id: 1, time: Date.now() - 4 * 60_000, droneId: 'AERO-03', severity: 'critical', message: 'Geofence breach warning: Restricted Airspace within 400 m', acked: false },
      { id: 2, time: Date.now() - 11 * 60_000, droneId: 'AERO-04', severity: 'warning', message: 'Battery below 30% while charging', acked: false },
      { id: 3, time: Date.now() - 26 * 60_000, droneId: 'AERO-02', severity: 'info', message: 'Waypoint sequence completed, holding pattern', acked: true },
      { id: 4, time: Date.now() - 52 * 60_000, droneId: 'AERO-05', severity: 'warning', message: 'Signal strength dropped to 72%', acked: true },
    ],
    missions: makeMissions(),
    traffic: makeTraffic(),
    batteryHistory: makeBatteryHistory(),
    nextAlertId: 5,
    sampleCounter: 0,
  };
}

const BASE_TX = 320;

export function tickFleet(state: FleetState): FleetState {
  const drones = state.drones.map((d) => {
    const next = { ...d, trail: d.trail };
    next.phaseTimer -= 1;
    if (d.live) {
      // Live-API drones: position/battery come from the backend polls only;
      // simulated physics must not drag their markers off the real coordinates.
      return next;
    }
    next.flightSeconds += d.status === 'active' || d.status === 'returning' ? 1 : 0;
    const zoneViolations = evaluateZones(d, state.zones);
    next.breachZoneId = zoneViolations[0]?.zone.id ?? null;
    next.violationKind = zoneViolations[0]?.kind ?? null;

    if (d.status === 'active' || d.status === 'returning') {
      const target =
        d.status === 'returning'
          ? HOME
          : next.waypoints[d.routeIndex % next.waypoints.length];
      const dist = distanceM({ lat: d.lat, lon: d.lon }, target);
      const step = (next.speed / 111320) * (60 / Math.cos((d.lat * Math.PI) / 180));
      const stepLat = (next.speed / 111320) * 60;
      if (dist < 220) {
        if (d.status === 'returning') {
          next.status = 'standby';
          next.speed = 0;
          next.phaseTimer = 8;
        } else {
          next.routeIndex = (next.routeIndex + 1) % next.waypoints.length;
        }
      } else {
        next.heading = bearing({ lat: d.lat, lon: d.lon }, target);
        const latStep = ((target.lat - d.lat) / dist) * stepLat;
        const lonStep = ((target.lon - d.lon) / dist) * step;
        next.lat += latStep;
        next.lon += lonStep;
        next.areaCoveredHa += 0.0007;
        next.packets += Math.floor(6 + Math.random() * 14);
      }
      next.battery = Math.max(4, d.battery - 0.02 - Math.random() * 0.03);
      next.speed = Math.min(19, d.speed + (Math.random() - 0.5));
      next.alt = 40 + Math.random() * 80;
      if (next.battery < 15 && next.status === 'active') next.status = 'returning';
      const trail = [...d.trail, { lat: next.lat, lon: next.lon }];
      if (trail.length > 90) trail.shift();
      next.trail = trail;
    } else if (d.status === 'charging') {
      next.battery = Math.min(100, d.battery + 0.12 + Math.random() * 0.05);
      next.signal = 40 + Math.random() * 20;
      if (next.phaseTimer <= 0 && next.battery > 92) {
        next.status = 'standby';
        next.phaseTimer = 10;
      }
    } else if (d.status === 'standby') {
      next.battery = Math.max(30, d.battery - 0.004);
      next.signal = 30 + Math.random() * 30;
      if (next.phaseTimer <= 0) {
        next.status = 'active';
        next.routeIndex = (next.routeIndex + 1) % next.waypoints.length;
        next.phaseTimer = 3;
      }
    } else {
      next.signal = 40 + Math.random() * 15;
      if (next.phaseTimer <= 0) next.status = 'standby';
    }
    next.signal = Math.min(99, Math.max(8, next.signal + (Math.random() - 0.5) * 4));
    next.gpsSats = Math.min(18, Math.max(6, d.gpsSats + (Math.random() > 0.85 ? (Math.random() > 0.5 ? 1 : -1) : 0)));
    return next;
  });

  let { alerts, nextAlertId } = state;
  for (const d of drones) {
    const violation = (d.breachZoneId && d.violationKind)
      ? zoneViolationsById(d, state.zones)
      : null;
    if (violation) {
      const zone = violation.zone;
      const isOut = violation.kind === 'perimeter-exit';
      const recent = alerts.find(
        (a) => a.droneId === d.id && a.message.includes(zone.name) && Date.now() - a.time < 120_000
      );
      if (!recent && (zone.type === 'keep-out' || d.status !== 'standby')) {
        const severity: AlertSeverity = zone.type === 'keep-out' ? 'critical' : 'warning';
        alerts = [
          {
            id: nextAlertId++,
            time: Date.now(),
            droneId: d.id,
            severity,
            message: `${isOut ? 'Perimeter boundary exit' : 'Restricted zone intrusion'}: ${zone.name} — ${d.id}`,
            acked: false,
          },
          ...alerts,
        ].slice(0, 60);
      }
    }
    if (!d.live && d.battery < 20 && d.status === 'active') {
      const recent = alerts.find((a) => a.droneId === d.id && a.message.includes('Battery critical') && Date.now() - a.time < 180_000);
      if (!recent) {
        const severity: AlertSeverity = 'critical';
        alerts = [
          {
            id: nextAlertId++,
            time: Date.now(),
            droneId: d.id,
            severity,
            message: `Battery critical (${d.battery.toFixed(0)}%) — initiating return-to-home`,
            acked: false,
          },
          ...alerts,
        ].slice(0, 60);
      }
    }
  }

  const sampleCounter = state.sampleCounter + 1;
  let { traffic, batteryHistory } = state;
  if (sampleCounter % 6 === 0) {
    traffic = traffic.slice(1).map((t) => t);
    const last = state.traffic[state.traffic.length - 1];
    const tx = Math.round(Math.max(60, BASE_TX * (0.5 + Math.random()) + (drones.filter((d) => d.status === 'active').length) * 60));
    traffic.push({ label: last.label, tx, rx: Math.round(tx * (0.6 + Math.random() * 0.3)) });
    batteryHistory = batteryHistory.slice(1);
    const fleetAvg = drones.reduce((s, d) => s + d.battery, 0) / drones.length;
    batteryHistory.push({ label: last.label, value: Math.round(fleetAvg) });
  }

  return { ...state, drones, alerts, nextAlertId, traffic, batteryHistory, sampleCounter };
}

function zoneViolationsById(d: Drone, zones: GeofenceZone[]) {
  const violations = evaluateZones(d, zones);
  return violations.find((v) => v.zone.id === d.breachZoneId) ?? null;
}

export function formatDuration(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
