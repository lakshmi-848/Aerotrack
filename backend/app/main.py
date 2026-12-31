from fastapi import FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from .models import TelemetryRecord, TelemetrySubmission
from .storage import store

app = FastAPI(
    title="AeroTrack Telemetry API",
    version="0.1.0",
    description="Backend foundation for future real drone telemetry. Currently stores readings in memory only.",
)

# Dev-friendly CORS so the Vite frontend could later read from this API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "aerotrack-backend",
        "drones_tracked": store.count(),
        "storage": "in-memory (temporary)",
        "telemetry_source": "none — no physical hardware connected",
    }


@app.get("/api/drones")
def list_drones() -> dict:
    records = store.list_latest()
    return {
        "count": len(records),
        "drones": [r.model_dump(by_alias=True, mode="json") for r in records],
    }


@app.get("/api/drones/{drone_id}")
def get_drone(drone_id: str) -> dict:
    record = store.get(drone_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No telemetry received for drone '{drone_id.upper()}' since server start",
        )
    return record.model_dump(by_alias=True, mode="json")


@app.post(
    "/api/telemetry",
    status_code=status.HTTP_201_CREATED,
    responses={
        400: {"description": "Malformed JSON body"},
        422: {"description": "Validation error — body contains invalid telemetry"},
    },
)
def submit_telemetry(submission: TelemetrySubmission, response: Response) -> dict:
    try:
        record = TelemetryRecord.from_submission(submission)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Telemetry record could not be built from the submitted payload",
        ) from exc
    store.save(record)
    return {
        "accepted": True,
        "drone_id": record.drone_id,
        "received_at": record.received_at.isoformat(),
        "drones_tracked": store.count(),
    }


@app.exception_handler(ValidationError)
def malformed_body(request, exc: ValidationError) -> Response:
    return Response(
        content='{"detail": "Request body is not valid JSON telemetry"}',
        status_code=400,
        media_type="application/json",
    )
