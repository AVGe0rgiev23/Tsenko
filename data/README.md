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

## Pitch source checks

Use the [26 November 2026 archive](https://kolkostruva.bg/opendata_files/2026-11-26.zip)
for the recorded examples. Line numbers are one-based and include the CSV header.

| Figure | Archive reference |
| --- | --- |
| President butter, 125 g, €2.99 | `Кауфланд България_131129282.csv`, line 120169, ул. Транспортна 23, Burgas |
| The same butter at €4.29 and €4.34 | `Билла (Билла България ЕООД)_130007884.csv`, lines 8112 and 81064, ул. Гочо Иванов 30 and ул. Александровска 58, Burgas |
| Garnier shampoo, €2.49 regular and €3.29 reported promo | `Lilly Drogerie (Лили Дрогерие ЕООД)_201035329.csv`, line 100518, бул. Янко Комитов 4, Burgas |
| Example zero price, duplicate and invalid category | `Кауфланд България_131129282.csv`, line 34. `Хипермаркет Жанет (Жанет Свиленград ООД)_204096886.csv`, line 79. `ТЪРГОВСКА ВЕРИГА ЖАНЕТ (ЖАНЕТ ООД)_102827804.csv`, line 1830 |

The 1,098,150 total counts nonempty data records across all 63 CSVs before
cleaning. The 1,853 outlets count distinct retailer and store-name pairs.
For promotions, round both prices to euro cents and require a positive
regular price. The 168 above-regular rows cover 19 retailer/product-code
pairs and 148 retailer/store pairs. Another 6,390 records have equal prices.
The chart's 3,780 flagged records count the union of the 299 zero-price
rows, 3,318 repeat retailer/store/code rows, and 168 above-regular promotions.

For Burgas versus Sofia, take the lowest reported regular price by city,
retailer and product code, then compare codes present in both cities.
On 26 November, all 762 Lidl and 2,144 Kaufland prices matched. At Billa,
1,239 of 1,241 matched and two were higher in Burgas. These counts refer
to a single archive and the overlapping product codes.

The [27 November archive](https://kolkostruva.bg/opendata_files/2026-11-27.zip)
has 376 zero-price rows. Kaufland supplied 375. The other is in
`СИБИЕС МАРКЕТ (СИБИЕС ООД)_123587860.csv`, line 19265.
Read any live receipt figures from the actual comparison response, with its
date and official source rows.

## Shared database on MotherDuck

By default every machine has its own `data/prices.duckdb`. To share one copy
between all laptops, upload a local database to MotherDuck once:

```sh
python -m data.ingest 2026-11-15 2026-11-28        # load locally (fast)
python -m data.publish_motherduck --name tsenko    # replaces md:tsenko with a full copy
```

Then, on every machine that runs the backend, put in the root `.env`:

```
TSENKO_DATABASE=md:tsenko
MOTHERDUCK_TOKEN=<token from app.motherduck.com, Settings, Access tokens>
```

Without these two lines the backend keeps using the local file. To add new days,
load them locally and publish again. The token is a secret: never commit it.
