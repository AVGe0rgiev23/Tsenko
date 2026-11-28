"""POST /receipt (team doc, sections 17 and 18.4).

The photo is kept in memory only and dropped when the request ends.
"""

from datetime import date
from functools import lru_cache, partial
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from pydantic_settings import BaseSettings, SettingsConfigDict
from starlette.datastructures import UploadFile
from starlette.formparsers import MultiPartException, MultiPartParser

from ..repositories import prices
from ..services.ai_client import AIClient, AIUnavailable, make_ai_client
from ..services.image_prep import NotAnImage, prepare_image
from ..services.rate_limit import RateLimiter
from ..services.result_cache import ResultCache
from ..services.receipt_check import Comparer, ReceiptUnreadable, check_receipt
from ..services.receipt_compare import compare_receipt
from ..services.receipt_evidence import EvidenceUnavailable, render_evidence
from .errors import ApiError

MAX_PHOTO_BYTES = 10 * 1024 * 1024
MAX_MULTIPART_BYTES = MAX_PHOTO_BYTES + 64 * 1024

router = APIRouter()
limiter = RateLimiter(per_minute=10, daily_cap=500)
result_cache = ResultCache()


class AISettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ai_provider: str = ""
    ai_model: str = ""
    ai_api_key: str = ""


@lru_cache(maxsize=1)
def get_ai_client() -> AIClient:
    """The provider from .env (issue #11). Without one, POST /receipt answers 503."""
    s = AISettings()
    return make_ai_client(s.ai_provider.strip().lower(), s.ai_api_key, s.ai_model)


def get_comparer(ai: AIClient = Depends(get_ai_client)) -> Comparer:
    return partial(compare_receipt, ai=ai)


def get_data_range() -> tuple[date, date] | None:
    first, last = prices.loaded_date_range()
    return (first, last) if first and last else None


def get_limiter() -> RateLimiter:
    return limiter


def get_cache() -> ResultCache:
    return result_cache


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


class ReceiptFormTooLarge(MultiPartException):
    pass


class ReceiptFormParser(MultiPartParser):
    # Starlette renamed this setting in 0.46. Both names keep supported
    # versions from spooling a bounded receipt request to disk.
    max_file_size = spool_max_size = MAX_MULTIPART_BYTES + 1


async def _read_limited(request: Request) -> bytes:
    content_type = request.headers.get("content-type", "").partition(";")[0].strip().lower()
    if content_type != "multipart/form-data":
        raise ApiError("bad_request", "Липсва снимка.")

    async def limited_stream():
        size = 0
        async for chunk in request.stream():
            size += len(chunk)
            if size > MAX_MULTIPART_BYTES:
                raise ReceiptFormTooLarge("Receipt body limit exceeded")
            yield chunk

    parser = ReceiptFormParser(request.headers, limited_stream(), max_files=1, max_fields=0)
    try:
        form = await parser.parse()
    except ReceiptFormTooLarge as exc:
        raise ApiError("photo_too_large") from exc
    except MultiPartException as exc:
        raise ApiError("bad_request") from exc

    try:
        photo = form.get("photo")
        if not isinstance(photo, UploadFile):
            raise ApiError("bad_request", "Липсва снимка.")
        data = await photo.read(MAX_PHOTO_BYTES + 1)
    finally:
        await form.close()
    if len(data) > MAX_PHOTO_BYTES:
        raise ApiError("photo_too_large")
    if not data:
        raise ApiError("bad_request", "Липсва снимка.")
    return data


@router.post(
    "/receipt",
    responses={200: {"content": {"image/png": {}}}},
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {"multipart/form-data": {"schema": {
                "type": "object", "required": ["photo"],
                "properties": {"photo": {"type": "string", "format": "binary"}},
            }}},
        },
    },
)
async def post_receipt(
    request: Request,
    format: Literal["json", "png"] = "json",
    ai: AIClient = Depends(get_ai_client),
    compare: Comparer = Depends(get_comparer),
    data_range: tuple[date, date] | None = Depends(get_data_range),
    rate: RateLimiter = Depends(get_limiter),
    cache: ResultCache = Depends(get_cache),
):
    upload = await _read_limited(request)
    if sniff_image(upload[:16]) is None:
        if _is_heic(upload[:16]):
            raise ApiError(
                "unsupported_photo",
                "Снимката е във формат HEIC. Изберете JPEG в настройките или снимайте отново.",
            )
        raise ApiError("unsupported_photo")

    # The same photo again (demo re-run, double tap) costs no AI quota.
    key = cache.key(upload)
    cached = cache.get(key)
    if cached is not None and format == "json":
        return cached

    device = (
        request.headers.get("x-device-id")
        # Behind Cloudflare Tunnel every request comes from 127.0.0.1; Cloudflare
        # passes the phone's real address in this header.
        or request.headers.get("cf-connecting-ip")
        or (request.client.host if request.client else "?")
    )
    if cached is None and not rate.allow(device[:64]):
        raise ApiError("rate_limited")

    try:
        image, mime = await run_in_threadpool(prepare_image, upload)
    except NotAnImage as exc:
        raise ApiError("unsupported_photo") from exc
    finally:
        del upload

    try:
        # The AI call blocks for seconds; keep it off the event loop.
        result = cached
        if result is None:
            result = await run_in_threadpool(check_receipt, image, mime, ai, compare, data_range)
            cache.put(key, result)
        if format == "png":
            evidence = await run_in_threadpool(render_evidence, image, result)
            return Response(evidence, media_type="image/png", headers={
                "Cache-Control": "no-store",
                "Content-Disposition": 'attachment; filename="tsenko-receipt.png"',
            })
        return result
    except EvidenceUnavailable as exc:
        raise ApiError("bad_request", str(exc)) from exc
    except AIUnavailable as exc:
        raise ApiError("ai_unavailable") from exc
    except ReceiptUnreadable as exc:
        raise ApiError("receipt_unreadable") from exc
    finally:
        del image
