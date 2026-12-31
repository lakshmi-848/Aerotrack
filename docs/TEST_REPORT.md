# AeroTrack — Test Report (Task 11)

Every row below records an **actually executed** run. Automated cases were run
with `npm run test` (Vitest) and the backend cases with `curl` against a live
uvicorn server on 2026-12-31. UI-only checks are marked MANUAL and are *not*
claimed as passed — see the checklist at the end.

| ID | Feature tested | Expected result | Actual result | Status | Bug/issue found | Fix applied |
|---|---|---|---|---|---|---|
| TC-01 | Analytics: valid record accepted | `isValidRecord` true | true | PASS | — | — |
| TC-02 | Analytics: lat 95 / lon −200 rejected | false | false | PASS | — | — |
| TC-03 | Analytics: NaN coord rejected | false | false | PASS | — | — |
| TC-04 | Analytics: invalid timestamp rejected | false | false | PASS | — | — |
| TC-05 | Analytics: empty traffic stats | zeros, no crash | zeros | PASS | — | — |
| TC-06 | Analytics: known traffic means/peaks | exact values | exact | PASS | — | — |
| TC-07 | Signal classification thresholds | strong/weak/unavailable split | correct split | PASS | — | — |
| TC-08 | Empty signal dataset | zeros | zeros | PASS | — | — |
| TC-09 | Coverage gaps: only weak/unavailable flagged | 3 of 4 flagged | 3 flagged, reasons correct | PASS | — | — |
| TC-10 | Gap records retain drone ID + coords | preserved | preserved | PASS | — | — |
| TC-11 | Healthy dataset → zero gaps | 0 | 0 | PASS | — | — |
| TC-12 | Availability curve −50 dBm high / −100 low | >0.95 / <0.05 | 0.0002 / 0.83 | FAIL→PASS | Logistic formula was inverted (strong signal → low probability) | Corrected to `1/(1+exp(−(rssi+88)/4))`; retested |
| TC-13 | NaN RSSI → probability 0 | 0 | 0 | PASS | — | — |
| TC-14 | Hourly bucketing skips invalid rows, missing bytes = 0 | 2 buckets, zeros | as expected | PASS | — | — |
| TC-15 | Dataset: coverage schema + coordinate range | valid, inside map | 288 rows valid | PASS | — | — |
| TC-16 | Dataset contains strong/weak/unavailable | all present | present | PASS | — | — |
| TC-17 | Gap list matches threshold rules | exact match | equal (`findCoverageGaps`) | PASS | — | — |
| TC-18 | Traffic/usage parse; totals consistent | parsed, no crash | 288/48 rows | PASS | — | — |
| TC-19 | Anomaly: sudden RSSI drop flagged | 1 rssi-drop | flagged | PASS | — | — |
| TC-20 | Anomaly: stable signal / empty input | none | none | PASS | — | — |
| TC-21 | Clustering: nearby gaps merge | 1 cluster, 2 drones | merged | FAIL→PASS | First seed logic created one cluster per gap when gaps ≤ k | Rewrote with 5 km merge threshold; retested |
| TC-22 | Clustering: far gaps split; empty input | 2 clusters / 0 | as expected | PASS | — | — |
| TC-23 | Geofence: valid GPS accepted | true | true | PASS | — | — |
| TC-24 | Geofence: NaN / 95° / (0,0) rejected | false | false | PASS | — | — |
| TC-25 | Geofence: safe keep-in entry → NO violation | 0 | 0 | FAIL→PASS | Engine flagged any drone inside ANY zone (incl. 9.5 km keep-in) as breach | New `evaluateZones` rule (keep-out: inside = violation; keep-in: outside = violation); engine rewired; retested |
| TC-26 | Geofence: keep-in exit → perimeter-exit | 1, correct kind | as expected | PASS | — | — |
| TC-27 | Geofence: keep-out entry → intrusion | 1, correct kind | as expected | PASS | — | — |
| TC-28 | Geofence: outside keep-out → no violation | 0 | 0 | PASS | — | — |
| TC-29 | Geofence: disabled zone never violates | 0 | 0 | PASS | — | — |
| TC-30 | Geofence: invalid GPS never violates | 0 | 0 | PASS | — | — |
| TC-31 | Geofence: distance sanity (~2.8 km sample) | 2600–3000 m | ~2,783 m | FAIL→PASS | First test used a sample point actually outside the zone (authoring error in the test, not the product) | Corrected sample coordinates; retested |
| B-1 | Backend: GET /health | 200 ok | `{"status":"ok"}` | PASS | — | — |
| B-2 | Backend: POST valid telemetry | accepted, stored | `accepted:true`, tracked=1 | PASS | — | — |
| B-3 | Backend: POST missing droneId | 400 naming field | 400 `Field required: droneId` | PASS | — | — |
| B-4 | Backend: POST lat 999 | 400 bounds error | 400 `≤ 90` | PASS | — | — |
| B-5 | Backend: GET unknown drone | clear 404 | clear 404 message | PASS | — | — |
| B-6 | Backend: GET /api/drones after ingest | reading visible | returned reading | PASS | — | — |

**Totals: 37 executed — 37 pass after fixes (3 bugs found and fixed, all retested).**
TypeScript typecheck: clean. Production build: success.

## MANUAL — UI checklist (not executed here; requires a browser)

These cannot be executed in this environment (no browser/screenshot tool) and
are **not** claimed as passed:

- Marker click → popup + detail panel + roster highlight update together.
- Battery card turns red with LOW flag below 30%.
- Geofencing status bar reacts to simulated boundary events.
- Network page: time-range buttons re-slice the traffic chart (6h/12h/24h);
  sample-data panel renders; empty-dataset note shows when files are missing.
- Navigation between all 7 pages; mobile/tablet stacking.
- LIVE API vs SIMULATED badges in both data-source modes (requires running the
  local backend while the preview is open).
