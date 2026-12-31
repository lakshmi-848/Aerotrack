import threading
from typing import Dict, List

from .models import TelemetryRecord


class TelemetryStore:
    """Temporary in-memory storage. Data is lost when the server restarts."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._latest: Dict[str, TelemetryRecord] = {}

    def save(self, record: TelemetryRecord) -> None:
        with self._lock:
            self._latest[record.drone_id] = record

    def list_latest(self) -> List[TelemetryRecord]:
        with self._lock:
            return sorted(self._latest.values(), key=lambda r: r.drone_id)

    def get(self, drone_id: str) -> TelemetryRecord | None:
        with self._lock:
            return self._latest.get(drone_id.upper())

    def count(self) -> int:
        with self._lock:
            return len(self._latest)


store = TelemetryStore()
