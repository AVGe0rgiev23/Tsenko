# backend/ — business logic layer

FastAPI app.

- `app/api/` — HTTP routes
- `app/services/` — basket, receipt check, product matching, validation
- `app/repositories/` — the only code that queries the database

## Run locally

From the repository root, with Python 3.12:

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --reload
```

`GET http://localhost:8000/health` returns `{"status":"ok"}`. Set
`CORS_ORIGINS` in the root `.env` to a JSON array of allowed frontend origins.
The defaults allow `http://localhost:3000` and `http://127.0.0.1:3000`.

## Receipt check (AI)

- `POST /receipt`: form field `photo` (JPEG, PNG or WebP, up to 10 MB), optional
  `X-Device-Id` header. Returns the `ReceiptResponse` shape plus `needs_review`.
- `POST /receipt?format=png`: send the same prepared photo and device header.
  Returns a shareable PNG with the photo, date, and source-backed comparisons.
  The app can save the PNG to its cache, pass the local file to the native
  share sheet, and remove the temporary file when sharing finishes. Prompt
  the user to check the receipt photo for personal details before sharing.
  When there are no source-backed matches, the API returns the usual JSON
  error shape with status 400. The PNG response uses `Cache-Control: no-store`.
- `GET /audit`: anomalies in the official data (`kind`, `chain`, `limit` filters).
- Set `AI_PROVIDER=gemini` and `AI_API_KEY` (free key from Google AI Studio) in the root `.env` to enable
  receipt reading; without them `POST /receipt` answers `503 ai_unavailable`.
- Try real photos (kept in the git-ignored `data/receipts/`):
  `python -m backend.scripts.try_receipt data/receipts/kaufland.jpg`
- Tests: `python -m pip install -r backend/requirements-dev.txt && python -m pytest backend`

## Live demo fallback (issue #31)

If the deployed backend or the venue network fails, run everything from a laptop:

```sh
python -m backend.scripts.serve_demo
```

It checks `data/prices.duckdb` and the AI settings, prints the
`EXPO_PUBLIC_API_URL` to put in `mobile/.env`, and serves the API on the
laptop's network. Put the phone on the same Wi-Fi or on the laptop's hotspot.
Prices, baskets and the audit work offline; only receipt reading needs the
AI service online.

## Public address with Cloudflare Tunnel (team decision, issue #30)

The backend runs on a laptop and gets a public HTTPS address through a free
Cloudflare quick tunnel, so phones reach it from any network.

1. Install `cloudflared` once:
   https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
2. Load the data (about the last 30 days) and set `AI_PROVIDER` / `AI_API_KEY` in `.env`.
3. Run `python -m backend.scripts.serve_demo --tunnel`.
4. Copy the printed `EXPO_PUBLIC_API_URL=https://....trycloudflare.com` into
   `mobile/.env` and restart `npm start`.

Keep the laptop plugged in, awake and online. The address changes every time the
tunnel restarts; do not post it publicly. Test once on the venue Wi-Fi.
