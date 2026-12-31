import type { DroneStatus } from '@/sim/types';

export interface DroneReading {
  droneId: string;
  latitude: number;
  longitude: number;
  battery: number;
  status: DroneStatus;
  timestamp: string | null;
  receivedAt?: string;
}

export type ApiStatus = 'connecting' | 'live' | 'fallback';

const STATUSES: DroneStatus[] = ['active', 'returning', 'charging', 'standby', 'paused'];

export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:8000';

export async function fetchDroneReadings(timeoutMs = 2000): Promise<DroneReading[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}/api/drones`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: unknown = await res.json();
    if (!json || typeof json !== 'object' || !Array.isArray((json as { drones?: unknown }).drones)) {
      throw new Error('Unexpected response shape');
    }
    const raw = (json as { drones: unknown[] }).drones;
    return raw.map(parseReading).filter((r): r is DroneReading => r !== null);
  } finally {
    clearTimeout(timer);
  }
}

function parseReading(raw: unknown): DroneReading | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const droneId = typeof r.droneId === 'string' ? r.droneId.trim().toUpperCase() : '';
  const latitude = Number(r.latitude);
  const longitude = Number(r.longitude);
  const battery = Number(r.battery);
  if (!droneId || !Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(battery)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || battery < 0 || battery > 100) return null;
  const status = STATUSES.includes(r.status as DroneStatus) ? (r.status as DroneStatus) : 'standby';
  return {
    droneId,
    latitude,
    longitude,
    battery,
    status,
    timestamp: typeof r.timestamp === 'string' ? r.timestamp : null,
    receivedAt: typeof r.received_at === 'string' ? r.received_at : undefined,
  };
}
