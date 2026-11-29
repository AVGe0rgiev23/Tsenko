"""Upload the local price database to MotherDuck, so every laptop shares it.

Usage (from the repository root, with MOTHERDUCK_TOKEN in .env or the environment):
    python -m data.publish_motherduck [--name tsenko] [--database data/prices.duckdb]

Load the data locally first (fast, with `python -m data.ingest ...`), then run
this once. It replaces the MotherDuck database with a full copy of the local
one. Afterwards set TSENKO_DATABASE=md:tsenko and MOTHERDUCK_TOKEN on every
machine that runs the backend; they then read the same data.
"""

import argparse
import re
import sys
import time
from pathlib import Path

import duckdb

from data.database import DATA_DIR, motherduck_token


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--name", default="tsenko")
    parser.add_argument("--database", type=Path, default=DATA_DIR / "prices.duckdb")
    args = parser.parse_args(argv)

    if not re.fullmatch(r"[a-z][a-z0-9_]{0,62}", args.name):
        parser.error("--name: lowercase letters, digits and _ only")
    if not args.database.is_file():
        parser.error(f"no local database at {args.database}: run `python -m data.ingest ...` first")
    token = motherduck_token()
    if not token:
        print("PROBLEM: MOTHERDUCK_TOKEN is not set (put it in the root .env).")
        return 1

    started = time.monotonic()
    with duckdb.connect("md:", config={"motherduck_token": token}) as md:
        md.execute(f"ATTACH '{args.database.as_posix()}' AS local_prices (READ_ONLY)")
        days = md.execute("SELECT count(*), min(date), max(date) FROM local_prices.loaded_days").fetchone()
        print(f"uploading {args.database} ({days[0]} days, {days[1]} to {days[2]}) to md:{args.name} ...", flush=True)
        md.execute(f"DROP DATABASE IF EXISTS {args.name}")
        md.execute(f"CREATE DATABASE {args.name}")
        md.execute(f"COPY FROM DATABASE local_prices TO {args.name}")
        check = md.execute(f"SELECT count(*), min(date), max(date) FROM {args.name}.loaded_days").fetchone()
    print(f"done in {time.monotonic() - started:.0f} s: md:{args.name} has {check[0]} days, {check[1]} to {check[2]}")
    print(f"On every backend machine, put in the root .env:\n    TSENKO_DATABASE=md:{args.name}\n    MOTHERDUCK_TOKEN=...")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
