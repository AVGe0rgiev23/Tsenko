"""The only place that talks to an AI provider.

The provider is chosen in .env (AI_PROVIDER, AI_MODEL, AI_API_KEY), so the
rest of the backend never depends on a specific vendor. Until the team picks
one (issue #11), only the fake client exists; it is also used by the tests.
"""

import json
from typing import Protocol


class AIUnavailable(Exception):
    """The provider could not be reached, timed out or refused the request."""


class AIClient(Protocol):
    def transcribe_receipt(self, image: bytes, mime: str) -> str:
        """Return the model's JSON text for one receipt photo."""

    def choose_match(self, prompt: str) -> str:
        """Return the model's JSON text for one match question."""


class FakeAIClient:
    """Returns canned answers. For tests and for running without a key."""

    def __init__(self, receipt: dict | None = None, match: dict | None = None):
        self.receipt = receipt
        self.match = match or {"product_code": None, "reason": "fake client", "confidence": "none"}
        self.calls = 0

    def transcribe_receipt(self, image: bytes, mime: str) -> str:
        self.calls += 1
        if self.receipt is None:
            raise AIUnavailable("no AI provider configured")
        return json.dumps(self.receipt, ensure_ascii=False)

    def choose_match(self, prompt: str) -> str:
        self.calls += 1
        return json.dumps(self.match, ensure_ascii=False)


def parse_json_reply(text: str) -> dict:
    """Parse a model reply that should be one JSON object, tolerating ``` fences."""
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else ""
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("no JSON object in the reply")
    value = json.loads(cleaned[start : end + 1])
    if not isinstance(value, dict):
        raise ValueError("reply is not a JSON object")
    return value
