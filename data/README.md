# data/ — data layer

Downloads the daily kolkostruva.bg archives, parses and cleans the CSVs, and
loads them into DuckDB. Also holds the data-access functions the backend uses.

Raw archives go in `data/raw/` and are not committed.
