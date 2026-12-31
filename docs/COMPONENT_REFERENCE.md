# AeroTrack — UI Component Reference (Task 12, part A7)

Purpose and functionality of each reusable UI component.

## Layout & shell

| Component | File | Purpose |
|---|---|---|
| `App` | `src/App.tsx` | Owns fleet state, 1 s simulation tick, 5 s backend polling with fallback, view routing, header badges, footer data-source honesty text. |
| `Sidebar` | `src/components/Sidebar.tsx` | Navigation for all 7 pages, unread-alert badge, mobile drawer, Simulation Mode notice. |
| `DataBadge` | `src/data/DataSourceContext.tsx` | Green pulsing LIVE API badge vs amber SIMULATED badge; driven by context, not props, so any component can show the true source. |

## Map & tracking

| Component | File | Purpose |
|---|---|---|
| `DroneMap` | `src/components/DroneMap.tsx` | Tactical map: markers from real lat/lon, flight trails, dashed routes, selection ring, zone circles, HOME marker, cursor coordinates, marker popups, route-planning clicks, zone toggles. |
| `DronePopup` | inside `DroneMap.tsx` | Per-marker card: ID, status, GPS, altitude, speed, heading, battery bar, flight time, area covered; flips side near map edges. |
| `DroneDetailPanel` | `src/components/DroneDetailPanel.tsx` | Selected-drone panel at the top of Live Tracking: identity + status chip, GPS card (lat/lon/sats), altitude/speed/heading cards with units, battery card with low-battery colouring, secondary readouts, N/A for missing data, live/sim badge per drone. |
| `SummaryCards` / `FleetStrip` | `src/components/SummaryCards.tsx` | Dashboard overview cards keyed to the selected drone; clickable fleet strip. |

## Views

| View | File | Purpose |
|---|---|---|
| `TrackingView` | `src/views/TrackingView.tsx` | Live Tracking page: detail panel + map + fleet roster with two-way selection; footer shows exact live/sim aircraft counts. |
| `GeofencingView` | `src/views/GeofencingView.tsx` | Zone status bar (live violation state from the shared rule module), map, route planner controls, per-zone cards with enable/disable. |
| `AlertsView` | `src/views/AlertsView.tsx` | Summary cards, category+severity+unacked filters, grouped alert cards with NEW indicators, details panel with geofence deep info and "view on map", individual + group + acknowledge-all. |
| `MissionsView` | `src/views/MissionsView.tsx` | Mission table: filters, CSV export, patrol-progress bars, live flight-duration timer for active missions, details panel. |
| `NetworkView` | `src/views/NetworkView.tsx` | Network stats, time-range filter that re-slices the chart via a render callback, link budget, mesh summary; hosts `DatasetInsights`. |
| `BatteryView` | `src/views/BatteryView.tsx` | Fleet battery stats, 24 h chart, sortable pack table with per-drone temps. |

## Charts & analytics

| Component | File | Purpose |
|---|---|---|
| `TrafficChart` | `src/components/TrafficChart.tsx` | Hourly TX/RX bars with hover tooltips. |
| `BatteryChart` | `src/components/BatteryChart.tsx` | 24 h fleet battery line/bars. |
| `DatasetInsights` | `src/components/DatasetInsights.tsx` | Loads the SIMULATED CSV datasets; shows strong-signal %, gap list with reasons and availability probability, anomaly count, gap clusters; empty-state and malformed-row notes; explicitly labelled "no AI model". |
| analytics functions | `src/analytics/network.ts` | Pure, unit-tested: stats, signal classification, gap detection, logistic availability, anomaly detection, spatial clustering, hourly bucketing. |

## Shared UI primitives

| Component | File | Purpose |
|---|---|---|
| `StatusChip` | `src/components/ui.tsx` | Pulsing status badge (Active/Returning/Charging/Standby/Paused) with per-status colours. |
| `BatteryBar` | `src/components/ui.tsx` | Colour-coded progress bar (green ≥60%, amber ≥30%, red below). |
| `SignalBars` | `src/components/ui.tsx` | 5-bar signal-strength glyph. |

## Simulation & data layer (not UI, but feeding it)

| Module | File | Purpose |
|---|---|---|
| `makeFleet` / `tickFleet` | `src/sim/engine.ts` | Fleet bootstrap and 1 s physics: waypoint flight, battery drain/charge, phase cycles, breach evaluation via the geofence rule module, alert generation with dedup, traffic/battery sampling. |
| `evaluateZones` / `hasValidGps` | `src/sim/geofence.ts` | The single source of truth for violation semantics (keep-out inside / keep-in outside; invalid GPS never violates). |
| `mergeLiveDrones` / `applyReading` | `src/data/merge.ts` | Overlays validated backend readings onto the fleet; appends unknown live drones; trails grow only on real movement. |
| `fetchDroneReadings` | `src/data/api.ts` | Timed, validated fetch of `/api/drones`. |
