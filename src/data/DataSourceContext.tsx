import { createContext, useContext } from 'react';
import type { ApiStatus } from '@/data/api';

export interface DataSourceInfo {
  status: ApiStatus;
  liveCount: number;
  lastSync: number | null;
  apiUrl: string;
  error: string | null;
}

export const DataSourceContext = createContext<DataSourceInfo>({
  status: 'fallback',
  liveCount: 0,
  lastSync: null,
  apiUrl: '',
  error: null,
});

export function useDataSource(): DataSourceInfo {
  return useContext(DataSourceContext);
}

export function DataBadge({ className = '' }: { className?: string }) {
  const ds = useDataSource();
  if (ds.status === 'live') {
    return (
      <span
        title={`Live telemetry from ${ds.apiUrl} · ${ds.liveCount} drone${ds.liveCount === 1 ? '' : 's'} · synced ${ds.lastSync ? new Date(ds.lastSync).toLocaleTimeString() : '—'}`}
        className={`live-badge ${className}`}
      >
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
        </span>
        Live API · {ds.liveCount} drone{ds.liveCount === 1 ? '' : 's'}
      </span>
    );
  }
  return (
    <span
      title={
        ds.status === 'connecting'
          ? `Trying ${ds.apiUrl}…`
          : `Backend unreachable (${ds.error ?? 'no response'}) — showing simulated demo data`
      }
      className={`sim-badge ${className}`}
    >
      Simulated
    </span>
  );
}
