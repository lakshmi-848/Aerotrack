export type DroneStatus = 'active' | 'returning' | 'charging' | 'standby' | 'paused';

export interface Waypoint {
  lat: number;
  lon: number;
}

export interface Drone {
  id: string;
  name: string;
  model: string;
  status: DroneStatus;
  lat: number;
  lon: number;
  alt: number;
  heading: number;
  speed: number;
  battery: number;
  signal: number;
  gpsSats: number;
  flightSeconds: number;
  areaCoveredHa: number;
  packets: number;
  routeIndex: number;
  waypoints: Waypoint[];
  trail: Waypoint[];
  phaseTimer: number;
  breachZoneId: string | null;
  violationKind?: 'restricted-zone-intrusion' | 'perimeter-exit' | null;
  live?: boolean;
}

export type ZoneType = 'keep-in' | 'keep-out';

export interface GeofenceZone {
  id: string;
  name: string;
  lat: number;
  lon: number;
  radiusM: number;
  type: ZoneType;
  enabled: boolean;
}

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface Alert {
  id: number;
  time: number;
  droneId: string;
  severity: AlertSeverity;
  message: string;
  acked: boolean;
}

export type MissionStatus = 'completed' | 'active' | 'scheduled' | 'aborted';

export interface Mission {
  id: string;
  name: string;
  droneId: string;
  startTime: number;
  durationS: number;
  distanceKm: number;
  areaHa: number;
  status: MissionStatus;
  waypointCount: number;
}

export interface TrafficSample {
  label: string;
  tx: number;
  rx: number;
}

export interface BatterySample {
  label: string;
  value: number;
}

export interface FleetState {
  drones: Drone[];
  zones: GeofenceZone[];
  alerts: Alert[];
  missions: Mission[];
  traffic: TrafficSample[];
  batteryHistory: BatterySample[];
  nextAlertId: number;
  sampleCounter: number;
}
