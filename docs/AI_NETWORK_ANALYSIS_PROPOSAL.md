# AeroTrack — AI-Based Network Analysis Proposal (Task 9)

**Status: research + proposal + rule-based explainable analytics only. No AI/ML model has been trained, validated or deployed in this project. Nothing in this document should be read as a claim of trained-model accuracy.**

## 1. Objective

Use the telemetry AeroTrack already collects (or simulates) to predict and explain
drone mesh-network quality: where links degrade, when traffic peaks, and where
coverage gaps will open — so operators can reroute before a link drops.

## 2. Input data (what the model would consume)

All fields already exist in the codebase or the sample datasets (`public/data/`):

| Feature | Source | Unit / type |
|---|---|---|
| GPS latitude / longitude | telemetry reading | degrees |
| RSSI | telemetry / coverage dataset | dBm (negative) |
| Timestamp | telemetry | ISO 8601 |
| Network availability | derived | boolean |
| Traffic volume TX/RX | traffic dataset | KB per interval |
| Upload/download ratio | derived TX:RX | ratio |
| Altitude, speed, heading | telemetry | m, m/s, degrees |
| Distance to nearest ground node | derived from GPS | km |

## 3. Recommended methods and why

| Method | What it would do | Why it fits AeroTrack |
|---|---|---|
| **Logistic regression** | Probability that a link is available given RSSI, distance, altitude. | Fully explainable (coefficients per feature), tiny, runs in-browser. This is the method the current rule-based panel approximates. |
| **Random Forest classifier** | Classify each link sample as strong / weak / unavailable. | Handles non-linear RSSI fades (buildings, terrain), robust to noisy sensor readings, feature-importance scores keep it explainable. |
| **Gradient-boosted regression / Random Forest regression** | Predict next-hour traffic volume per node. | Tabular time-derived features (hour, busy-hour flag, past deltas) suit tree ensembles; no deep-learning stack needed. |
| **Time-series forecasting (Holt-Winters / SARIMA; LSTM only if data grows)** | Forecast hourly fleet usage from the 48-hour `hourly_usage.csv` pattern. | Traffic shows strong daily seasonality (busy 09:00–17:00). Classical methods need little data and produce prediction intervals. LSTM is *not* recommended at the current 48-hour sample size. |
| **Spatial interpolation (kriging or IDW)** | Predict RSSI/coverage over the operating area from gap samples → coverage heat map. | Coverage is inherently spatial; kriging gives uncertainty estimates. |

Recommended first stage: logistic regression availability model + Holt-Winters
usage forecast, both wrapped as explainable outputs (coefficients / trend +
seasonal components shown in the UI).

## 4. Expected outputs

1. Per-drone link-availability probability with the features that drove it.
2. Coverage-gap heat map over the operating area (next 1–6 h).
3. Hourly fleet traffic forecast with confidence intervals.
4. Alerts raised *before* predicted drops (feeds the existing Alerts page).

## 5. Implementation stages

1. **Stage 1 (done in this codebase):** deterministic, explainable analytics —
   threshold-based coverage-gap detection, RSSI→availability logistic curve,
   traffic statistics (`src/analytics/network.ts`).
2. **Stage 2:** collect labelled data from the backend (add RSSI + availability
   to the telemetry model) and the sample datasets; train logistic regression
   offline in Python; export weights to JSON.
3. **Stage 3:** serve Stage-2 weights from an edge function / backend endpoint;
   show model version and feature weights in the UI.
4. **Stage 4:** Random Forest + time-series forecast once ≥30 days of real data
   exist; back-test with a held-out week before any accuracy claim.

## 6. Limitations (stated honestly)

- No trained model exists in this repo; Stage 1 outputs are rule-based and
  labelled as such in the UI.
- Sample datasets are SIMULATED and 48 h long — far too small to train or
  validate anything beyond the logistic curve shape.
- No real-world measurements have been collected; predictions on real hardware
  would need re-calibration of thresholds.
- Privacy: analysis uses aggregate volumes only — no packet contents, payloads
  or credentials are (or will be) collected.

## 7. Demonstration implemented (rule-based, not AI — clearly labelled)

The Network Analytics page (`src/components/DatasetInsights.tsx`) demonstrates
four of the proposed methods on the SIMULATED sample datasets, with every
threshold printed on screen:

| Proposed method | Demo implementation | Where |
|---|---|---|
| Coverage-gap identification (classification-shaped) | Threshold rule: RSSI ≤ −80 dBm or unavailable → gap with reason (`findCoverageGaps`) | Gap list + `coverage_gaps.csv` |
| Availability regression | Logistic RSSI→probability curve, formula shown (`availabilityProbability`) | Per-gap "availability p ≈" column |
| Anomaly detection | Per-drone median-deviation rule, ≥12 dBm flagged as rssi-drop/rssi-spike (`detectAnomalies`) | "Signal anomalies" stat |
| Clustering | Distance-threshold spatial grouping of gaps into ≤3 clusters (`clusterGaps`) | "Gap clusters" stat |

These are deterministic statistical rules and a documented curve — **not
trained models**. Time-series forecasting (Holt-Winters) remains proposal-only
because the 48-hour simulated history is too short for a meaningful demo. When
real data accumulates via the backend, Stage 2 replaces the fixed thresholds
and curve with fitted, validated parameters.
