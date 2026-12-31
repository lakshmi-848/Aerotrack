# Project memory

## Product intent & audience

- **AeroTrack** — Drone Monitoring & Network Intelligence Platform; responsive web dashboard built for a university hackathon, evolving toward real drone telemetry integration.
- Polished simulation by default — simulated telemetry must never be presented as real; visible "SIMULATED" badge on every screen, "LIVE API" indicator when live data flows.
- Not a static mockup: navigation, charts, filters, buttons all functional; telemetry updates live.
- **FastAPI backend** exists (`backend/`) as the bridge to real telemetry; no hardware connection yet.

## Brand personality & voice

- Aerospace command-center feel: futuristic, precise, "tactical ops" aesthetic with radar/telemetry motifs.
- On-screen voice is mission-control terse (status labels, telemetry readouts), suited for hackathon judges.
- Demo/simulated data is always clearly labeled in UI copy (e.g., "simulated" footnotes, "sim" markers on derived times).

## Visual design & UX direction

- Dark navy background; cyan, electric blue, violet/purple accents; glow effects on cards, markers, and progress bars (active = glowing cyan, completed = green, aborted = red label).
- Left sidebar nav: Dashboard, Live Tracking, Geofencing, Network Analytics, Battery Monitoring, Mission History, Alerts (unread badge).
- Six summary cards: fleet status, live GPS, battery, flight duration, area covered, link quality.
- Centerpiece: interactive tactical map — animated markers, fading flight trails, dashed routes, pulsing selection ring, clickable drone selection, trail/zone toggles, live cursor coordinates.
- Live Tracking: tactical map above telemetry cards and Fleet Roster with two-way selection sync; trail/zone toggles work here.
- Marker popups: ID, status badge, GPS, altitude, speed, heading, battery bar, flight time; re-positions from live data, flips sides near map edges, closes on background click/deselect. Lives in `DroneMap.tsx` with W/H map dimensions as props.
- Charts: hourly TX/RX traffic and 24h fleet battery, hover tooltips, 6h/12h/24h range filters.
- Mission History table: filterable, CSV export, footer notes; includes "Patrol Progress" column (progress bar + % by status) and a live Flight Duration display (pulsing cyan HH:MM:SS timer for Active, frozen duration for Completed/Aborted, "Waiting to start" for Scheduled); Start column labeled "Takeoff" with seconds-level timestamps.

## Decisions, constraints & rationale

- Stack: **React + TypeScript + Vite**, Tailwind CSS, lucide-react icons (per `.bolt/prompt`).
- Simulation engine in `src/sim/` (`types.ts`, `geo.ts`, `engine.ts`, 1s-tick): 6 drones (AERO-01…06) on waypoint routes, battery drain, packets, return-to-home, recharge, takeoff. Simulation is the fallback — never remove or alter it.
- App state flows from single shared React state updated by a `useEffect` timer; "Pause sim" stops the timer; all UI derives from that state.
- Alerts derive from simulation state (geofence intrusions, low battery); acknowledging updates the sidebar badge.
- Geofencing: keep-in/keep-out zones with toggles; route-planning mode clicks waypoints onto the map. Battery view sortable pack table; production build verified passing.
- Marker positions derive directly from each drone's `lat`/`lon` in fleet state — **no hardcoded coordinates** in map code.
- **Live/sim jitter fix (in `src/sim/engine.ts`):** simulation physics skipped for live-API-flagged drones; their position/battery/status come only from backend readings; trails grow only on real position changes. Simulated drones unaffected.
- **Backend (separate `backend/`, Python FastAPI):**
  - Endpoints: `GET /health`, `GET /api/drones`, `GET /api/drones/{id}` (clear 404), `POST /api/telemetry`.
  - Pydantic telemetry model: drone ID, lat, lon, battery %, flight status, timestamp; accepts camelCase (`droneId`); validation errors → plain 400 naming the field.
  - Thread-safe **in-memory store** of latest reading per drone — temporary, lost on restart; no database, no paid services, no AWS.
  - CORS allows any origin (dev only; tighten for public deployment). Run via venv + `uvicorn app.main:app --port 8000`; docs at `/docs`.
- **Bolt environment constraint (verified):** backend can't run persistently in the Bolt workspace; user runs it locally; browser preview reaches `http://localhost:8000`.
- No persistence on either side; no paid services, no AWS, no hardware connection.
- **Mission History Patrol Progress (in `src/views/MissionsView.tsx` only):** mission data has no progress field, so active missions show a deterministic demo percentage seeded from mission ID (stable across re-renders, no flicker); completed = 100% green bar, scheduled = 0% empty bar, aborted = red "Aborted" label. Single helper function is the sole reader of progress data — swap point for real progress later.
- **Live Flight Duration timer (in `src/views/MissionsView.tsx` only):** built entirely from stored mission fields — Active missions tick every second (1s interval with cleanup) as `now − startTime` in HH:MM:SS with "Landing time: Waiting for landing"; refresh-safe since it recomputes from the stored timestamp (no reset). Completed shows recorded `durationS` plus landing time derived as takeoff + duration; Aborted freezes at duration until abort. All derived times carry "sim" labels; footer notes flight times are simulated. No backend or other-page changes.
- User prefers minimal-change edits scoped to a single view file when possible.

## Open questions & assumptions

- Backend/frontend integration implemented (data-source layer with `VITE_API_URL`, default `http://localhost:8000`, auto-fallback to simulation; LIVE API indicator). User has not yet confirmed it works end-to-end with their local backend.
- Optional future: host FastAPI on a free tier (e.g. Render) so the dashboard works without the user's laptop.
- Real telemetry ingestion (ESP32 → `/api/telemetry`) is the agreed next step; hardware not yet connected.
- Persistence choice for backend not made; in-memory store is temporary.
- Auth, multi-user, backend security not addressed; tighten CORS for any public deployment.
- Fleet size (6 drones) and routes hard-coded; fleet configuration UI is a possible extension.
- Assumed 1s sim tick and ~5s poll interval are sufficient for demo realism.
- Map is custom canvas-style rendering; may need Mapbox/Leaflet when scaling to real GPS.
- Patrol Progress values and flight-duration times are simulated by design; whether real mission progress/landing timestamps will be added to the backend/API is undecided.