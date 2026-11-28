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
