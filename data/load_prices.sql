CREATE TEMP TABLE import_rows AS
WITH raw AS (
    SELECT *
    FROM read_csv(getvariable('import_path'), header = false, auto_detect = false,
        delim = ',', quote = '"', escape = '"', columns = {
            'chain': 'VARCHAR', 'source_file': 'VARCHAR', 'source_row': 'BIGINT',
            'city_code': 'VARCHAR', 'store': 'VARCHAR', 'name': 'VARCHAR',
            'product_code': 'VARCHAR', 'raw_category': 'VARCHAR',
            'raw_regular': 'VARCHAR', 'raw_promo': 'VARCHAR'
        })
),
parsed AS (
    SELECT *,
        CASE WHEN regexp_full_match(raw_category, '[0-9]+')
             THEN try_cast(raw_category AS INTEGER) END AS category,
        try_cast(replace(raw_regular, ',', '.') AS DECIMAL(16, 6)) AS regular,
        try_cast(replace(raw_promo, ',', '.') AS DECIMAL(16, 6)) AS promo,
        CASE WHEN store IS NOT NULL AND product_code IS NOT NULL THEN
            row_number() OVER (PARTITION BY chain, store, product_code ORDER BY source_file, source_row)
        END AS duplicate_rank
    FROM raw
)
SELECT * FROM parsed;

INSERT INTO anomalies
SELECT date, anomaly.type, chain, store, product_code, name, anomaly.value, source_file, source_row
FROM import_rows CROSS JOIN import_day
CROSS JOIN LATERAL (
    VALUES
        ('zero_price', regular = 0, raw_regular),
        ('non_numeric_price', regular IS NULL OR regular < 0, raw_regular),
        ('non_numeric_price', raw_promo IS NOT NULL AND (promo IS NULL OR promo < 0), raw_promo),
        ('promo_above_regular', regular > 0 AND promo > regular, raw_promo),
        ('promo_equals_regular', regular > 0 AND promo = regular, raw_promo),
        ('duplicate_row', duplicate_rank > 1, product_code),
        ('invalid_category', category IS NULL OR category NOT BETWEEN 1 AND 101, raw_category)
) AS anomaly(type, present, value)
WHERE anomaly.present;

INSERT INTO prices
WITH valid AS (
    SELECT *,
        (regular * 1000000)::HUGEINT AS regular_units,
        (promo * 1000000)::HUGEINT AS promo_units
    FROM import_rows
    WHERE regular > 0 AND category BETWEEN 1 AND 101 AND store IS NOT NULL
      AND name IS NOT NULL AND product_code IS NOT NULL
      AND regexp_full_match(city_code, '[0-9]{1,5}')
),
cents AS (
    -- Integer half-up rounding. One lev has 1,000,000 staged units
    -- and the fixed rate is 1.95583 BGN per EUR.
    SELECT *,
        CASE WHEN converted THEN (regular_units * 20 + 195583) // 391166
             ELSE (regular_units + 5000) // 10000 END AS regular_cents,
        CASE WHEN promo > 0 THEN
            CASE WHEN converted THEN (promo_units * 20 + 195583) // 391166
                 ELSE (promo_units + 5000) // 10000 END
        END AS promo_cents
    FROM valid CROSS JOIN import_day
)
SELECT date, chain, store, product_code, lpad(city_code, 5, '0'), name, category,
       regular_cents, nullif(promo_cents, 0),
       CASE WHEN promo <= regular AND promo_cents > 0 THEN promo_cents ELSE regular_cents END,
       converted, source_file, source_row
FROM cents
WHERE regular_cents > 0
QUALIFY row_number() OVER (PARTITION BY chain, store, product_code ORDER BY source_file, source_row) = 1;

DROP TABLE import_rows;
