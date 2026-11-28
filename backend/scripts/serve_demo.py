"""Run the backend for the live demo, from this laptop, without the internet.

Usage (from the repository root):
    python -m backend.scripts.serve_demo [--port 8000]

It checks the local database and the AI settings, prints the address to put in
mobile/.env as EXPO_PUBLIC_API_URL, then serves the API on this laptop's
network so the phone can reach it. Phone and laptop must be on the same Wi-Fi
(or the phone on the laptop's hotspot). Prices, baskets and the audit come from
data/prices.duckdb only; only receipt reading needs the AI service online.
"""

import argparse
import socket
import sys
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

from backend.app.repositories import prices
from data.database import DATABASE_PATH


class _AI(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env", env_file_encoding="utf-8", extra="ignore"
    )
    ai_provider: str = ""
    ai_api_key: str = ""


def lan_ip() -> str:
    """The address other devices on this network use to reach the laptop."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            # No packet is sent: connecting a UDP socket only picks the outgoing interface.
            s.connect(("192.0.2.1", 80))
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def check() -> list[str]:
    problems = []
    if not DATABASE_PATH.is_file():
        problems.append(f"no database at {DATABASE_PATH}: run `python -m data.ingest <first-day> <last-day>` first")
    else:
        first, last = prices.loaded_date_range()
        cities = len(prices.list_cities())
        print(f"database: {DATABASE_PATH} — days {first} to {last}, {cities} cities")
    ai = _AI()
    if ai.ai_provider and ai.ai_api_key:
        print(f"receipt AI: {ai.ai_provider} (needs internet for receipt reading only)")
    else:
        print("receipt AI: not configured — POST /receipt will answer 503; basket and audit still work")
    return problems


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args(argv)

    problems = check()
    for p in problems:
        print("PROBLEM:", p)
    if problems:
        return 1

    url = f"http://{lan_ip()}:{args.port}"
    print("\nPut this in mobile/.env, then restart `npm start`:")
    print(f"    EXPO_PUBLIC_API_URL={url}")
    print(f"Check from the phone's browser: {url}/health\n")

    import uvicorn

    # 0.0.0.0 = reachable from the phone on the same network, not only from this laptop.
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=args.port, log_level="info")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
