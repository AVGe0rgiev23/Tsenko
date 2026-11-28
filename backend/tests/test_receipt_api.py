import io
import unittest
from tempfile import SpooledTemporaryFile
from unittest.mock import patch

from PIL import Image

from fastapi.testclient import TestClient

from backend.app.api import receipt as receipt_api
from backend.app.api.audit import get_list_anomalies, sample_anomalies, to_audit_item
from backend.app.main import app
from backend.app.services.ai_client import FakeAIClient
from backend.app.services.match_suggest import suggest_match
from backend.app.services.image_prep import MAX_SIDE_PX, prepare_image
from backend.app.services.rate_limit import RateLimiter
from backend.app.services.receipt_check import not_compared
from backend.app.services.result_cache import ResultCache
from backend.app.services.receipt_models import MatchCandidate
from backend.app.services.receipt_reader import RAW_SCHEMA_EXAMPLE



def make_jpeg(size=(400, 800), color="white"):
    out = io.BytesIO()
    Image.new("RGB", size, color).save(out, format="JPEG")
    return out.getvalue()


JPEG = make_jpeg()
HEIC = b"\x00\x00\x00\x18ftypheic" + b"\x00" * 64
GOOD_RAW = {**RAW_SCHEMA_EXAMPLE, "unreadable": []}


def compare_one_higher(receipt):
    line = receipt.lines[0]
    return {
        "store": {"id": "k1", "chain": "Кауфланд", "name": "Кауфланд Бургас"},
        "date": receipt.date.isoformat(),
        "lines": [{
            "line_no": line.line_no, "status": "higher", "paid_cents": line.paid_cents,
            "reported_cents": 229, "product_code": "00010195", "match_level": "EXACT",
            "source_file": "Кауфланд България_131129282.csv", "source_date": "2026-11-28",
        }],
        "summary": {"checked": 1, "mismatched": 1, "difference_cents": 30, "not_found": 0},
    }


class ReceiptApiTest(unittest.TestCase):
    def setUp(self):
        self.ai = FakeAIClient(receipt=GOOD_RAW)
        app.dependency_overrides = {
            receipt_api.get_ai_client: lambda: self.ai,
            receipt_api.get_comparer: lambda: compare_one_higher,
            receipt_api.get_limiter: lambda: RateLimiter(per_minute=100, daily_cap=100),
            receipt_api.get_cache: lambda: self.cache,
            receipt_api.get_data_range: lambda: None,
        }
        self.cache = ResultCache()
        self.client = TestClient(app, raise_server_exceptions=False)

    def tearDown(self):
        app.dependency_overrides = {}

    def post(self, data=JPEG, headers=None, path="/receipt"):
        return self.client.post(path, files={"photo": ("r.jpg", data, "application/octet-stream")}, headers=headers or {})

    def test_happy_path_returns_frontend_shape_in_euros(self):
        res = self.post()
        self.assertEqual(res.status_code, 200, res.text)
        body = res.json()
        line = body["lines"][0]
        self.assertEqual(line["paid_unit_price"], 2.59)
        self.assertEqual(line["reported_price"], 2.29)
        self.assertEqual(line["difference"], 0.3)
        self.assertEqual(line["source"]["file"], "Кауфланд България_131129282.csv")
        self.assertEqual(body["summary"], {"checked": 1, "mismatched": 1, "total_difference": 0.3})
        self.assertEqual(body["needs_review"], [])

    def test_needs_review_skips_comparison(self):
        self.ai.receipt = {**GOOD_RAW, "total": "9,99"}
        body = self.post().json()
        self.assertTrue(body["needs_review"])
        self.assertEqual(body["lines"][0]["status"], "not_found")

    def test_evidence_returns_png_without_repeating_cached_ai_call(self):
        self.assertEqual(self.post().status_code, 200)
        calls = self.ai.calls
        response = self.post(path="/receipt?format=png")
        self.assertEqual(response.status_code, 200, response.text if response.is_error else "")
        self.assertEqual(response.headers["Content-Type"], "image/png")
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        with Image.open(io.BytesIO(response.content)) as card:
            self.assertEqual(card.format, "PNG")
            self.assertEqual(card.size[0], 960)
            self.assertGreater(card.size[1], 800)
        self.assertEqual(self.ai.calls, calls)

    def test_evidence_requires_a_source_backed_match(self):
        app.dependency_overrides[receipt_api.get_comparer] = lambda: not_compared
        response = self.post(path="/receipt?format=png")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"], "bad_request")

    def test_rejects_non_images_by_content(self):
        res = self.post(b"%PDF-1.4 hello")
        self.assertEqual(res.status_code, 415)
        self.assertEqual(res.json()["error"], "unsupported_photo")

    def test_heic_gets_specific_message(self):
        res = self.post(HEIC)
        self.assertEqual(res.status_code, 415)
        self.assertIn("HEIC", res.json()["message"])

    def test_too_large(self):
        for size in (10 * 1024 * 1024, 11 * 1024 * 1024):
            with self.subTest(size=size):
                response = self.post(b"\xff\xd8\xff" + b"\x00" * size)
                self.assertEqual(response.status_code, 413)
        self.assertEqual(self.ai.calls, 0)

    def test_receipt_upload_stays_in_memory(self):
        photo = JPEG + b"\x00" * (2 * 1024 * 1024)
        with patch.object(SpooledTemporaryFile, "rollover", side_effect=AssertionError("photo reached disk")):
            self.assertEqual(self.post(photo).status_code, 200)

    def test_card_like_numbers_are_not_returned_or_cached(self):
        card_like_number = "0000 0000 0000 0000"
        self.ai.receipt = {
            **GOOD_RAW,
            "lines": [{**GOOD_RAW["lines"][0], "text": f"Масло {card_like_number}"}, *GOOD_RAW["lines"][1:]],
            "unreadable": [f"Данни за плащане {card_like_number}"],
        }
        for response in (self.post(), self.post()):
            self.assertEqual(response.status_code, 200)
            self.assertNotIn(card_like_number, response.text)
            self.assertIn("[скрит номер]", response.text)
        self.assertEqual(self.ai.calls, 1)

    def test_missing_photo_is_bad_request(self):
        res = self.client.post("/receipt")
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["error"], "bad_request")

    def test_ai_unavailable(self):
        self.ai.receipt = None
        res = self.post()
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.json()["error"], "ai_unavailable")

    def test_unreadable_reply(self):
        self.ai.transcribe_receipt = lambda image, mime: "sorry, I can't read this"
        res = self.post()
        self.assertEqual(res.status_code, 422)

    def test_rate_limit_is_per_device(self):
        app.dependency_overrides[receipt_api.get_limiter] = lambda: limiter
        limiter = RateLimiter(per_minute=1, daily_cap=100)
        self.assertEqual(self.post(make_jpeg(color="red"), headers={"X-Device-Id": "a"}).status_code, 200)
        self.assertEqual(self.post(make_jpeg(color="blue"), headers={"X-Device-Id": "a"}).status_code, 429)
        self.assertEqual(self.post(make_jpeg(color="green"), headers={"X-Device-Id": "b"}).status_code, 200)

    def test_rate_limit_behind_cloudflare_uses_the_real_address(self):
        app.dependency_overrides[receipt_api.get_limiter] = lambda: limiter
        limiter = RateLimiter(per_minute=1, daily_cap=100)
        a = {"CF-Connecting-IP": "203.0.113.1"}
        b = {"CF-Connecting-IP": "203.0.113.2"}
        self.assertEqual(self.post(make_jpeg(color="red"), headers=a).status_code, 200)
        self.assertEqual(self.post(make_jpeg(color="blue"), headers=a).status_code, 429)
        self.assertEqual(self.post(make_jpeg(color="green"), headers=b).status_code, 200)

    def test_same_photo_twice_uses_the_ai_once(self):
        first, second = self.post(), self.post()
        self.assertEqual(first.json(), second.json())
        self.assertEqual(self.ai.calls, 1)

    def test_errors_are_not_cached(self):
        self.ai.receipt = None
        self.assertEqual(self.post().status_code, 503)
        self.ai.receipt = GOOD_RAW
        self.assertEqual(self.post().status_code, 200)

    def test_jpeg_header_with_garbage_body_is_rejected(self):
        res = self.post(b"\xff\xd8\xff\xe0" + b"\x00" * 64)
        self.assertEqual(res.status_code, 415)


class ImagePrepTest(unittest.TestCase):
    def test_large_photo_is_shrunk_and_exif_dropped(self):
        out = io.BytesIO()
        exif = Image.Exif()
        exif[0x010F] = "PhoneMaker"
        Image.new("RGB", (4000, 3000)).save(out, format="JPEG", exif=exif)
        data, mime = prepare_image(out.getvalue())
        with Image.open(io.BytesIO(data)) as img:
            self.assertEqual(max(img.size), MAX_SIDE_PX)
            self.assertEqual(dict(img.getexif()), {})
        self.assertEqual(mime, "image/jpeg")

    def test_png_becomes_jpeg(self):
        out = io.BytesIO()
        Image.new("RGBA", (100, 100)).save(out, format="PNG")
        self.assertEqual(prepare_image(out.getvalue())[1], "image/jpeg")


class RateLimiterTest(unittest.TestCase):
    def test_window_and_daily_cap(self):
        now = [0.0]
        rl = RateLimiter(per_minute=2, daily_cap=3, clock=lambda: now[0])
        self.assertTrue(rl.allow("x")); self.assertTrue(rl.allow("x")); self.assertFalse(rl.allow("x"))
        now[0] = 61
        self.assertTrue(rl.allow("x"))
        self.assertFalse(rl.allow("y"))  # daily cap of 3 reached


class SuggestMatchTest(unittest.TestCase):
    CANDS = [MatchCandidate(product_code="00010195", name="КРАВЕ МАСЛО PRESIDENT 125Г", category=8, price_cents=299)]

    def test_valid_code_is_returned(self):
        ai = FakeAIClient(match={"product_code": "00010195", "reason": "same brand and size", "confidence": "high"})
        self.assertEqual(suggest_match("КР.МАСЛО ПРЕЗ.125Г", self.CANDS, ai).product_code, "00010195")

    def test_invented_code_becomes_none(self):
        ai = FakeAIClient(match={"product_code": "999", "reason": "x", "confidence": "high"})
        self.assertEqual(suggest_match("X", self.CANDS, ai).confidence, "none")

    def test_broken_reply_becomes_none(self):
        ai = FakeAIClient()
        ai.choose_match = lambda prompt: "not json"
        self.assertEqual(suggest_match("X", self.CANDS, ai).confidence, "none")

    def test_no_candidates_skips_ai(self):
        ai = FakeAIClient()
        suggest_match("X", [], ai)
        self.assertEqual(ai.calls, 0)


class AuditApiTest(unittest.TestCase):
    def setUp(self):
        app.dependency_overrides = {get_list_anomalies: lambda: sample_anomalies}
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides = {}

    def test_database_row_maps_to_frontend_shape(self):
        row = {
            "date": "2026-11-27", "type": "promo_above_regular", "chain": "HIT-MAX",
            "store": "ГЛАДЕН.БГ", "product_code": "210182", "product": "КРАВЕ СИРЕНЕ САЯНА",
            "value": "6.89", "source_file": "HIT-MAX (ХИТ ХИПЕРМАРКЕТ ЕООД)_131016929.csv",
            "source_row": 42, "source_date": "2026-11-27",
        }
        item = to_audit_item(row)
        self.assertEqual(item["kind"], "promo_above_regular")
        self.assertIn("6.89", item["details"])
        self.assertEqual(item["source"], {"file": row["source_file"], "date": "2026-11-27", "row": 42})

    def test_sample_rows_and_filters(self):
        body = self.client.get("/audit").json()
        self.assertEqual(body["date"], "2026-11-27")
        self.assertEqual(len(body["items"]), 3)
        only = self.client.get("/audit", params={"kind": "zero_price"}).json()["items"]
        self.assertEqual([i["kind"] for i in only], ["zero_price"])

    def test_unknown_kind_is_bad_request(self):
        res = self.client.get("/audit", params={"kind": "fraud"})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["error"], "bad_request")

    def test_uses_injected_data_function(self):
        app.dependency_overrides[get_list_anomalies] = lambda: (lambda **kw: [])
        try:
            self.assertEqual(self.client.get("/audit").json(), {"date": None, "items": []})
        finally:
            app.dependency_overrides = {}


if __name__ == "__main__":
    unittest.main()
