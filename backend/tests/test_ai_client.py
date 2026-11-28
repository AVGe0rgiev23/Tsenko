import json
import unittest
from types import SimpleNamespace

import anthropic
import httpx

from backend.app.services.ai_client import AIUnavailable, AnthropicAIClient, FakeAIClient, make_ai_client, parse_json_reply
from backend.app.services.receipt_prompt import RECEIPT_SCHEMA


class FakeMessages:
    def __init__(self, reply=None, error=None, stop_reason="end_turn"):
        self.reply, self.error, self.stop_reason, self.kwargs = reply, error, stop_reason, None

    def create(self, **kwargs):
        self.kwargs = kwargs
        if self.error:
            raise self.error
        return SimpleNamespace(stop_reason=self.stop_reason,
                               content=[SimpleNamespace(type="text", text=self.reply)])


def client_with(messages):
    c = AnthropicAIClient(api_key="test-key", model="claude-opus-5-5")
    c._client = SimpleNamespace(beta=SimpleNamespace(messages=messages))
    return c


class AnthropicClientTest(unittest.TestCase):
    def test_receipt_request_shape(self):
        msgs = FakeMessages(reply='{"lines": []}')
        out = client_with(msgs).transcribe_receipt(b"\xff\xd8\xff", "image/jpeg")
        self.assertEqual(json.loads(out), {"lines": []})
        k = msgs.kwargs
        self.assertEqual(k["model"], "claude-opus-5-5")
        self.assertEqual(k["fallbacks"], "default")
        self.assertIn("server-side-fallback-2026-07-01", k["betas"])
        self.assertEqual(k["output_config"]["format"]["schema"], RECEIPT_SCHEMA)
        image, text = k["messages"][0]["content"]
        self.assertEqual(image["source"]["media_type"], "image/jpeg")
        self.assertEqual(text["type"], "text")
        self.assertNotIn("thinking", k)

    def test_network_errors_become_unavailable(self):
        req = httpx.Request("POST", "https://api.anthropic.com/v1/messages")
        msgs = FakeMessages(error=anthropic.APIConnectionError(request=req))
        with self.assertRaises(AIUnavailable):
            client_with(msgs).transcribe_receipt(b"x", "image/jpeg")

    def test_refusal_is_unreadable_not_crash(self):
        msgs = FakeMessages(reply="", stop_reason="refusal")
        with self.assertRaises(ValueError):
            client_with(msgs).transcribe_receipt(b"x", "image/jpeg")


class FactoryTest(unittest.TestCase):
    def test_no_provider_means_no_ai(self):
        self.assertIsInstance(make_ai_client("", "", "", ""), FakeAIClient)

    def test_anthropic_defaults(self):
        c = make_ai_client("anthropic", "k", "", "")
        self.assertEqual((c.model, c.effort), ("claude-opus-5-5", "medium"))


class ParseReplyTest(unittest.TestCase):
    def test_fenced_and_plain(self):
        self.assertEqual(parse_json_reply('```json\n{"a": 1}\n```'), {"a": 1})
        self.assertEqual(parse_json_reply('{"a": 1}'), {"a": 1})
        with self.assertRaises(ValueError):
            parse_json_reply("no json here")


if __name__ == "__main__":
    unittest.main()
