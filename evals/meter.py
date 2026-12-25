"""Counts model calls, tokens and cost, and keeps us inside the free limit."""

import asyncio
import time
from collections import Counter

from langchain_core.callbacks import BaseCallbackHandler

# US dollars per million tokens (input, output), from https://ai.google.dev/gemini-api/docs/pricing
# on 25 Dec 2026. We run on the free tier, so this is what the same calls would cost on a paid key.
PRICES = {
    "gemini-3.5-flash-lite": (0.30, 2.50),
    "gemini-3.1-flash-lite": (0.25, 1.50),
    "gemini-3.6-flash": (0.75, 3.75),
}
# The free tier allows 15 calls a minute. One turn takes up to about 6, so start a turn only
# when at most 8 were made in the last minute.
CALLS_BEFORE_WAITING = 8
MODEL_HOST = "generativelanguage.googleapis.com"


class Meter(BaseCallbackHandler):
    def __init__(self) -> None:
        self.calls: Counter[str] = Counter()
        self.failed_calls = 0
        self.input_tokens = 0
        self.output_tokens = 0
        self.cost_usd = 0.0
        self._recent: list[float] = []

    def on_llm_end(self, response, **kwargs) -> None:
        message = response.generations[0][0].message
        model = message.response_metadata.get("model_name", "unknown")
        usage = message.usage_metadata or {"input_tokens": 0, "output_tokens": 0}
        input_price, output_price = PRICES.get(model, (0, 0))
        self.calls[model] += 1
        self.input_tokens += usage["input_tokens"]
        self.output_tokens += usage["output_tokens"]
        self.cost_usd += (usage["input_tokens"] * input_price + usage["output_tokens"] * output_price) / 1e6
        self._recent.append(time.monotonic())

    def on_llm_error(self, error, **kwargs) -> None:
        self.failed_calls += 1
        self._recent.append(time.monotonic())

    def totals(self) -> dict:
        return {
            "model_calls": sum(self.calls.values()),
            "failed_model_calls": self.failed_calls,
            "input_tokens": self.input_tokens,
            "output_tokens": self.output_tokens,
            "cost_usd": self.cost_usd,
        }

    async def wait_for_internet(self) -> None:
        """Our second run marked four intents as failed because this computer went offline."""
        while True:
            try:
                await asyncio.get_running_loop().getaddrinfo(MODEL_HOST, 443)
                return
            except OSError:
                print("Offline: waiting for the connection to come back.", flush=True)
                await asyncio.sleep(10)

    async def wait_for_quota(self) -> None:
        while True:
            self._recent = [at for at in self._recent if at > time.monotonic() - 60]
            if len(self._recent) <= CALLS_BEFORE_WAITING:
                return
            await asyncio.sleep(1)
