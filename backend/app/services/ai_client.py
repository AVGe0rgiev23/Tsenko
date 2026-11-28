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

    def __init__(self, api_key: str, model: str, timeout_s: float = 45.0, http: httpx.Client | None = None):
        self.api_key = api_key
        self.model = model
        self._http = http or httpx.Client(timeout=timeout_s)

    def _generate(self, parts: list[dict], max_tokens: int) -> str:
        if not self.api_key or not self.model:
            raise AIUnavailable("AI_API_KEY or AI_MODEL is missing")
        url = f"{self.BASE_URL}/models/{self.model}:generateContent"
        body = {
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0,
                "maxOutputTokens": max_tokens,
            },
        }
        try:
            res = self._http.post(url, json=body, headers={"x-goog-api-key": self.api_key})
        except httpx.HTTPError as exc:
            raise AIUnavailable(type(exc).__name__) from exc
        if res.status_code != 200:
            # 429 = free quota used up, 5xx = provider down, 400/403 = bad key or model.
            raise AIUnavailable(f"gemini HTTP {res.status_code}")
        data = res.json()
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


# Verify the current free model name in Google AI Studio; override with AI_MODEL.
DEFAULT_GEMINI_MODEL = "gemini-flash-latest"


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
