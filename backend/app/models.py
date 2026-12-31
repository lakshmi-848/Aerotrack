from datetime import datetime, timezone
from enum import Enum

from pydantic import BaseModel, Field, field_validator


class FlightStatus(str, Enum):
    active = "active"
    returning = "returning"
    charging = "charging"
    standby = "standby"
    paused = "paused"


class TelemetrySubmission(BaseModel):
    drone_id: str = Field(
        ...,
        alias="droneId",
        min_length=3,
        max_length=32,
        description="Unique drone identifier, e.g. AERO-01",
    )
    latitude: float = Field(..., ge=-90, le=90, description="Latitude in decimal degrees")
    longitude: float = Field(..., ge=-180, le=180, description="Longitude in decimal degrees")
    battery: float = Field(..., ge=0, le=100, description="Battery percentage 0-100")
    status: FlightStatus = Field(..., description="Current flight status")
    timestamp: datetime | None = Field(
        default=None,
        description="ISO-8601 reading time; defaults to server time if omitted",
    )

    model_config = {"populate_by_name": True}

    @field_validator("drone_id")
    @classmethod
    def drone_id_format(cls, v: str) -> str:
        v = v.strip().upper()
        if not v.replace("-", "").isalnum():
            raise ValueError("drone_id may only contain letters, digits and hyphens")
        return v

    @field_validator("timestamp")
    @classmethod
    def reject_future_timestamp(cls, v: datetime | None) -> datetime | None:
        if v is not None and v > datetime.now(timezone.utc):
            raise ValueError("timestamp cannot be in the future")
        return v


class TelemetryRecord(TelemetrySubmission):
    received_at: datetime

    model_config = {"populate_by_name": True}

    @classmethod
    def from_submission(cls, sub: TelemetrySubmission) -> "TelemetryRecord":
        return cls(
            **sub.model_dump(by_alias=False),
            received_at=datetime.now(timezone.utc),
        )
