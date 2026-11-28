from datetime import date

import duckdb

from data.database import DATABASE_PATH


def _query(sql: str, parameters=()) -> list[dict]:
    if not DATABASE_PATH.is_file():
        return []
    with duckdb.connect(str(DATABASE_PATH), read_only=True, config={"threads": 4}) as connection:
        result = connection.execute(sql, parameters)
        columns = [column[0] for column in result.description]
        return [dict(zip(columns, row)) for row in result.fetchall()]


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
