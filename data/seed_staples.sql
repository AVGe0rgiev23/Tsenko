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

-- Added for the demo: found automatically in the 28 Nov KZP archive for Burgas
-- (same category, package size, fat %/variant and the same words in the name at
-- each chain, exactly one such product per chain), then checked by hand. Generic
-- own-label names, wines and unclear package sizes were left out.
INSERT INTO staple_products BY NAME
WITH source_files(chain, filename) AS (
    VALUES
        ('Billa', 'Билла (Билла България ЕООД)_130007884.csv'),
        ('Kaufland', 'Кауфланд България_131129282.csv'),
        ('Lidl', 'Лидл България_131071587.csv')
), products(display_order, id, name, brand, category, package_amount, package_unit, package_count,
            match_level, retailers) AS (
    VALUES
        (29, 'familia-filo-pastry-500g', 'Точени кори Фамилия, 500 г', 'Фамилия', 5, 500, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38120242', source_row: 8309},
            {chain: 'Kaufland', product_code: '01200130', source_row: 60811}
        ]),
        (30, 'madzharov-milk-36-1l', 'Прясно мляко Маджаров 3,6%, 1 л', 'Маджаров', 6, 1000, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38941714', source_row: 8236},
            {chain: 'Kaufland', product_code: '00101214', source_row: 60561}
        ]),
        (31, 'bulgarche-milk-32-1l', 'Прясно мляко Булгарче 3,2%, 1 л', 'Булгарче', 6, 1000, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38950162', source_row: 8239},
            {chain: 'Kaufland', product_code: '00099560', source_row: 60546}
        ]),
        (32, 'sayana-milk-3-1l', 'Прясно мляко Саяна 3%, 1 л', 'Саяна', 6, 1000, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38931221', source_row: 8232},
            {chain: 'Kaufland', product_code: '00036180', source_row: 59938}
        ]),
        (33, 'bolyarche-yogurt-36-400g', 'Кисело мляко Болярче 3,6%, 400 г', 'Болярче', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932862', source_row: 8088},
            {chain: 'Kaufland', product_code: '00027817', source_row: 59857}
        ]),
        (34, 'bozhentsi-yogurt-22-400g', 'Кисело мляко Боженци 2,2%, 400 г', 'Боженци', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38140530', source_row: 8086},
            {chain: 'Kaufland', product_code: '20748121', source_row: 61513}
        ]),
        (35, 'sayana-yogurt-36-400g', 'Кисело мляко Саяна 3,6%, 400 г', 'Саяна', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38926786', source_row: 8102},
            {chain: 'Kaufland', product_code: '00024981', source_row: 59845}
        ]),
        (36, 'balkan-yogurt-36-400g', 'Кисело мляко Балкан 3,6%, 400 г', 'Балкан', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38913063', source_row: 8084},
            {chain: 'Kaufland', product_code: '00016231', source_row: 59812}
        ]),
        (37, 'kaymakani-yogurt-36-400g', 'Кисело мляко Каймакани 3,6%, 400 г', 'Каймакани', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38942865', source_row: 8079},
            {chain: 'Kaufland', product_code: '20860662', source_row: 61741}
        ]),
        (38, 'sayana-yogurt-2-400g', 'Кисело мляко Саяна 2%, 400 г', 'Саяна', 7, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38926785', source_row: 8101},
            {chain: 'Kaufland', product_code: '00024980', source_row: 59844}
        ]),
        (39, 'vedrare-farm-cheese-400g', 'Фермерско краве сирене Ведраре, 400 г', 'Ведраре', 9, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932281', source_row: 8317},
            {chain: 'Kaufland', product_code: '00069205', source_row: 60236}
        ]),
        (40, 'madzharov-crumbled-cheese-900g', 'Натрошено краве сирене Маджаров, 900 г', 'Маджаров', 9, 900, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38126693', source_row: 8154},
            {chain: 'Kaufland', product_code: '00014671', source_row: 59804}
        ]),
        (41, 'merone-cheese-400g', 'Краве сирене Мероне, 400 г', 'Мероне', 9, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38930746', source_row: 8151},
            {chain: 'Kaufland', product_code: '00060919', source_row: 60135}
        ]),
        (42, 'beliisa-cheese-400g', 'Краве сирене Белииса, 400 г', 'Белииса', 9, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38953230', source_row: 8128},
            {chain: 'Kaufland', product_code: '00031023', source_row: 59886}
        ]),
        (43, 'sayana-cheese-400g', 'Краве сирене Саяна, 400 г', 'Саяна', 9, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38930313', source_row: 8157},
            {chain: 'Kaufland', product_code: '00058703', source_row: 60099}
        ]),
        (44, 'kiselovo-cheese-700g', 'Краве сирене Киселово, 700 г', 'Киселово', 9, 700, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38938589', source_row: 8144},
            {chain: 'Kaufland', product_code: '20872418', source_row: 61758}
        ]),
        (45, 'beliisa-kashkaval-400g', 'Краве кашкавал Белииса, 400 г', 'Белииса', 11, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38920128', source_row: 8045},
            {chain: 'Kaufland', product_code: '00032993', source_row: 59897}
        ]),
        (46, 'sayana-kashkaval-600g', 'Краве кашкавал Саяна, 600 г', 'Саяна', 11, 600, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38941596', source_row: 8064},
            {chain: 'Kaufland', product_code: '00100265', source_row: 60550}
        ]),
        (47, 'rikas-kashkaval-400g', 'Краве кашкавал Рикас, 400 г', 'Рикас', 11, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38938596', source_row: 8036},
            {chain: 'Kaufland', product_code: '20276500', source_row: 61212}
        ]),
        (48, 'pastir-kashkaval-400g', 'Краве кашкавал Пастир, 400 г', 'Пастир', 11, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38936000', source_row: 8061},
            {chain: 'Kaufland', product_code: '20613720', source_row: 61332}
        ]),
        (49, 'merone-kashkaval-bds-400g', 'Краве кашкавал Мероне БДС, 400 г', 'Мероне', 11, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38933366', source_row: 8043},
            {chain: 'Kaufland', product_code: '00072772', source_row: 60261}
        ]),
        (50, 'sayana-kashkaval-bds-400g', 'Краве кашкавал Саяна БДС, 400 г', 'Саяна', 11, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38935407', source_row: 8044},
            {chain: 'Kaufland', product_code: '00084155', source_row: 60354}
        ]),
        (51, 'vedrare-cottage-cheese-400g', 'Извара Ведраре, 400 г', 'Ведраре', 14, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38922447', source_row: 7990},
            {chain: 'Kaufland', product_code: '00064416', source_row: 60172}
        ]),
        (52, 'natura-pearl-rice-1kg', 'Бисерен ориз Natura, 1 кг', 'Natura', 35, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38927954', source_row: 7382},
            {chain: 'Kaufland', product_code: '20273234', source_row: 61200}
        ]),
        (53, 'krastev-couscous-400g', 'Кус-кус Кръстев, 400 г', 'Кръстев', 36, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38921518', source_row: 7555},
            {chain: 'Kaufland', product_code: '20712795', source_row: 61455}
        ]),
        (54, 'krastev-spirals-400g', 'Спирали Кръстев, 400 г', 'Кръстев', 36, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38921520', source_row: 7562},
            {chain: 'Kaufland', product_code: '20712794', source_row: 61454}
        ]),
        (55, 'zahira-sugar-1kg', 'Захар Захира, 1 кг', 'Захира', 38, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38138174', source_row: 7367},
            {chain: 'Kaufland', product_code: '03200520', source_row: 60948}
        ]),
        (56, 'izzi-table-salt-1kg', 'Трапезна сол IZZI, 1 кг', 'IZZI', 39, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38920027', source_row: 7385},
            {chain: 'Kaufland', product_code: '00033227', source_row: 59903}
        ]),
        (57, 'melko-flour-500-1kg', 'Брашно тип 500 Мелко, 1 кг', 'Мелко', 40, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38945759', source_row: 7360},
            {chain: 'Kaufland', product_code: '03601050', source_row: 60952}
        ]),
        (58, 'sofia-mel-flour-extra-1kg', 'Брашно екстра София мел, 1 кг', 'София мел', 41, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38124767', source_row: 7356},
            {chain: 'Kaufland', product_code: '03600371', source_row: 60949}
        ]),
        (59, 'zlatno-dobrudzhansko-oil-1l', 'Слънчогледово олио Златно Добруджанско, 1 л', 'Златно Добруджанско', 42, 1000, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38953266', source_row: 7387},
            {chain: 'Kaufland', product_code: '03901061', source_row: 60957}
        ]),
        (60, 'kulinar-wine-vinegar-700ml', 'Винен оцет Кулинар, 700 мл', 'Кулинар', 44, 700, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38922156', source_row: 7675},
            {chain: 'Kaufland', product_code: '20837243', source_row: 61687}
        ]),
        (61, 'kulinar-apple-vinegar-700ml', 'Ябълков оцет Кулинар, 700 мл', 'Кулинар', 45, 700, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38922157', source_row: 7680},
            {chain: 'Kaufland', product_code: '20837242', source_row: 61686}
        ]),
        (62, 'the-chefs-diced-tomatoes-400g', 'Домати на кубчета The Chefs, 400 г', 'The Chefs', 48, 400, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38938893', source_row: 7552},
            {chain: 'Kaufland', product_code: '00111319', source_row: 60701}
        ]),
        (63, 'hortseto-lyutenitsa-560g', 'Лютеница Хорцето, 560 г', 'Хорцето', 49, 560, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38921866', source_row: 7652},
            {chain: 'Kaufland', product_code: '01300880', source_row: 60818}
        ]),
        (64, 'roden-kray-cake-biscuits-250g', 'Бисквити за торта Роден край, 250 г', 'Роден край', 66, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38913471', source_row: 7453},
            {chain: 'Kaufland', product_code: '02803711', source_row: 60934}
        ]),
        (65, 'roden-kray-biscuits-190g', 'Обикновени бисквити Роден край, 190 г', 'Роден край', 66, 190, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38911492', source_row: 7342},
            {chain: 'Kaufland', product_code: '00101984', source_row: 60586}
        ]),
        (66, 'zhiten-dar-biscuits-220g', 'Обикновени бисквити Житен дар, 220 г', 'Житен дар', 66, 220, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38119663', source_row: 7431},
            {chain: 'Kaufland', product_code: '00047366', source_row: 60020}
        ]),
        (67, 'belino-cherry-croissant-80g', 'Кроасан с череша Belino, 80 г', 'Belino', 67, 80, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38913429', source_row: 7696},
            {chain: 'Kaufland', product_code: '00036999', source_row: 59948}
        ]),
        (68, '7days-super-max-cocoa-croissant-110g', 'Кроасан с какао 7DAYS Super Max, 110 г', '7DAYS', 67, 110, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38949471', source_row: 7296},
            {chain: 'Kaufland', product_code: '20668632', source_row: 61389}
        ]),
        (69, 'loacker-milk-chocolate-87g', 'Млечен шоколад Loacker, 87 г', 'Loacker', 69, 87, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38921270', source_row: 7709},
            {chain: 'Kaufland', product_code: '00035630', source_row: 59928},
            {chain: 'Lidl', product_code: '7207575', source_row: 444}
        ]),
        (70, 'roshen-aero-milk-chocolate-80g', 'Млечен аеро шоколад Roshen, 80 г', 'Roshen', 69, 80, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38930913', source_row: 7697},
            {chain: 'Kaufland', product_code: '00083389', source_row: 60349}
        ]),
        (71, 'milka-oreo-sandwich-92g', 'Шоколад Milka Oreo Sandwich, 92 г', 'Milka', 69, 92, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932347', source_row: 7731},
            {chain: 'Kaufland', product_code: '00066743', source_row: 60201}
        ]),
        (72, 'milka-milk-chocolate-90g', 'Млечен шоколад Milka, 90 г', 'Milka', 69, 90, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38106057', source_row: 7718},
            {chain: 'Kaufland', product_code: '20834533', source_row: 61678}
        ]),
        (73, 'lacmi-wafer-chocolate-90g', 'Шоколад с вафла и шоколадов пълнеж Lacmi, 90 г', 'Lacmi', 69, 90, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38941639', source_row: 7720},
            {chain: 'Kaufland', product_code: '00103149', source_row: 60599}
        ]),
        (74, 'svoge-milk-chocolate-80g', 'Млечен шоколад Своге, 80 г', 'Своге', 69, 80, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38106077', source_row: 7703},
            {chain: 'Kaufland', product_code: '00110607', source_row: 60686}
        ]),
        (75, 'segafredo-intermezzo-ground-250g', 'Мляно кафе Segafredo Intermezzo, 250 г', 'Segafredo', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38915780', source_row: 7478},
            {chain: 'Kaufland', product_code: '02402942', source_row: 60908}
        ]),
        (76, 'lavazza-crema-e-gusto-ground-250g', 'Мляно кафе Lavazza Crema e Gusto, 250 г', 'Lavazza', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38110479', source_row: 7480},
            {chain: 'Kaufland', product_code: '02400781', source_row: 60882}
        ]),
        (77, 'tchibo-espresso-sicilia-ground-250g', 'Мляно кафе Tchibo Espresso Sicilia, 250 г', 'Tchibo', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38904937', source_row: 7481},
            {chain: 'Kaufland', product_code: '02402000', source_row: 60891}
        ]),
        (78, 'eduscho-family-ground-250g', 'Мляно кафе Eduscho Family, 250 г', 'Eduscho', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38131268', source_row: 7463},
            {chain: 'Kaufland', product_code: '02400343', source_row: 60877}
        ]),
        (79, 'tchibo-gold-selection-ground-250g', 'Мляно кафе Tchibo Gold Selection, 250 г', 'Tchibo', 70, 250, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38141317', source_row: 7477},
            {chain: 'Kaufland', product_code: '02401060', source_row: 60885}
        ]),
        (80, 'eduscho-family-beans-1kg', 'Кафе на зърна Eduscho Family, 1 кг', 'Eduscho', 71, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38920104', source_row: 7351},
            {chain: 'Kaufland', product_code: '00025778', source_row: 59849}
        ]),
        (81, 'tchibo-espresso-milano-beans-1kg', 'Кафе на зърна Tchibo Espresso Milano, 1 кг', 'Tchibo', 71, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38924705', source_row: 7376},
            {chain: 'Kaufland', product_code: '02402742', source_row: 60903}
        ]),
        (82, 'lavazza-suerte-beans-1kg', 'Кафе на зърна Lavazza Suerte, 1 кг', 'Lavazza', 71, 1000, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38952991', source_row: 7380},
            {chain: 'Kaufland', product_code: '20689720', source_row: 61419}
        ]),
        (83, 'fitolek-gastro-tea-30g', 'Билков чай Фитолек Гастро, 30 г', 'Фитолек', 72, 30, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38912843', source_row: 7510},
            {chain: 'Kaufland', product_code: '00033161', source_row: 59902}
        ]),
        (84, 'fitolek-echinacea-plus-tea-30g', 'Билков чай Фитолек Ехинацея плюс, 30 г', 'Фитолек', 72, 30, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38912848', source_row: 7512},
            {chain: 'Kaufland', product_code: '00097821', source_row: 60532}
        ]),
        (85, 'fitolek-broncho-tea-30g', 'Билков чай Фитолек Бронхо, 30 г', 'Фитолек', 72, 30, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38912840', source_row: 7509},
            {chain: 'Kaufland', product_code: '00033149', source_row: 59898}
        ]),
        (86, 'bankya-mineral-water-15l', 'Минерална вода Банкя, 1,5 л', 'Банкя', 73, 1500, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38120767', source_row: 8204},
            {chain: 'Kaufland', product_code: '02301940', source_row: 60865}
        ]),
        (87, 'bochko-kids-toothpaste-gum-75ml', 'Детска паста за зъби Бочко, дъвка, 75 мл', 'Бочко', 81, 75, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932957', source_row: 7959},
            {chain: 'Kaufland', product_code: '00036187', source_row: 59939}
        ]),
        (88, 'colgate-max-white-75ml', 'Паста за зъби Colgate Max White, 75 мл', 'Colgate', 81, 75, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38900560', source_row: 7782},
            {chain: 'Kaufland', product_code: '04802312', source_row: 61057}
        ]),
        (89, 'colgate-max-white-one-75ml', 'Паста за зъби Colgate Max White One, 75 мл', 'Colgate', 81, 75, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38907795', source_row: 7780},
            {chain: 'Kaufland', product_code: '04804201', source_row: 61083}
        ]),
        (90, 'lacalut-white-repair-75ml', 'Паста за зъби Lacalut White & Repair, 75 мл', 'Lacalut', 81, 75, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38920061', source_row: 7829},
            {chain: 'Kaufland', product_code: '00027204', source_row: 59853}
        ]),
        (91, 'lacalut-sensitive-75ml', 'Паста за зъби Lacalut Sensitive, 75 мл', 'Lacalut', 81, 75, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38942254', source_row: 7828},
            {chain: 'Kaufland', product_code: '00105563', source_row: 60622}
        ]),
        (92, 'sensodyne-whitening-75ml', 'Паста за зъби Sensodyne Whitening, 75 мл', 'Sensodyne', 81, 75, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38133400', source_row: 7894},
            {chain: 'Kaufland', product_code: '04802487', source_row: 61061}
        ]),
        (93, 'syoss-men-clean-cool-440ml', 'Шампоан Syoss Men Clean & Cool, 440 мл', 'Syoss', 82, 440, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38939513', source_row: 7901},
            {chain: 'Kaufland', product_code: '00093726', source_row: 60478}
        ]),
        (94, 'wash-go-lavender-360ml', 'Шампоан Wash & Go Lavender, 360 мл', 'Wash & Go', 82, 360, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932671', source_row: 7920},
            {chain: 'Kaufland', product_code: '20336340', source_row: 61264}
        ]),
        (95, 'wash-go-jasmine-360ml', 'Шампоан Wash & Go Jasmine, 360 мл', 'Wash & Go', 82, 360, 'ml', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38932668', source_row: 7919},
            {chain: 'Kaufland', product_code: '20336154', source_row: 61261}
        ]),
        (96, 'teo-rich-milk-coconut-soap-90g', 'Сапун Teo Rich Milk Coconut, 90 г', 'Teo', 83, 90, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38934144', source_row: 7911},
            {chain: 'Kaufland', product_code: '00112516', source_row: 60720}
        ]),
        (97, 'dove-exfoliating-soap-90g', 'Крем-сапун Dove Exfoliating, 90 г', 'Dove', 83, 90, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38124396', source_row: 7797},
            {chain: 'Kaufland', product_code: '00110873', source_row: 60692}
        ]),
        (98, 'palmolive-milk-honey-soap-90g', 'Сапун Palmolive мляко и мед, 90 г', 'Palmolive', 83, 90, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38120317', source_row: 7855},
            {chain: 'Kaufland', product_code: '04805346', source_row: 61093}
        ]),
        (99, 'teo-bouquet-exotic-soap-70g', 'Сапун Teo Bouquet Exotic, 70 г', 'Teo', 83, 70, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38116020', source_row: 7902},
            {chain: 'Kaufland', product_code: '04800395', source_row: 61041}
        ]),
        (100, 'chisto-antibacterial-active-soap-90g', 'Антибактериален сапун Чисто Актив, 90 г', 'Чисто', 83, 90, 'g', 1, 'HIGH', [
            {chain: 'Billa', product_code: '38931205', source_row: 8338},
            {chain: 'Kaufland', product_code: '00069424', source_row: 60239}
        ])
)
SELECT id, display_order, name, brand, category, package_amount, package_unit, package_count,
       match_level, '07079' AS verification_city_code, DATE '2026-11-28' AS source_date,
       'https://kolkostruva.bg/opendata_files/2026-11-28.zip' AS source_archive,
       list(struct_pack(chain := code.chain, product_code := code.product_code,
                        source_file := source_files.filename, source_row := code.source_row)
            ORDER BY code.chain) AS retailer_codes
FROM products
CROSS JOIN UNNEST(retailers) AS mappings(code)
JOIN source_files ON source_files.chain = code.chain
GROUP BY ALL
ON CONFLICT (id) DO NOTHING;
