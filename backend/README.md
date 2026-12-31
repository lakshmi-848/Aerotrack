# AeroTrack Backend (FastAPI)

A small, separate backend foundation for future real drone telemetry.
It does **not** connect to any hardware and does **not** touch the frontend
simulation, which keeps working exactly as before.

All submitted telemetry is kept **in memory only** — it disappears when the
server stops. Nothing is persisted and nothing is treated as real data.

## Run it

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API is then at http://localhost:8000

## Test it

Health check:

```bash
curl http://localhost:8000/health
```

Submit telemetry (note the JSON uses camelCase `droneId`):

```bash
curl -X POST http://localhost:8000/api/telemetry \
  -H "Content-Type: application/json" \
  -d '{"droneId":"AERO-01","latitude":36.815,"longitude":-122.2,"battery":87.5,"status":"active"}'
```

Read all latest drone readings:

```bash
curl http://localhost:8000/api/drones
```

Read one drone (404 if never seen):

```bash
curl http://localhost:8000/api/drones/AERO-01
```

Invalid input is rejected with a clear error, e.g. battery 150 or latitude 999:

```bash
curl -X POST http://localhost:8000/api/telemetry \
  -H "Content-Type: application/json" \
  -d '{"droneId":"AERO-01","latitude":999,"longitude":-122.2,"battery":150,"status":"active"}'
```

Interactive docs are also available at http://localhost:8000/docs

## Endpoints

| Method | Path                  | Purpose                                   |
|--------|-----------------------|-------------------------------------------|
| GET    | /health               | Service health check                      |
| GET    | /api/drones           | Latest telemetry for every known drone    |
| GET    | /api/drones/{id}      | Latest telemetry for one drone            |
| POST   | /api/telemetry        | Submit a telemetry reading (validated)    |

## Telemetry model

```json
{
  "droneId": "AERO-01",       // 3-32 chars, letters/digits/hyphens
  "latitude": 36.815,          // -90 .. 90
  "longitude": -122.2,         // -180 .. 180
  "battery": 87.5,             // 0 .. 100 (percent)
  "status": "active",          // active | returning | charging | standby | paused
  "timestamp": "2026-12-27T12:00:00Z"  // optional; defaults to server time, future rejected
}
```

## Data files

- `app/main.py` — endpoints and error handling
- `app/models.py` — telemetry data model and validation rules
- `app/storage.py` — thread-safe in-memory store (temporary by design)

## Future integration notes

The React frontend currently generates its own simulated data in the browser
and is not wired to this API. When real hardware arrives, the plan is to have
an ESP32 POST readings to `/api/telemetry`, and give the frontend a small data
source that reads `GET /api/drones` instead of ticking the simulator.
