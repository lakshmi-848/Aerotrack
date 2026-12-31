import type { Waypoint } from './types';

export const RANGE = {
  minLat: 36.62,
  maxLat: 37.02,
  minLon: -122.45,
  maxLon: -121.95,
};

export const HOME: Waypoint = { lat: 36.815, lon: -122.2 };

export function project(lat: number, lon: number, w: number, h: number) {
  const x = ((lon - RANGE.minLon) / (RANGE.maxLon - RANGE.minLon)) * w;
  const y = ((RANGE.maxLat - lat) / (RANGE.maxLat - RANGE.minLat)) * h;
  return { x, y };
}

export function unproject(x: number, y: number, w: number, h: number): Waypoint {
  return {
    lon: RANGE.minLon + (x / w) * (RANGE.maxLon - RANGE.minLon),
    lat: RANGE.maxLat - (y / h) * (RANGE.maxLat - RANGE.minLat),
  };
}

export function distanceM(a: Waypoint, b: Waypoint): number {
  const dLat = (b.lat - a.lat) * 111320;
  const dLon = (b.lon - a.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

export function bearing(a: Waypoint, b: Waypoint): number {
  const dLat = (b.lat - a.lat) * 111320;
  const dLon = (b.lon - a.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180);
  const deg = (Math.atan2(dLon, dLat) * 180) / Math.PI;
  return (deg + 360) % 360;
}

export function formatCoords(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}°${latDir} ${Math.abs(lon).toFixed(5)}°${lonDir}`;
}
