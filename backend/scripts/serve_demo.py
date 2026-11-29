"""Run the backend for the live demo from this laptop.

Usage (from the repository root):
    python -m backend.scripts.serve_demo --tunnel   # public HTTPS address (team decision)
    python -m backend.scripts.serve_demo            # same Wi-Fi / hotspot only

With --tunnel it starts a Cloudflare quick tunnel (needs `cloudflared` installed)
and prints the public https://....trycloudflare.com address. Phones then reach the
backend from any network. The address changes every time the tunnel restarts.

It checks the local database and the AI settings, prints the address to put in
mobile/.env as EXPO_PUBLIC_API_URL, then serves the API on this laptop's
network so the phone can reach it. Phone and laptop must be on the same Wi-Fi
(or the phone on the laptop's hotspot). Prices, baskets and the audit come from
data/prices.duckdb only; only receipt reading needs the AI service online.
"""

import argparse
import re
import shutil
import socket
import subprocess
import sys
import threading
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

from backend.app.repositories import prices
from data.database import DATABASE_PATH, MOTHERDUCK_DATABASE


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
    if MOTHERDUCK_DATABASE:
        first, last = prices.loaded_date_range()
        print(f"database: MotherDuck {MOTHERDUCK_DATABASE} — days {first} to {last}")
    elif not DATABASE_PATH.is_file():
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


_TUNNEL_URL = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")


def start_tunnel(port: int) -> subprocess.Popen | None:
    """Start a Cloudflare quick tunnel to this port and print its public URL."""
    exe = shutil.which("cloudflared")
    if exe is None:
        print("PROBLEM: `cloudflared` is not installed. Install it from "
              "https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/")
        return None
    proc = subprocess.Popen(
        [exe, "tunnel", "--no-autoupdate", "--url", f"http://localhost:{port}"],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )

    def watch() -> None:
        shown = False
        for line in proc.stdout:  # cloudflared logs the address once it is ready
            m = _TUNNEL_URL.search(line)
            if m and not shown:
                shown = True
                show_url(m.group(0), public=True)

    threading.Thread(target=watch, daemon=True).start()
    return proc


def show_url(url: str, public: bool) -> None:
    print("\n" + "=" * 70)
    print("Put this in mobile/.env, then restart `npm start`:")
    print(f"    EXPO_PUBLIC_API_URL={url}")
    print(f"Check from the phone's browser: {url}/health")
    if public:
        print("Public address: anyone with it can use the API. Do not post it publicly.")
        print("It changes every time the tunnel restarts.")
    print("=" * 70 + "\n", flush=True)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--tunnel", action="store_true", help="also open a public Cloudflare quick tunnel")
    args = parser.parse_args(argv)

    problems = check()
    for p in problems:
        print("PROBLEM:", p)
    if problems:
        return 1

    tunnel = None
    if args.tunnel:
        tunnel = start_tunnel(args.port)
        if tunnel is None:
            return 1
        print("Starting the Cloudflare tunnel; the public address appears below in a few seconds.")
    else:
        show_url(f"http://{lan_ip()}:{args.port}", public=False)

    import uvicorn

    # 0.0.0.0 = reachable from the phone on the same network, not only from this laptop.
    try:
        uvicorn.run("backend.app.main:app", host="0.0.0.0", port=args.port, log_level="info")
    finally:
        if tunnel is not None:
            tunnel.terminate()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
