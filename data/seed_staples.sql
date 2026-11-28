CREATE TABLE IF NOT EXISTS staple_products (
    id VARCHAR PRIMARY KEY,
    display_order INTEGER NOT NULL,
    name VARCHAR NOT NULL,
    brand VARCHAR NOT NULL,
    category INTEGER NOT NULL,
    package_amount INTEGER NOT NULL,
    package_unit VARCHAR NOT NULL,
    package_count INTEGER NOT NULL,
    match_level VARCHAR NOT NULL,
    verification_city_code VARCHAR NOT NULL,
    source_date DATE NOT NULL,
    source_archive VARCHAR NOT NULL,
    retailer_codes STRUCT(chain VARCHAR, product_code VARCHAR, source_file VARCHAR, source_row BIGINT)[] NOT NULL
);

-- Verified against the 27 Nov KZP archive for Burgas. Each retailer code
-- identifies the same brand, category, package and product variant.
INSERT INTO staple_products BY NAME
WITH source_files(chain, filename) AS (
    VALUES
        ('Billa', 'Билла (Билла България ЕООД)_130007884.csv'),
        ('Kaufland', 'Кауфланд България_131129282.csv'),
        ('Lidl', 'Лидл България_131071587.csv')
), products(display_order, id, name, brand, category, package_amount, package_unit, package_count,
            match_level, retailers) AS (
    VALUES
        (1, 'meggle-uht-milk-32-1l', 'Прясно мляко Meggle UHT 3,2%, 1 л', 'Meggle', 6, 1000, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38904557', source_row: 7934},
            {chain: 'Kaufland', product_code: '00400141', source_row: 61271}
        ]),
        (2, 'vereya-milk-3-1l', 'Прясно мляко Верея 3%, 1 л', 'Верея', 6, 1000, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38107134', source_row: 8254},
            {chain: 'Kaufland', product_code: '00400228', source_row: 61272}
        ]),
        (3, 'olympus-yogurt-36-400g', 'Кисело мляко Olympus 3,6%, 400 г', 'Olympus', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38925286', source_row: 8103},
            {chain: 'Kaufland', product_code: '00048050', source_row: 60561}
        ]),
        (4, 'bor-chvor-yogurt-36-400g', 'Кисело мляко Бор Чвор 3,6%, 400 г', 'Бор Чвор', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38918819', source_row: 8109},
            {chain: 'Kaufland', product_code: '00400301', source_row: 61276}
        ]),
        (5, 'bor-chvor-probiotic-yogurt-36-400g', 'Кисело мляко Бор Чвор Пробиотик 3,6%, 400 г', 'Бор Чвор', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38918822', source_row: 8091},
            {chain: 'Kaufland', product_code: '00402669', source_row: 61290}
        ]),
        (6, 'vereya-yogurt-2-400g', 'Кисело мляко Верея 2%, 400 г', 'Верея', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38910375', source_row: 8111},
            {chain: 'Kaufland', product_code: '00402720', source_row: 61291}
        ]),
        (7, 'vereya-chudno-yogurt-25-400g', 'Кисело мляко Верея Чудно 2,5%, 400 г', 'Верея', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38936771', source_row: 8114},
            {chain: 'Kaufland', product_code: '00085657', source_row: 60892}
        ]),
        (8, 'sayana-pdo-cheese-700g', 'Краве сирене Саяна ЗНП, 700 г', 'Саяна', 9, 700, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38954428', source_row: 8163},
            {chain: 'Kaufland', product_code: '20834789', source_row: 62213},
            {chain: 'Lidl', product_code: '7210152', source_row: 8295}
        ]),
        (9, 'bor-chvor-lactose-free-kashkaval-200g', 'Краве кашкавал Бор Чвор без лактоза, 200 г', 'Бор Чвор', 11, 200, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932262', source_row: 8043},
            {chain: 'Kaufland', product_code: '00067239', source_row: 60728}
        ]),
        (10, 'president-butter-125g', 'Краве масло Président, 125 г', 'Président', 12, 125, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38105295', source_row: 8136},
            {chain: 'Kaufland', product_code: '00600181', source_row: 61309}
        ]),
        (11, 'president-butter-250g', 'Краве масло Président, 250 г', 'Président', 12, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38105393', source_row: 8341},
            {chain: 'Kaufland', product_code: '00600090', source_row: 61307}
        ]),
        (12, 'sayana-butter-125g', 'Краве масло Саяна, 125 г', 'Саяна', 12, 125, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38938159', source_row: 8139},
            {chain: 'Kaufland', product_code: '00031674', source_row: 60411}
        ]),
        (13, 'vereya-butter-250g', 'Краве масло Верея, 250 г', 'Верея', 12, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38928874', source_row: 8138},
            {chain: 'Kaufland', product_code: '00600632', source_row: 61313}
        ]),
        (14, 'krina-bulgarian-beans-1kg', 'Български боб Krina „Имало едно време“, 1 кг', 'Krina', 33, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38924012', source_row: 7374},
            {chain: 'Kaufland', product_code: '00045030', source_row: 60531}
        ]),
        (15, 'krina-bulgarian-lentils-1kg', 'Българска леща Krina „Имало едно време“, 1 кг', 'Krina', 34, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38924015', source_row: 7401},
            {chain: 'Kaufland', product_code: '00045022', source_row: 60529}
        ]),
        (16, 'krina-pearl-rice-1kg', 'Перлен ориз Krina, 1 кг', 'Krina', 35, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38139267', source_row: 18319},
            {chain: 'Kaufland', product_code: '04001651', source_row: 61501}
        ]),
        (17, 'barilla-farfalle-500g', 'Фарфале Barilla, 500 г', 'Barilla', 36, 500, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38944137', source_row: 7609},
            {chain: 'Kaufland', product_code: '04100524', source_row: 61512}
        ]),
        (18, 'barilla-fusilli-500g', 'Фусили Barilla, 500 г', 'Barilla', 36, 500, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38106223', source_row: 7636},
            {chain: 'Kaufland', product_code: '04100321', source_row: 61509}
        ]),
        (19, 'barilla-penne-rigate-500g', 'Пене ригате Barilla, 500 г', 'Barilla', 36, 500, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38106222', source_row: 7623},
            {chain: 'Kaufland', product_code: '04100320', source_row: 61508}
        ]),
        (20, 'barilla-spaghetti-5-500g', 'Спагети Barilla №5, 500 г', 'Barilla', 37, 500, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38106215', source_row: 7628},
            {chain: 'Kaufland', product_code: '04100325', source_row: 61510}
        ]),
        (21, 'deroni-staroselska-lyutenitsa-520g', 'Едросмляна староселска лютеница Deroni, 520 г', 'Deroni', 49, 520, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38927064', source_row: 7649},
            {chain: 'Kaufland', product_code: '00047286', source_row: 60542}
        ]),
        (22, 'deroni-cumin-lyutenitsa-510g', 'Едросмляна лютеница Deroni с кимион, 510 г', 'Deroni', 49, 510, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38957506', source_row: 7645},
            {chain: 'Kaufland', product_code: '20893257', source_row: 62319}
        ]),
        (23, 'lavazza-qualita-rossa-ground-vacuum-250g', 'Мляно кафе Lavazza Qualità Rossa, вакуум, 250 г', 'Lavazza', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38119476', source_row: 7477},
            {chain: 'Kaufland', product_code: '02401553', source_row: 61417}
        ]),
        (24, 'jacobs-monarch-intense-ground-250g', 'Мляно кафе Jacobs Monarch Intense, 250 г', 'Jacobs', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38115412', source_row: 7499},
            {chain: 'Kaufland', product_code: '02400327', source_row: 61405}
        ]),
        (25, 'devin-mineral-water-15l', 'Минерална вода Devin, 1,5 л', 'Devin', 73, 1500, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38111158', source_row: 8223},
            {chain: 'Kaufland', product_code: '00016301', source_row: 60334},
            {chain: 'Lidl', product_code: '7201073', source_row: 307}
        ]),
        (26, 'bankya-mineral-water-6x15l', 'Минерална вода Банкя, 6 × 1,5 л', 'Банкя', 73, 1500, 'ml', 6, 'HIGH', [
            {chain: 'Billa', product_code: '38941105', source_row: 8228},
            {chain: 'Kaufland', product_code: '20825506', source_row: 62179},
            {chain: 'Lidl', product_code: '0006076', source_row: 14176}
        ]),
        (27, 'velingrad-mineral-water-15l', 'Минерална вода Велинград, 1,5 л', 'Велинград', 73, 1500, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38928236', source_row: 8226},
            {chain: 'Kaufland', product_code: '00078110', source_row: 60822},
            {chain: 'Lidl', product_code: '7204307', source_row: 9959}
        ]),
        (28, 'gorna-banya-mineral-water-15l', 'Минерална вода Горна Баня, 1,5 л', 'Горна Баня', 73, 1500, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38125161', source_row: 8227},
            {chain: 'Kaufland', product_code: '02300025', source_row: 61388}
        ])
)
SELECT id, display_order, name, brand, category, package_amount, package_unit, package_count,
       match_level, '07079' AS verification_city_code, DATE '2026-11-27' AS source_date,
       'https://kolkostruva.bg/opendata_files/2026-11-27.zip' AS source_archive,
       list(struct_pack(chain := code.chain, product_code := code.product_code,
                        source_file := source_files.filename, source_row := code.source_row)
            ORDER BY code.chain) AS retailer_codes
FROM products
CROSS JOIN UNNEST(retailers) AS mappings(code)
JOIN source_files ON source_files.chain = code.chain
GROUP BY ALL
ON CONFLICT (id) DO NOTHING;
