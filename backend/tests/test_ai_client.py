import json
import unittest

import httpx

from backend.app.services.ai_client import (
    DEFAULT_GEMINI_MODEL,
    AIUnavailable,
    FakeAIClient,
    GeminiAIClient,
    make_ai_client,
    parse_json_reply,
)


def gemini_with(handler):
    http = httpx.Client(transport=httpx.MockTransport(handler))
    return GeminiAIClient(api_key="test-key", model="gemini-test", http=http)


def reply(text, finish="STOP"):
    return httpx.Response(200, json={"candidates": [{"finishReason": finish, "content": {"parts": [{"text": text}]}}]})


class GeminiClientTest(unittest.TestCase):
    def test_receipt_request_shape(self):
        seen = {}

        def handler(request):
            seen["url"] = str(request.url)
            seen["key"] = request.headers.get("x-goog-api-key")
            seen["body"] = json.loads(request.content)
            return reply('{"lines": []}')

        out = gemini_with(handler).transcribe_receipt(b"\xff\xd8\xff", "image/jpeg")
        self.assertEqual(json.loads(out), {"lines": []})
        self.assertTrue(seen["url"].endswith("/models/gemini-test:generateContent"))
        self.assertEqual(seen["key"], "test-key")
        self.assertNotIn("test-key", seen["url"])  # key never in the URL (logs)
        image, text = seen["body"]["contents"][0]["parts"]
        self.assertEqual(image["inline_data"]["mime_type"], "image/jpeg")
        self.assertIn("JSON", text["text"])
        self.assertEqual(seen["body"]["generationConfig"]["responseMimeType"], "application/json")

    def test_busy_model_falls_back_to_the_next(self):
        tried = []

        def handler(request):
            model = request.url.path.split("/models/")[1].split(":")[0]
            tried.append(model)
            return httpx.Response(503, json={}) if model == "first" else reply('{"ok": true}')

        c = GeminiAIClient(api_key="k", model="first,second", http=httpx.Client(transport=httpx.MockTransport(handler)))
        self.assertEqual(json.loads(c.choose_match("q")), {"ok": True})
        self.assertEqual(tried, ["first", "second"])

    def test_bad_key_does_not_try_other_models(self):
        tried = []

        def handler(request):
            tried.append(1)
            return httpx.Response(403, json={})

        c = GeminiAIClient(api_key="k", model="a,b", http=httpx.Client(transport=httpx.MockTransport(handler)))
        with self.assertRaises(AIUnavailable):
            c.choose_match("q")
        self.assertEqual(len(tried), 1)

    def test_quota_and_server_errors_become_unavailable(self):
        for status in (429, 500, 403):
            with self.subTest(status=status), self.assertRaises(AIUnavailable):
                gemini_with(lambda r: httpx.Response(status, json={})).transcribe_receipt(b"x", "image/jpeg")

    def test_network_error_becomes_unavailable(self):
        def handler(request):
            raise httpx.ConnectError("down", request=request)

        with self.assertRaises(AIUnavailable):
            gemini_with(handler).transcribe_receipt(b"x", "image/jpeg")

    def test_blocked_or_cut_reply_is_unreadable(self):
        with self.assertRaises(ValueError):
            gemini_with(lambda r: reply("", finish="SAFETY")).transcribe_receipt(b"x", "image/jpeg")
        with self.assertRaises(ValueError):
            gemini_with(lambda r: httpx.Response(200, json={"candidates": []})).choose_match("q")

    def test_missing_key_is_unavailable_without_a_request(self):
        c = GeminiAIClient(api_key="", model="m", http=httpx.Client(transport=httpx.MockTransport(lambda r: 1 / 0)))
        with self.assertRaises(AIUnavailable):
            c.choose_match("q")


class FactoryTest(unittest.TestCase):
    def test_no_provider_means_no_ai(self):
        self.assertIsInstance(make_ai_client("", "", ""), FakeAIClient)

    def test_gemini_default_model(self):
        c = make_ai_client("gemini", "k", "")
        self.assertIsInstance(c, GeminiAIClient)
        self.assertEqual(",".join(c.models), DEFAULT_GEMINI_MODEL)
        self.assertEqual(c.model, "gemini-3.1-flash-lite")


class ParseReplyTest(unittest.TestCase):
    def test_fenced_and_plain(self):
        self.assertEqual(parse_json_reply('```json\n{"a": 1}\n```'), {"a": 1})
        self.assertEqual(parse_json_reply('{"a": 1}'), {"a": 1})
        with self.assertRaises(ValueError):
            parse_json_reply("no json here")


if __name__ == "__main__":
    unittest.main()
