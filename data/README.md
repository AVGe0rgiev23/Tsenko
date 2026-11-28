# data/ — data layer

Downloads the daily kolkostruva.bg archives, parses and cleans the CSVs, and
loads them into DuckDB. Also holds the data-access functions the backend uses.

Raw archives go in `data/raw/` and are not committed.

The `categories` table loads the 101 Bulgarian names from the
[КЗП product picker](https://kolkostruva.bg/compare?city=7079) at database
initialization. Each link's `set` value is the code in `prices.category`.
The checked-in seed lets the database load the names offline.

From the repository root, install `backend/requirements.txt` and load one day:

```sh
python -m data.ingest 2026-11-27
```

Pass an inclusive end date to backfill a range, for example
`python -m data.ingest 2025-11-01 2026-11-27`. Downloads are sequential and
cached. Use `--local-only` to use the existing ZIPs and EKATTE JSON without
network access. Already loaded days are skipped. To rebuild from source, load
the archives into a new database.
The API and loader use `data/prices.duckdb` by default. Set `TSENKO_DATABASE`
for both processes to use a different path. Stop the API while running a write
against the same local DuckDB file.

The loader also creates and seeds `staple_products` from `seed_staples.sql`.
This table stores the verified product-to-retailer-code mappings used by
`GET /products` and `POST /basket`. To add it to a database with the 27 Nov
archive already loaded, run `python -m data.ingest 2026-11-27 --local-only`
with `TSENKO_DATABASE` pointing to that file. The loader seeds the table even
when the archive is already loaded, and rerunning it preserves existing rows.

The backend query functions are in `backend.app.repositories.prices`.
`GET /cities` returns a list of `{"code": "07079", "name": "Бургас"}` objects.
Pass the string EKATTE code to `find_stores` and its returned raw store
`name` to price lookups. `has_loaded_date` checks individual dates within
the loaded range. Price and audit rows include the original ZIP member and
the one-based CSV line when available.

`chain_not_reported` means a retailer was present in the immediately
preceding day's loaded archive and absent from this day's loaded archive.
Its source is this day's ZIP. Unavailable archives are not treated as days
when all retailers failed to report.

Sources: [КЗП price archives](https://kolkostruva.bg/opendata) and
[НСИ settlement classifier](https://www.nsi.bg/nrnm/ekatte/territorial-units).
