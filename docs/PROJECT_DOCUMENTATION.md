# AeroTrack — Final Project Documentation

*AeroTrack: Drone Monitoring & Network Intelligence Platform — university hackathon build. All telemetry is SIMULATED unless a local backend explicitly feeds it; the UI labels the source on every screen.*

## 1. Project overview

AeroTrack is a responsive web dashboard for monitoring a fleet of six drones
(AERO-01…06): live positions on a tactical map, per-drone telemetry, geofence
enforcement, network link analytics, battery health, mission history, and an
alert centre. It runs entirely on free services — no AWS, no paid APIs — and
works in two modes: **simulated** (built-in engine) and **live API** (a local
FastAPI backend fed by external telemetry, e.g. an ESP32 later).

## 2. System architecture

```
┌───────────────────────────── Browser (Vite + React 18 + TS) ─────────────┐
│  App.tsx — single fleet state, 1s sim tick, 5s backend poll              │
│  ├── src/sim/       engine.ts (physics + alerts), geo.ts, geofence.ts    │
│  ├── src/data/      api.ts (fetch+validate), merge.ts, DataSourceContext │
│  ├── src/analytics/ network.ts (pure), loadDatasets.ts (CSV loader)      │
│  └── src/views/     Dashboard · Tracking · Geofencing · Network ·        │
│                     Battery · Missions · Alerts                          │
└──────────────┬───────────────────────────────────────────────────────────┘
               │ GET /api/drones (5s poll, 2s timeout)
┌──────────────▼──────────── FastAPI backend (backend/) ───────────────────┐
│  POST /api/telemetry → validated by Pydantic → in-memory store           │
│  GET /api/drones, /api/drones/{id}, /health                              │
└───────────────────────────────────────────────────────────────────────────┘
```

**Data flow & fallback:** the app polls the backend every 5 s. If the backend
is unreachable or returns nothing, the simulation engine drives everything and
the UI shows amber SIMULATED badges. If the backend responds, readings are
validated, merged onto matching drones (unknown IDs are appended as new live
drones), and the UI shows green LIVE API badges. Simulated physics never touch
live-flagged drones — their position/battery come only from backend readings.

## 3. Dashboard modules

| Page | Purpose |
|---|---|
| Dashboard | Six summary cards, fleet strip, tactical map, traffic + battery charts, latest alerts |
| Live Tracking | Drone detail panel, telemetry-focused map, fleet roster with two-way selection sync |
| Geofencing | Zone map with enable/disable, live violation status bar, route planner |
| Network Analytics | Traffic/battery stats, time-range chart (6h/12h/24h), link budget, SIMULATED dataset insights |
| Battery Monitoring | Fleet stats, 24 h battery chart, sortable per-drone pack table |
| Mission History | Filterable mission table with CSV export, patrol progress, live flight-duration timer |
| Alerts | Category/severity filters, grouped alerts, details panel, geofence deep-link to map |

## 4. Hardware and software components

- **Software:** React 18, TypeScript, Vite, Tailwind CSS, lucide-react; Vitest
  for tests; Python 3.14 + FastAPI + Pydantic + uvicorn for the backend.
- **Hardware:** none connected. The backend exists as the future bridge for
  ESP32-based telemetry ingestion (the agreed next hardware step).

## 5. GPS tracking and geofencing

Positions come from each drone's `lat`/`lon` in fleet state — map markers,
popups and cards derive from these values with no hardcoded coordinates. Live
drones receive validated backend readings; simulated drones follow waypoint
routes. Geofencing uses four zones (two keep-in, two keep-out, one disabled by
default). The shared rule module `src/sim/geofence.ts` defines violations:
inside a keep-out radius, or outside a keep-in radius; disabled zones and
invalid GPS never violate. Violations raise alerts (critical for keep-out,
warning for keep-in exits) with a 2-minute deduplication window per
drone+zone, so a continuous breach doesn't spam duplicates.

## 6. Network Analytics

Fleet stats (uplink, downlink, connected nodes, latency), a time-range traffic
chart, per-node link budget, and the SIMULATED sample-data panel
(`DatasetInsights`) demonstrating: threshold-based coverage-gap identification
(RSSI ≤ −80 dBm or unavailable), a documented logistic RSSI→availability
curve, per-drone median-deviation anomaly detection (≥12 dBm), and spatial
clustering of gap locations. All outputs are deterministic rules with printed
thresholds — see the AI proposal for what becomes model-based later.

## 7. AI-based analysis proposal (summary)

Recommended path: logistic regression first (explainable link-availability),
Random Forest for classification once data accumulates, Holt-Winters/SARIMA
for traffic forecasting, kriging for coverage maps. Full document:
`docs/AI_NETWORK_ANALYSIS_PROPOSAL.md`. **No trained model exists**; the demo
analytics are rule-based and labelled as such in the UI.

## 8. Dataset structure

All in `public/data/`, CSV with `#` comment headers marked SIMULATED DATA:

| File | Records | Key fields |
|---|---|---|
| network_coverage.csv | 288 | drone_id, lat/lon, rssi_dbm, network_available, network_provider, network_type, timestamp |
| network_traffic.csv | 288 | drone_id, tx_kb, rx_kb, packets, timestamp |
| hourly_usage.csv | 48 | hour_utc, total_tx_kb, total_rx_kb, active_drones |
| coverage_gaps.csv | 10 | drone_id, lat/lon, rssi_dbm, provider, type, reason, timestamp |

Regenerate with `node scripts/generate-datasets.mjs` (deterministic seed).
Loader: `src/analytics/loadDatasets.ts` skips `#` lines, counts malformed rows,
and excludes invalid records instead of crashing.

## 9. API communication

`VITE_API_URL` (default `http://localhost:8000`). `fetchDroneReadings` applies
a 2-second timeout; validation rejects out-of-range coordinates/battery,
unknown statuses and future timestamps. Run locally:
`cd backend && source .venv/bin/activate && uvicorn app.main:app --port 8000`
(docs at `/docs`). CORS is open for development only.

## 10. Testing procedures and results

Plan and case-by-case results: `docs/TEST_PLAN.md` and `docs/TEST_REPORT.md`.
37 executed cases — 30 automated (Vitest) + 6 backend (curl) + build/typecheck
— all passing after 3 recorded bugs were found and fixed (inverted logistic
curve; false keep-in violations; a clustering seed bug). Automated checks:
`npm run test`, `npm run typecheck`, `npm run build`. UI interaction checks
remain a manual checklist (documented in the test report) — they require a
browser and are not claimed as executed.

## 11. Current limitations

- No hardware connected; live mode is exercised only via API tests.
- Everything in-memory: alerts, telemetry and mission state reset on reload.
- Backend store is per-process; no persistence/database by design (free tier).
- Sample datasets are simulated and 48 h — too small for real training.
- Alert sources cover geofence/battery/seed events; GPS & System categories
  populate only when such messages are produced.
- CORS open; not hardened for public deployment.

## 12. Future improvements

Host the FastAPI backend on a free tier (e.g. Render) so live mode works
without a local machine; add RSSI/availability fields to the telemetry model
(Stage 2 AI data collection); persistence for alerts and missions; ESP32
telemetry ingestion; tighten CORS; replace custom map rendering with map tiles
when scaling; fleet-configuration UI for the hard-coded 6-drone roster.
