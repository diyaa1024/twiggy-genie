"""A small in-memory rate limit."""

import time
from collections import Counter


class PerMinuteLimit:
    """Allows `limit` calls per key in each clock minute.

    The counts live in memory, so they reset on restart and are not shared between
    server processes. That is enough for one small server; Redis would be the next step.
    """

    def __init__(self, limit: int) -> None:
        self.limit = limit
        self._minute = 0
        self._counts: Counter[str] = Counter()

    def allow(self, key: str) -> bool:
        minute = int(time.time() // 60)
        if minute != self._minute:
            # Start again each minute, which also stops old keys piling up.
            self._minute = minute
            self._counts.clear()
        self._counts[key] += 1
        return self._counts[key] <= self.limit
