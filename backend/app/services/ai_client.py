"""The only place that talks to an AI provider.

The provider is chosen in .env (AI_PROVIDER, AI_MODEL, AI_API_KEY), so the
rest of the backend never depends on a specific vendor. Supported: Google
Gemini through its free API tier (AI_PROVIDER=gemini, key from Google AI Studio).
"""

import base64
import json
from typing import Protocol

import httpx


class AIUnavailable(Exception):
    """The provider could not be reached, timed out, refused or ran out of free quota."""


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


class GeminiAIClient:
    """Google Gemini over its REST API (generateContent), JSON output mode.

    The JSON shape is described in the prompt and checked by our own code
    (build_receipt, MatchSuggestion), so nothing depends on provider-specific
    schema features.
    """

    BASE_URL = "https://generativelanguage.googleapis.com/v1beta"

    # Free-tier models get "high demand" 503s; on those, the next model is tried.
    RETRY_NEXT_MODEL = {429, 500, 502, 503, 504}

    def __init__(self, api_key: str, model: str | list[str], timeout_s: float = 15.0, http: httpx.Client | None = None):
        self.api_key = api_key
        self.models = [m.strip() for m in (model.split(",") if isinstance(model, str) else model) if m.strip()]
        self._http = http or httpx.Client(timeout=timeout_s)

    @property
    def model(self) -> str:
        return self.models[0] if self.models else ""

    def _generate(self, parts: list[dict], max_tokens: int) -> str:
        if not self.api_key or not self.models:
            raise AIUnavailable("AI_API_KEY or AI_MODEL is missing")
        body = {
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0,
                "maxOutputTokens": max_tokens,
            },
        }
        failures = []
        for model in self.models:
            url = f"{self.BASE_URL}/models/{model}:generateContent"
            try:
                res = self._http.post(url, json=body, headers={"x-goog-api-key": self.api_key})
            except httpx.HTTPError as exc:
                failures.append(f"{model}: {type(exc).__name__}")
                continue
            if res.status_code in self.RETRY_NEXT_MODEL:
                failures.append(f"{model}: HTTP {res.status_code}")
                continue
            if res.status_code != 200:
                # 400/403/404: bad key or model name; another model will not help.
                raise AIUnavailable(f"gemini {model} HTTP {res.status_code}")
            return self._text(res.json())
        raise AIUnavailable("all models busy: " + "; ".join(failures))

    @staticmethod
    def _text(data: dict) -> str:
        candidates = data.get("candidates") or []
        if not candidates:
            raise ValueError("no candidates (blocked or empty reply)")
        first = candidates[0]
        if first.get("finishReason") not in (None, "STOP"):
            raise ValueError(f"model stopped: {first.get('finishReason')}")
        text = "".join(p.get("text", "") for p in first.get("content", {}).get("parts", []))
        if not text:
            raise ValueError("no text in the reply")
        return text

    def transcribe_receipt(self, image: bytes, mime: str) -> str:
        from .receipt_prompt import RECEIPT_INSTRUCTIONS

        parts = [
            {"inline_data": {"mime_type": mime, "data": base64.standard_b64encode(image).decode("ascii")}},
            {"text": RECEIPT_INSTRUCTIONS},
        ]
        return self._generate(parts, max_tokens=8192)

    def choose_match(self, prompt: str) -> str:
        return self._generate([{"text": prompt}], max_tokens=1024)


# Measured on the real Kaufland test receipt (28.11.2026): gemini-3.1-flash-lite,
# gemini-3.5-flash-lite and gemini-flash-lite-latest read 5/5 lines, the date and
# the total correctly in 2-5 s. gemini-3.5-flash was also correct but took 104 s;
# gemini-flash-latest and gemini-3.8-flash were overloaded (503); gemini-2.5-flash
# is closed to new users. Tried in order; override with AI_MODEL (comma-separated).
DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-flash-lite-latest"


def make_ai_client(provider: str, api_key: str, model: str) -> AIClient:
    """Build the client named in .env. Unknown or empty provider -> no AI (503)."""
    if provider == "gemini":
        return GeminiAIClient(api_key=api_key, model=model or DEFAULT_GEMINI_MODEL)
    return FakeAIClient(receipt=None)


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
