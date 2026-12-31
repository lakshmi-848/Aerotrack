# AeroTrack — Demonstration Guide & Screenshot Checklist

## Screenshots (must be captured manually — no browser tool exists in this workspace)

No screenshots could be generated during development because this environment
has no browser or capture tool. Capture the following from the running preview
(`npm run dev`) and store them in `docs/screenshots/`:

| # | Shot | State to capture |
|---|---|---|
| 1 | `01-dashboard.png` | Dashboard, dark theme, map + summary cards + charts; SIMULATED badge visible |
| 2 | `02-live-tracking.png` | Live Tracking with a drone selected; detail panel, map popup open, roster highlight |
| 3 | `03-drone-detail-panel.png` | Zoom on the detail panel: GPS card, altitude/speed/heading, battery with colour bar |
| 4 | `04-geofencing.png` | Geofencing page: zone status bar, zone circles, zone cards with Enforced/Disabled chips |
| 5 | `05-alerts.png` | Alerts page: category filters, severity-coloured cards, details panel open on a geofence alert with INSIDE/OUTSIDE + "View on map" |
| 6 | `06-network-analytics.png` | Network page: time-range chart + SIMULATED sample dataset insights panel |
| 7 | `07-mission-history.png` | Mission table with progress bars and the live timer on an active mission |
| 8 | `08-live-api-mode.png` | With the local backend running: green LIVE API badge, "N drones" indicator |
| 9 | `09-mobile-layout.png` | Any page at mobile width showing stacked layout + drawer nav |

Capture at 1920×1080 (and 390×844 for #9) with the browser dev-tools device
toolbar for consistent framing.

## Working features (implemented + executed tests)

- Simulation engine, map + selection + popups + trails, detail panel, geofence
  rule engine with correct keep-in/keep-out semantics, alerts (categories,
  severity, grouping, ack/ack-all, badge sync), network analytics with the
  SIMULATED dataset panel, battery view, mission history with live timer,
  FastAPI backend with validated ingestion (all endpoint cases passed), 30
  Vitest cases passing, typecheck + production build clean.

## Simulated features (labelled as such in the UI — not hardware-integrated)

- All telemetry while no backend is running (amber SIMULATED badges).
- Sample datasets in `public/data/` (marked SIMULATED DATA in file headers).
- Rule-based analytics demonstrations (labelled "no AI model" on the page).
- Mission progress percentages, landing-time estimates, pack temperatures
  (marked "(sim)" in the UI).

## Hardware-integrated features (require the local backend + real devices)

- LIVE API mode with real coordinates (green badge) — verified via API tests,
  not yet exercised with physical drones.
- ESP32 telemetry ingestion — designed for, not connected.

## Pre-demonstration verification

Run: `npm run test` (30 pass), `npm run typecheck` (clean), `npm run build`
(success). Optionally start the backend to demo the live-mode badge flip.
