import os
from pathlib import Path

from duckdb import DuckDBPyConnection


DATA_DIR = Path(__file__).resolve().parent
DATABASE_PATH = Path(os.environ.get("TSENKO_DATABASE", DATA_DIR / "prices.duckdb"))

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
