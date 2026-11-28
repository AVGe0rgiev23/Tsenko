"""POST /receipt (team doc, sections 17 and 18.4).

The photo is kept in memory only and dropped when the request ends.
"""

from datetime import date

from fastapi import APIRouter, Depends, Request, UploadFile

from ..services.ai_client import AIClient, AIUnavailable, FakeAIClient
from ..services.rate_limit import RateLimiter
from ..services.receipt_check import Comparer, ReceiptUnreadable, check_receipt, not_compared
from .errors import ApiError

MAX_PHOTO_BYTES = 10 * 1024 * 1024

router = APIRouter()
limiter = RateLimiter(per_minute=10, daily_cap=500)


def get_ai_client() -> AIClient:
    # Replaced by the real provider once issue #11 is decided.
    return FakeAIClient(receipt=None)


def get_comparer() -> Comparer:
    # Replaced by KBPozharliev23's compare_receipt() when it lands.
    return not_compared


def get_data_range() -> tuple[date, date] | None:
    # Replaced by RFHristova23's loaded_date_range() when it lands.
    return None


def get_limiter() -> RateLimiter:
    return limiter


def sniff_image(head: bytes) -> str | None:
    if head.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    return None


def _is_heic(head: bytes) -> bool:
    return head[4:8] == b"ftyp" and head[8:12] in (b"heic", b"heix", b"mif1", b"msf1", b"hevc")


async def _read_limited(photo: UploadFile) -> bytes:
    data = await photo.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise ApiError("photo_too_large")
    if not data:
        raise ApiError("bad_request", "Липсва снимка.")
    return data


@router.post("/receipt")
async def post_receipt(
    request: Request,
    photo: UploadFile,
    ai: AIClient = Depends(get_ai_client),
    compare: Comparer = Depends(get_comparer),
    data_range: tuple[date, date] | None = Depends(get_data_range),
    rate: RateLimiter = Depends(get_limiter),
):
    device = request.headers.get("x-device-id") or (request.client.host if request.client else "?")
    if not rate.allow(device[:64]):
        raise ApiError("rate_limited")

    image = await _read_limited(photo)
    mime = sniff_image(image[:16])
    if mime is None:
        if _is_heic(image[:16]):
            raise ApiError(
                "unsupported_photo",
                "Снимката е във формат HEIC. Изберете JPEG в настройките или снимайте отново.",
            )
        raise ApiError("unsupported_photo")

    try:
        return check_receipt(image, mime, ai, compare, data_range)
    except AIUnavailable as exc:
        raise ApiError("ai_unavailable") from exc
    except ReceiptUnreadable as exc:
        raise ApiError("receipt_unreadable") from exc
    finally:
        del image
