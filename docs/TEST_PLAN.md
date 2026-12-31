# AeroTrack — Software Test Plan (Task 11)

## Objectives

Verify that AeroTrack's dashboard features, analytics calculations, sample
datasets, and backend API behave correctly — including edge cases such as
invalid, missing, and unavailable data — and that simulated data is never
presented as live telemetry.

## Scope

- Frontend: Live Tracking, drone selection/detail panels, GPS cards, Geofencing,
  Network Analytics, charts, alerts.
- Analytics: `src/analytics/network.ts` calculations and the CSV dataset loader.
- Backend: FastAPI `backend/app` (`/health`, `/api/drones`, `/api/drones/{id}`, `/api/telemetry`).
- Out of scope: real hardware integration (none connected), load/performance testing.

## Approach

| Layer | Tool | What runs |
|---|---|---|
| Unit tests (analytics, thresholds, invalid data) | Vitest (`npm run test`) | `src/analytics/*.test.ts` |
| Dataset pipeline tests (sample CSVs, gaps, malformed rows) | Vitest | `src/analytics/datasets.test.ts` |
| Type safety | `npm run typecheck` | whole app |
| Production build | `npm run build` | whole app |
| Backend API | `curl` against running uvicorn server | success + validation + 404 cases |
| UI / maps / charts | manual browser verification checklist below | human-in-the-loop |

## Automated test cases (executed)

### Analytics unit tests — `network.test.ts` (14 cases, all PASS)

1. Valid record accepted. 2. Latitude out of range rejected. 3. Longitude out of
range rejected. 4. NaN coordinate rejected. 5. Invalid timestamp rejected.
6. Empty traffic dataset → zero stats (no crash). 7. Known traffic sample →
exact mean/peak/total. 8. Signal classification strong/weak/unavailable by
threshold. 9. Empty signal dataset → zeros. 10. Coverage gaps flagged only for
weak/unavailable records. 11. Gap records retain drone ID + coordinates.
12. All-healthy dataset → zero gaps. 13. Availability curve high at −50 dBm,
low at −100 dBm. 14. Non-finite RSSI → probability 0, hourly bucketing skips
invalid timestamps, missing byte counts treated as 0.

### Dataset pipeline tests — `datasets.test.ts` (4 cases, all PASS)

15. Coverage CSV loads with valid schema, coordinates inside the map range.
16. Dataset contains strong, weak and unavailable scenarios.
17. Gap list matches threshold rules exactly (rssi ≤ −80 dBm or unavailable).
18. Traffic and hourly usage parse; totals consistent; no crash on malformed rows.

## Backend API test cases (manual, curl)

| # | Case | Expected | Result |
|---|---|---|---|
| B1 | `GET /health` | 200 `{"status":"ok"}` | recorded in report |
| B2 | `POST /api/telemetry` valid camelCase reading | 200/201, stored | recorded in report |
| B3 | `POST /api/telemetry` missing `droneId` | 400 naming the field | recorded in report |
| B4 | `POST /api/telemetry` lat=999 | 400 (bounds validation) | recorded in report |
| B5 | `GET /api/drones/AERO-99` | 404 with clear error | recorded in report |
| B6 | `GET /api/drones` after ingest | reading visible | recorded in report |

## Manual UI checklist (human-in-the-loop, cannot be automated here)

- Drone marker click selects drone; detail panel, GPS card, roster highlight and
  map popup all update together.
- Battery card turns red with LOW flag below 30%; status badges pulse.
- Geofence zone cards show nearest-drone distance and live violation state.
- Network page loads sample dataset panel; time-range buttons still filter the
  live/sim traffic chart; empty dataset shows the empty-state note.
- LIVE API / SIMULATED badges remain accurate in both data-source modes.

## Expected results

All automated tests pass; typecheck clean; production build succeeds; backend
returns the documented status codes. Any failure is reported honestly in the
final completion report rather than suppressed.
