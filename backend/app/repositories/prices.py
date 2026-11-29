import threading
from datetime import date

import duckdb

from data.database import DATABASE_PATH, MOTHERDUCK_DATABASE, motherduck_token

_remote: duckdb.DuckDBPyConnection | None = None
_remote_lock = threading.Lock()


def _remote_connection() -> duckdb.DuckDBPyConnection:
    """One shared connection to MotherDuck; opening one per request takes seconds."""
    global _remote
    with _remote_lock:
        if _remote is None:
            _remote = duckdb.connect(MOTHERDUCK_DATABASE, config={"motherduck_token": motherduck_token()})
        return _remote


def _rows(result) -> list[dict]:
    columns = [column[0] for column in result.description]
    return [dict(zip(columns, row)) for row in result.fetchall()]


def _query(sql: str, parameters=()) -> list[dict]:
    if MOTHERDUCK_DATABASE:
        with _remote_connection().cursor() as cursor:
            return _rows(cursor.execute(sql, parameters))
    if not DATABASE_PATH.is_file():
        return []
    with duckdb.connect(str(DATABASE_PATH), read_only=True, config={"threads": 4}) as connection:
        return _rows(connection.execute(sql, parameters))


def list_cities() -> list[dict]:
    return _query("""
        SELECT DISTINCT city_code AS code, coalesce(settlements.name, city_code) AS name
        FROM prices LEFT JOIN settlements ON settlements.code = prices.city_code
        ORDER BY name, code
    """)


def find_stores(chain: str, city: str) -> list[dict]:
    return _query("""
        SELECT DISTINCT store AS name, chain, city_code
        FROM prices WHERE lower(chain) = lower(?) AND city_code = ?
        ORDER BY name
    """, [chain, city])


def get_store_products(chain: str, store: str, date: date | str) -> list[dict]:
    return _query("""
        SELECT product_code, name, category, regular_cents, promo_cents, effective_cents,
               source_file, date AS source_date, source_row, converted
        FROM prices WHERE lower(chain) = lower(?) AND store = ? AND date = ?
        ORDER BY product_code
    """, [chain, store, date])


def get_price(chain: str, store: str, product_code: str, date: date | str) -> dict | None:
    rows = _query("""
        SELECT product_code, name, category, regular_cents, promo_cents, effective_cents,
               source_file, date AS source_date, source_row, converted
        FROM prices WHERE lower(chain) = lower(?) AND store = ? AND date = ? AND product_code = ?
    """, [chain, store, date, product_code])
    return rows[0] if rows else None


def list_staple_products() -> list[dict]:
    return _query("""
        SELECT id, name, category, package_amount * package_count AS size, package_unit AS unit
        FROM staple_products ORDER BY display_order, id
    """)


def get_catalog_prices(city: str) -> list[dict]:
    return _query("""
        WITH catalog AS (
            SELECT staple_products.id AS product_id, category, match_level, code.chain, code.product_code
            FROM staple_products CROSS JOIN UNNEST(retailer_codes) AS mappings(code)
        ), latest AS (
            SELECT max(date) AS date FROM prices WHERE city_code = $1
        ), city_prices AS (
            SELECT prices.* FROM prices JOIN latest USING (date)
            WHERE city_code = $1 AND chain IN (SELECT chain FROM catalog)
        ), stores AS (
            SELECT DISTINCT chain, store FROM city_prices
        ), offers AS (
            SELECT city_prices.*, catalog.product_id, catalog.match_level
            FROM city_prices JOIN catalog USING (chain, product_code, category)
        )
        SELECT latest.date, coalesce(settlements.name, $1) AS city_name,
               stores.chain, stores.store, offers.product_id, offers.match_level,
               offers.regular_cents, offers.promo_cents, offers.effective_cents,
               offers.source_file, offers.source_row
        FROM latest
        LEFT JOIN settlements ON settlements.code = $1
        LEFT JOIN stores ON true
        LEFT JOIN offers USING (chain, store)
        WHERE latest.date IS NOT NULL
        ORDER BY stores.chain, stores.store, offers.product_code
    """, [city])


def list_anomalies(type: str | None = None, chain: str | None = None,
                   date: date | str | None = None) -> list[dict]:
    return _query("""
        SELECT *, date AS source_date FROM anomalies
        WHERE ($1 IS NULL OR type = $1) AND ($2 IS NULL OR lower(chain) = lower($2))
          AND ($3::DATE IS NULL OR date = $3::DATE)
        ORDER BY date DESC, chain, source_file, source_row, type
    """, [type, chain, date])


def loaded_date_range() -> tuple[date | None, date | None]:
    rows = _query("SELECT min(date) AS first_date, max(date) AS last_date FROM loaded_days")
    if not rows:
        return None, None
    return rows[0]["first_date"], rows[0]["last_date"]


def has_loaded_date(day: date | str) -> bool:
    return bool(_query("SELECT date FROM loaded_days WHERE date = ?", [day]))
