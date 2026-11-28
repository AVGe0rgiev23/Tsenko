"""Remember receipt results by photo fingerprint.

The same photo checked twice (a demo re-run, a double tap) returns the stored
result instead of spending free AI quota again. Only the SHA-256 of the photo
is kept, never the photo itself, and only in memory.
"""

import hashlib
import threading
from collections import OrderedDict
from typing import Any


class ResultCache:
    def __init__(self, max_items: int = 128):
        self.max_items = max_items
        self._items: OrderedDict[str, dict[str, Any]] = OrderedDict()
        self._lock = threading.Lock()

    @staticmethod
    def key(photo: bytes) -> str:
        return hashlib.sha256(photo).hexdigest()

    def get(self, key: str) -> dict[str, Any] | None:
        with self._lock:
            value = self._items.get(key)
            if value is not None:
                self._items.move_to_end(key)
            return value

    def put(self, key: str, value: dict[str, Any]) -> None:
        with self._lock:
            self._items[key] = value
            self._items.move_to_end(key)
            while len(self._items) > self.max_items:
                self._items.popitem(last=False)
