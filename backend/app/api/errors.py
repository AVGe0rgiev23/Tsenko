"""One error shape for every response (team doc, section 18.3).

{"error": "<code>", "message": "<Bulgarian text the app shows as it is>"}
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

MESSAGES = {
    "bad_request": "Невалидна заявка.",
    "photo_too_large": "Снимката е твърде голяма (до 10 MB).",
    "unsupported_photo": "Поддържат се само снимки JPEG, PNG или WebP.",
    "receipt_unreadable": "Бележката не може да се прочете. Снимайте отново на светло.",
    "rate_limited": "Твърде много проверки. Опитайте отново след малко.",
    "ai_unavailable": "Услугата за разчитане на бележки не е достъпна в момента. Опитайте пак.",
    "server_error": "Възникна грешка в сървъра.",
}

STATUS = {
    "bad_request": 400,
    "photo_too_large": 413,
    "unsupported_photo": 415,
    "receipt_unreadable": 422,
    "rate_limited": 429,
    "ai_unavailable": 503,
    "server_error": 500,
}


class ApiError(Exception):
    def __init__(self, code: str, message: str | None = None):
        assert code in STATUS, code
        self.code = code
        self.message = message or MESSAGES[code]


def _body(code: str, message: str) -> dict[str, str]:
    return {"error": code, "message": message}


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(_body(exc.code, exc.message), status_code=STATUS[exc.code])

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, __: RequestValidationError) -> JSONResponse:
        return JSONResponse(_body("bad_request", MESSAGES["bad_request"]), status_code=400)

    @app.exception_handler(Exception)
    async def _unexpected(_: Request, __: Exception) -> JSONResponse:
        return JSONResponse(_body("server_error", MESSAGES["server_error"]), status_code=500)
