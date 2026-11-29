import os
from pathlib import Path

from duckdb import DuckDBPyConnection


DATA_DIR = Path(__file__).resolve().parent
ROOT_ENV = DATA_DIR.parent / ".env"


def _setting(name: str) -> str:
    """A setting from the environment, or from the repository's root .env file."""
    value = os.environ.get(name)
    if value is None and ROOT_ENV.is_file():
        for line in ROOT_ENV.read_text(encoding="utf-8").splitlines():
            key, sep, raw = line.partition("=")
            if sep and key.strip() == name:
                value = raw.strip().strip('"').strip("'")
    return value or ""


# TSENKO_DATABASE is either a local file (the default, data/prices.duckdb) or a
# shared MotherDuck database such as "md:tsenko" that every laptop can read.
_DATABASE = _setting("TSENKO_DATABASE")
MOTHERDUCK_DATABASE = _DATABASE if _DATABASE.startswith("md:") else None
DATABASE_PATH = Path(_DATABASE) if _DATABASE and not MOTHERDUCK_DATABASE else DATA_DIR / "prices.duckdb"


def motherduck_token() -> str:
    return _setting("MOTHERDUCK_TOKEN")

SCHEMA = """
CREATE TABLE IF NOT EXISTS loaded_days (date DATE PRIMARY KEY);
CREATE TABLE IF NOT EXISTS settlements (code VARCHAR PRIMARY KEY, name VARCHAR NOT NULL);
CREATE TABLE IF NOT EXISTS categories (code INTEGER PRIMARY KEY, name VARCHAR NOT NULL);
CREATE TABLE IF NOT EXISTS reports (
    date DATE, chain VARCHAR, source_file VARCHAR,
    PRIMARY KEY (date, chain, source_file)
);
CREATE TABLE IF NOT EXISTS prices (
    date DATE, chain VARCHAR, store VARCHAR, product_code VARCHAR,
    city_code VARCHAR NOT NULL, name VARCHAR NOT NULL, category INTEGER NOT NULL,
    regular_cents BIGINT NOT NULL, promo_cents BIGINT, effective_cents BIGINT NOT NULL,
    converted BOOLEAN NOT NULL, source_file VARCHAR NOT NULL, source_row BIGINT NOT NULL,
    PRIMARY KEY (date, chain, store, product_code)
);
CREATE TABLE IF NOT EXISTS anomalies (
    date DATE NOT NULL, type VARCHAR NOT NULL, chain VARCHAR NOT NULL, store VARCHAR,
    product_code VARCHAR, product VARCHAR, value VARCHAR, source_file VARCHAR, source_row BIGINT
);
"""


def initialize_database(connection: DuckDBPyConnection) -> None:
    with connection.cursor() as cursor:
        cursor.begin()
        cursor.execute(SCHEMA)
        cursor.execute((DATA_DIR / "seed_categories.sql").read_text(encoding="utf-8"))
        cursor.execute((DATA_DIR / "seed_staples.sql").read_text(encoding="utf-8"))
        cursor.commit()
