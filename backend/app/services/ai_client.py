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


class AnthropicAIClient:
    """Claude through the official Anthropic SDK (AI_PROVIDER=anthropic).

    Structured outputs force the reply into our JSON schema; the server-side
    fallback re-runs a declined request on another model instead of failing.
    """

    FALLBACK_BETA = "server-side-fallback-2026-07-01"

    def __init__(self, api_key: str | None, model: str, effort: str = "medium", timeout_s: float = 45.0):
        import anthropic  # imported here so tests and other providers don't need it

        self._anthropic = anthropic
        # An empty key lets the SDK use ANTHROPIC_API_KEY or an `ant auth login` profile.
        self._client = anthropic.Anthropic(api_key=api_key or None, timeout=timeout_s, max_retries=1)
        self.model = model
        self.effort = effort

    def _ask(self, content: list[dict], schema: dict, max_tokens: int) -> str:
        a = self._anthropic
        try:
            response = self._client.beta.messages.create(
                model=self.model,
                max_tokens=max_tokens,
                betas=[self.FALLBACK_BETA],
                fallbacks="default",
                output_config={"effort": self.effort, "format": {"type": "json_schema", "schema": schema}},
                messages=[{"role": "user", "content": content}],
            )
        except (a.APIConnectionError, a.RateLimitError, a.InternalServerError) as exc:
            raise AIUnavailable(type(exc).__name__) from exc
        except a.APIStatusError as exc:
            # Bad key, bad model name, quota: not the user's fault, report as unavailable.
            raise AIUnavailable(f"{type(exc).__name__} {exc.status_code}") from exc
        if response.stop_reason in ("refusal", "max_tokens"):
            raise ValueError(f"model stopped: {response.stop_reason}")
        text = next((b.text for b in response.content if b.type == "text"), None)
        if text is None:
            raise ValueError("no text in the reply")
        return text

    def transcribe_receipt(self, image: bytes, mime: str) -> str:
        import base64

        from .receipt_prompt import RECEIPT_INSTRUCTIONS, RECEIPT_SCHEMA

        content = [
            {"type": "image", "source": {"type": "base64", "media_type": mime,
                                         "data": base64.standard_b64encode(image).decode("ascii")}},
            {"type": "text", "text": RECEIPT_INSTRUCTIONS},
        ]
        return self._ask(content, RECEIPT_SCHEMA, max_tokens=16000)

    def choose_match(self, prompt: str) -> str:
        from .receipt_prompt import MATCH_SCHEMA

        return self._ask([{"type": "text", "text": prompt}], MATCH_SCHEMA, max_tokens=2000)


def make_ai_client(provider: str, api_key: str, model: str, effort: str) -> AIClient:
    """Build the client named in .env. Unknown or empty provider -> no AI (503)."""
    if provider == "anthropic":
        return AnthropicAIClient(api_key=api_key, model=model or "claude-opus-5-5", effort=effort or "medium")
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
