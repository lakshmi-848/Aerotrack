import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  Menu,
  Play,
  Radar,
} from 'lucide-react';
import { BatteryChart } from '@/components/BatteryChart';
import { TrafficChart } from '@/components/TrafficChart';
import { DroneMap } from '@/components/DroneMap';
import { FleetStrip, SummaryCards } from '@/components/SummaryCards';
import { Sidebar, type ViewId } from '@/components/Sidebar';
import { AlertsView } from '@/views/AlertsView';
import { GeofencingView } from '@/views/GeofencingView';
import { BatteryView } from '@/views/BatteryView';
import { TrackingView } from '@/views/TrackingView';
import { MissionsView } from '@/views/MissionsView';
import { NetworkView } from '@/views/NetworkView';
import { makeFleet, tickFleet } from '@/sim/engine';
import { API_URL, fetchDroneReadings } from '@/data/api';
import { DataSourceContext, type DataSourceInfo } from '@/data/DataSourceContext';
import { mergeLiveDrones } from '@/data/merge';
import { DataBadge } from '@/data/DataSourceContext';
import type { Waypoint } from '@/sim/types';

const TITLES: Record<ViewId, { title: string; sub: string }> = {
  dashboard: { title: 'Operations Dashboard', sub: 'Fleet overview across the simulated operating theatre' },
  tracking: { title: 'Live Tracking', sub: 'Per-aircraft telemetry stream and fleet roster' },
  geofencing: { title: 'Geofencing', sub: 'Airspace zones and route planning' },
  network: { title: 'Network Analytics', sub: 'Mesh link quality and traffic analysis' },
  battery: { title: 'Battery Monitoring', sub: 'Pack health and endurance tracking' },
  missions: { title: 'Mission History', sub: 'Past and scheduled flight operations' },
  alerts: { title: 'Alerts', sub: 'Priority notifications from the fleet' },
};

export default function App() {
  const [fleet, setFleet] = useState(makeFleet);
  const [view, setView] = useState<ViewId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>('AERO-01');
  const [planMode, setPlanMode] = useState(false);
  const [planPoints, setPlanPoints] = useState<Waypoint[]>([]);
  const [timeRange, setTimeRange] = useState('24h');
  const [paused, setPaused] = useState(false);
  const [source, setSource] = useState<DataSourceInfo>({
    status: 'connecting',
    liveCount: 0,
    lastSync: null,
    apiUrl: API_URL,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const readings = await fetchDroneReadings();
        if (cancelled) return;
        if (readings.length === 0) {
          setSource((s) => ({ ...s, status: 'fallback', liveCount: 0, error: 'API responded but returned no drone readings' }));
          return;
        }
        setFleet((f) => {
          const { drones } = mergeLiveDrones(f.drones, readings);
          return { ...f, drones };
        });
        setSource({ status: 'live', liveCount: readings.length, lastSync: Date.now(), apiUrl: API_URL, error: null });
      } catch (err) {
        if (cancelled) return;
        setSource((s) => ({
          ...s,
          status: 'fallback',
          liveCount: 0,
          error: err instanceof Error ? err.message : 'unreachable',
        }));
      }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setFleet((f) => tickFleet(f)), 1000);
    return () => clearInterval(id);
  }, [paused]);

  const unacked = fleet.alerts.filter((a) => !a.acked).length;
  const activeCount = fleet.drones.filter((d) => d.status === 'active' || d.status === 'returning').length;
  const criticals = fleet.alerts.filter((a) => a.severity === 'critical' && !a.acked).length;
  const liveActive = source.status === 'live';

  const navigate = (v: ViewId) => {
    setView(v);
    setSidebarOpen(false);
    if (v !== 'geofencing') {
      setPlanMode(false);
      setPlanPoints([]);
    }
  };

  return (
    <DataSourceContext.Provider value={source}>
    <div className="flex min-h-screen">
      <Sidebar view={view} onNavigate={navigate} unacked={unacked} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-navy-600/40 bg-navy-900/70 px-4 py-3 backdrop-blur-xl lg:px-6">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-slate-200 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold text-slate-100">{TITLES[view].title}</h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">{TITLES[view].sub}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <DataBadge />
            {criticals > 0 && (
              <span className="flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-400/10 px-3 py-1 font-mono text-[11px] text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" /> {criticals} critical
              </span>
            )}
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 font-mono text-[11px] text-emerald-300 sm:flex">
              <Radar className="h-3.5 w-3.5 animate-pulse-slow" /> {activeCount} airborne
            </span>
            <button
              onClick={() => setPaused((p) => !p)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${
                paused ? 'border-amber-400/50 bg-amber-400/10 text-amber-300' : 'border-navy-600 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300'
              }`}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              {paused ? 'Resume sim' : 'Pause sim'}
            </button>
          </div>
        </header>

        <main key={view} className="animate-rise flex-1 space-y-4 p-4 lg:p-6">
          {view === 'dashboard' && (
            <>
              <SummaryCards drones={fleet.drones} selectedId={selectedId} onSelect={setSelectedId} />
              <FleetStrip drones={fleet.drones} selectedId={selectedId} onSelect={setSelectedId} />
              <DroneMap
                drones={fleet.drones}
                zones={fleet.zones}
                selectedId={selectedId}
                onSelect={setSelectedId}
                planMode={false}
                planPoints={[]}
                onPlanAdd={() => {}}
                onPlanClear={() => {}}
                onToggleZone={(id) =>
                  setFleet((f) => ({ ...f, zones: f.zones.map((z) => (z.id === id ? { ...z, enabled: !z.enabled } : z)) }))
                }
              />
              <div className="grid gap-4 xl:grid-cols-2">
                <div className="panel p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-slate-200">Hourly Network Traffic</h3>
                    <DataBadge />
                  </div>
                  <div className="mt-3">
                    <TrafficChart data={fleet.traffic} />
                  </div>
                </div>
                <div className="panel p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-slate-200">Battery Levels</h3>
                    <DataBadge />
                  </div>
                  <div className="mt-3">
                    <BatteryChart data={fleet.batteryHistory} />
                  </div>
                </div>
              </div>
              <div className="panel p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-slate-200">Latest Alerts</h3>
                  <button onClick={() => navigate('alerts')} className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300">
                    View all <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {fleet.alerts.slice(0, 3).map((a) => (
                    <div key={a.id} className="flex items-center gap-3 rounded-lg border border-navy-600/50 bg-navy-900/60 px-3 py-2">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 ${a.severity === 'critical' ? 'text-rose-400' : a.severity === 'warning' ? 'text-amber-400' : 'text-cyan-400'}`}
                      />
                      <span className="font-mono text-xs text-slate-400">{new Date(a.time).toLocaleTimeString()}</span>
                      <span className="truncate text-sm text-slate-300">{a.message}</span>
                      {!a.acked && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-rose-400" />}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {view === 'tracking' && (
            <TrackingView
              drones={fleet.drones}
              zones={fleet.zones}
              onToggleZone={(id) =>
                setFleet((f) => ({ ...f, zones: f.zones.map((z) => (z.id === id ? { ...z, enabled: !z.enabled } : z)) }))
              }
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          )}

          {view === 'geofencing' && (
            <GeofencingView
              drones={fleet.drones}
              zones={fleet.zones}
              planMode={planMode}
              planPoints={planPoints}
              onPlanToggle={() => setPlanMode((v) => !v)}
              onPlanClear={() => setPlanPoints([])}
              onPlanAdd={(p) => setPlanPoints((pts) => [...pts, p])}
              onToggleZone={(id) =>
                setFleet((f) => ({ ...f, zones: f.zones.map((z) => (z.id === id ? { ...z, enabled: !z.enabled } : z)) }))
              }
              onToggleDrone={() => {}}
            />
          )}

          {view === 'network' && (
            <NetworkView drones={fleet.drones} traffic={fleet.traffic} timeRange={timeRange} onTimeRange={setTimeRange}>
              {(visible) => <TrafficChart data={visible} />}
            </NetworkView>
          )}

          {view === 'battery' && <BatteryView drones={fleet.drones} batteryHistory={fleet.batteryHistory} />}

          {view === 'missions' && <MissionsView missions={fleet.missions} />}

          {view === 'alerts' && (
            <AlertsView
              alerts={fleet.alerts}
              drones={fleet.drones}
              zones={fleet.zones}
              onAck={(id) => setFleet((f) => ({ ...f, alerts: f.alerts.map((a) => (a.id === id ? { ...a, acked: true } : a)) }))}
              onAckAll={() => setFleet((f) => ({ ...f, alerts: f.alerts.map((a) => ({ ...a, acked: true })) }))}
              onViewOnMap={(droneId) => {
                setSelectedId(droneId);
                navigate('tracking');
              }}
            />
          )}
        </main>

        <footer className="border-t border-navy-600/50 px-6 py-3 text-center font-mono text-[10px] uppercase tracking-widest text-slate-600">
          {liveActive
            ? `AeroTrack — Drone Monitoring & Network Intelligence · Live API feed from ${API_URL} · University Hackathon Build`
            : 'AeroTrack — Drone Monitoring & Network Intelligence · All data simulated for demonstration · University Hackathon Build'}
        </footer>
      </div>
    </div>
    </DataSourceContext.Provider>
  );
}
