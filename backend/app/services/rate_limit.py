"""In-memory limits for the AI endpoint (team doc, section 18.4).

Per device ID, because all demo phones may share one public IP, plus a daily
cap for the whole backend, because every AI call costs money. In memory is
enough for one backend process during the hackathon.
"""

import threading
import time
from collections import defaultdict, deque
from datetime import date


class RateLimiter:
    def __init__(self, per_minute: int, daily_cap: int, clock=time.monotonic, today=date.today):
        self.per_minute = per_minute
        self.daily_cap = daily_cap
        self._clock = clock
        self._today = today
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._day = today()
        self._day_count = 0
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        with self._lock:
            now = self._clock()
            if self._today() != self._day:
                self._day, self._day_count = self._today(), 0
            if self._day_count >= self.daily_cap:
                return False
            hits = self._hits[key]
            while hits and now - hits[0] >= 60:
                hits.popleft()
            if len(hits) >= self.per_minute:
                return False
            hits.append(now)
            self._day_count += 1
            return True
