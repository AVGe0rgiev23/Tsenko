// Mock backend for development only. Never in the demo: the demo shows real data.
//
// Product names come from the real staple catalog (data/staple_catalog.json on
// feature/staple-catalog, checked against the 27.11.2026 archive), so search
// feels real. THE PRICES ARE MADE UP: every screen using this shows <MockBanner />.
// The basket maths below only imitates the backend so the screens have data.

import { ApiError } from './errors';
import type {
  AuditKind,
  AuditResponse,
  BasketRequest,
  BasketResponse,
  City,
  Product,
  ProductsResponse,
  ReceiptResponse,
  Store,
  StorePrice,
} from './types';

const DATE = '2026-11-27';
const DELAY_MS = 400;

const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(JSON.parse(JSON.stringify(value)) as T), DELAY_MS));

const CITIES: City[] = [
  { code: '07079', name: 'Бургас' },
  { code: '68134', name: 'София' },
];

const STORES: Store[] = [
  { id: 'kaufland-burgas-1', chain: 'Kaufland', name: 'Кауфланд Бургас Меден Рудник' },
  { id: 'billa-burgas-1', chain: 'Billa', name: 'Билла Бургас ул. Демокрация' },
  { id: 'lidl-burgas-1', chain: 'Lidl', name: 'Лидл Бургас Изгрев' },
];

const FILE = (chain: string) => `${chain} (mock).csv`;

// [id, name, category, chains that carry it]: from the real catalog.
const CATALOG: [string, string, number, string[]][] = [
  ['meggle-uht-milk-32-1l', 'Прясно мляко Meggle UHT 3,2%, 1 л', 6, ['Billa', 'Kaufland']],
  ['vereya-milk-3-1l', 'Прясно мляко Верея 3%, 1 л', 6, ['Billa', 'Kaufland']],
  ['olympus-yogurt-36-400g', 'Кисело мляко Olympus 3,6%, 400 г', 7, ['Billa', 'Kaufland']],
  ['bor-chvor-yogurt-36-400g', 'Кисело мляко Бор Чвор 3,6%, 400 г', 7, ['Billa', 'Kaufland']],
  ['bor-chvor-probiotic-yogurt-36-400g', 'Кисело мляко Бор Чвор Пробиотик 3,6%, 400 г', 7, ['Billa', 'Kaufland']],
  ['vereya-yogurt-2-400g', 'Кисело мляко Верея 2%, 400 г', 7, ['Billa', 'Kaufland']],
  ['vereya-chudno-yogurt-25-400g', 'Кисело мляко Верея Чудно 2,5%, 400 г', 7, ['Billa', 'Kaufland']],
  ['sayana-pdo-cheese-700g', 'Краве сирене Саяна ЗНП, 700 г', 9, ['Billa', 'Kaufland', 'Lidl']],
  ['bor-chvor-lactose-free-kashkaval-200g', 'Краве кашкавал Бор Чвор без лактоза, 200 г', 11, ['Billa', 'Kaufland']],
  ['president-butter-125g', 'Краве масло Président, 125 г', 12, ['Billa', 'Kaufland']],
  ['president-butter-250g', 'Краве масло Président, 250 г', 12, ['Billa', 'Kaufland']],
  ['sayana-butter-125g', 'Краве масло Саяна, 125 г', 12, ['Billa', 'Kaufland']],
  ['vereya-butter-250g', 'Краве масло Верея, 250 г', 12, ['Billa', 'Kaufland']],
  ['krina-bulgarian-beans-1kg', 'Български боб Krina „Имало едно време“, 1 кг', 33, ['Billa', 'Kaufland']],
  ['krina-bulgarian-lentils-1kg', 'Българска леща Krina „Имало едно време“, 1 кг', 34, ['Billa', 'Kaufland']],
  ['krina-pearl-rice-1kg', 'Перлен ориз Krina, 1 кг', 35, ['Billa', 'Kaufland']],
  ['barilla-farfalle-500g', 'Фарфале Barilla, 500 г', 36, ['Billa', 'Kaufland']],
  ['barilla-fusilli-500g', 'Фусили Barilla, 500 г', 36, ['Billa', 'Kaufland']],
  ['barilla-penne-rigate-500g', 'Пене ригате Barilla, 500 г', 36, ['Billa', 'Kaufland']],
  ['barilla-spaghetti-5-500g', 'Спагети Barilla №5, 500 г', 37, ['Billa', 'Kaufland']],
  ['deroni-staroselska-lyutenitsa-520g', 'Едросмляна староселска лютеница Deroni, 520 г', 49, ['Billa', 'Kaufland']],
  ['deroni-cumin-lyutenitsa-510g', 'Едросмляна лютеница Deroni с кимион, 510 г', 49, ['Billa', 'Kaufland']],
  ['lavazza-qualita-rossa-ground-vacuum-250g', 'Мляно кафе Lavazza Qualità Rossa, вакуум, 250 г', 70, ['Billa', 'Kaufland']],
  ['jacobs-monarch-intense-ground-250g', 'Мляно кафе Jacobs Monarch Intense, 250 г', 70, ['Billa', 'Kaufland']],
  ['devin-mineral-water-15l', 'Минерална вода Devin, 1,5 л', 73, ['Billa', 'Kaufland', 'Lidl']],
  ['bankya-mineral-water-6x15l', 'Минерална вода Банкя, 6 × 1,5 л', 73, ['Billa', 'Kaufland', 'Lidl']],
  ['velingrad-mineral-water-15l', 'Минерална вода Велинград, 1,5 л', 73, ['Billa', 'Kaufland', 'Lidl']],
  ['gorna-banya-mineral-water-15l', 'Минерална вода Горна Баня, 1,5 л', 73, ['Billa', 'Kaufland']],
];

/** Made-up but stable price: the same product and chain always give the same number. */
function fakePrice(id: string, chain: string): number {
  let h = 0;
  for (const ch of id + chain) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const base = 0.89 + (h % 600) / 100; // 0,89 – 6,88 €
  const chainFactor = chain === 'Billa' ? 1.12 : chain === 'Lidl' ? 0.95 : 1;
  return Math.round(base * chainFactor * 100) / 100;
}

const PRODUCTS: Product[] = CATALOG.map(([id, name, category, chains]) => ({
  id,
  name,
  category,
  size: null,
  unit: null,
  prices: STORES.filter((s) => chains.includes(s.chain)).map((store): StorePrice => {
    const p = fakePrice(id, store.chain);
    return {
      store,
      regular_price: p,
      promo_price: null,
      effective_price: p,
      match_level: 'EXACT',
      source: { file: FILE(store.chain), date: DATE },
    };
  }),
}));

const round2 = (n: number) => Math.round(n * 100) / 100;

function basket(req: BasketRequest): BasketResponse {
  const city = CITIES.find((c) => c.code === req.city) ?? CITIES[0];
  const stores = STORES.map((store) => {
    const lines = [];
    const missing: string[] = [];
    for (const item of req.items) {
      const p = PRODUCTS.find((x) => x.id === item.product_id)?.prices.find((sp) => sp.store.id === store.id);
      if (!p) {
        missing.push(item.product_id);
        continue;
      }
      lines.push({
        product_id: item.product_id,
        quantity: item.quantity,
        effective_price: p.effective_price,
        line_total: round2(p.effective_price * item.quantity),
        match_level: p.match_level,
        source: p.source,
      });
    }
    return {
      store,
      total: round2(lines.reduce((s, l) => s + l.line_total, 0)),
      coverage: req.items.length ? lines.length / req.items.length : 0,
      missing_product_ids: missing,
      lines,
      overpay_vs_cheapest: null as number | null,
    };
  });

  const complete = stores.filter((s) => s.coverage === 1);
  const cheapest = complete.reduce<(typeof stores)[number] | null>(
    (best, s) => (!best || s.total < best.total ? s : best),
    null,
  );
  for (const s of complete) s.overpay_vs_cheapest = cheapest ? round2(s.total - cheapest.total) : null;

  // Imitates the proposed top_differences field (see PriceGap in types.ts).
  const top_differences = req.items
    .map((item) => {
      const prices = PRODUCTS.find((x) => x.id === item.product_id)?.prices ?? [];
      if (prices.length < 2) return null;
      const sorted = [...prices].sort((a, b) => a.effective_price - b.effective_price);
      const lo = sorted[0];
      const hi = sorted[sorted.length - 1];
      return {
        product_id: item.product_id,
        cheapest: { store_id: lo.store.id, price: lo.effective_price },
        priciest: { store_id: hi.store.id, price: hi.effective_price },
        difference: round2(hi.effective_price - lo.effective_price),
      };
    })
    .filter((g): g is NonNullable<typeof g> => g !== null && g.difference > 0)
    .sort((a, b) => b.difference - a.difference)
    .slice(0, 3);

  return {
    city,
    date: DATE,
    top_differences,
    stores,
    cheapest_store_id: cheapest?.store.id ?? null,
    min_total: cheapest?.total ?? null,
    max_total: complete.length ? Math.max(...complete.map((s) => s.total)) : null,
  };
}

const BILLA = STORES[1];
const billaSource = { file: FILE('Billa'), date: DATE };

const RECEIPT: ReceiptResponse = {
  store: BILLA,
  date: DATE,
  lines: [
    { text: 'КР.МАСЛО ПРЕЗ.125Г', quantity: 1, paid_unit_price: 4.29, reported_price: 4.29, difference: 0, status: 'match', match_level: 'EXACT', source: billaSource },
    { text: 'ПР.МЛЯКО 3% 1Л', quantity: 2, paid_unit_price: 2.19, reported_price: 1.99, difference: 0.2, status: 'higher', match_level: 'EXACT', source: billaSource },
    { text: 'ХЛЯБ БЯЛ 500Г', quantity: 1, paid_unit_price: 1.19, reported_price: 1.15, difference: 0.04, status: 'rounding', match_level: 'HIGH', source: billaSource },
    { text: 'ТОРБИЧКА', quantity: 1, paid_unit_price: 0.15, reported_price: null, difference: null, status: 'not_found', match_level: null, source: null },
  ],
  summary: { checked: 3, mismatched: 1, total_difference: 0.4 },
  needs_review: [],
};

// EXPO_PUBLIC_MOCK_RECEIPT tries the other outcomes of the receipt screen without a backend:
//   review = the backend could not read part of the receipt
//   late   = prices for the receipt's day are not published yet (they come out on D+1)
//   error  = an error response (e.g. no internet)
const RECEIPT_REVIEW: ReceiptResponse = {
  ...RECEIPT,
  summary: { checked: 0, mismatched: 0, total_difference: 0 },
  needs_review: [
    { line_no: 2, reason: 'цената на реда не се чете' },
    { line_no: null, reason: 'сборът на редовете не съвпада с общата сума' },
  ],
};

const RECEIPT_LATE: ReceiptResponse = {
  ...RECEIPT,
  summary: { checked: 0, mismatched: 0, total_difference: 0 },
  needs_review: [
    {
      line_no: null,
      reason: 'официалните цени за тази дата още не са публикувани (публикуват се на следващия ден)',
    },
  ],
};

function mockReceipt(): Promise<ReceiptResponse> {
  switch (process.env.EXPO_PUBLIC_MOCK_RECEIPT) {
    case 'review':
      return delay(RECEIPT_REVIEW);
    case 'late':
      return delay(RECEIPT_LATE);
    case 'error':
      return new Promise((_, reject) =>
        setTimeout(
          () => reject(new ApiError('Сървърът не е достъпен. Провери интернета и опитай пак.', null)),
          DELAY_MS,
        ),
      );
    default:
      return delay(RECEIPT);
  }
}

// The first three rows are real (27.11.2026 archive, copied from the backend's
// SAMPLE_ANOMALIES); the rest are made up so every section has something to show.
// The counts are the verified totals for 27.11.2026 from the team doc (§2).
const AUDIT_DATE = '2026-11-27';
const auditSource = (file: string, row?: number) => ({ file, date: AUDIT_DATE, ...(row ? { row } : {}) });

const AUDIT: AuditResponse = {
  date: AUDIT_DATE,
  counts: {
    zero_price: 376,
    promo_above_regular: 102,
    promo_equals_regular: 6138,
    duplicate_row: 3326,
    broken_header: 1,
  },
  items: [
    {
      kind: 'promo_above_regular',
      chain: 'HIT-MAX (ХИТ ХИПЕРМАРКЕТ ЕООД)',
      store_name: 'ОНЛАЙН МАГАЗИН ГЛАДЕН.БГ - СОФИЯ, ЖК МЛАДОСТ 2',
      product_name: 'КРАВЕ СИРЕНЕ САЯНА',
      details: 'Цена на дребно 6.59, „промоция“ 6.89',
      source: auditSource('HIT-MAX (ХИТ ХИПЕРМАРКЕТ ЕООД)_131016929.csv'),
    },
    {
      kind: 'zero_price',
      chain: 'Кауфланд България',
      store_name: 'Кауфланд София-Младост -  rp.София,ул. Филип Аврамов 3',
      product_name: 'Ябълки Йонапринс кг',
      details: 'Цена на дребно 0, цена в промоция 0.79',
      source: auditSource('Кауфланд България_131129282.csv'),
    },
    {
      kind: 'broken_header',
      chain: 'ОГАФАРМ (ЕВАРОС ЕООД)',
      store_name: null,
      product_name: null,
      details: 'Заглавният ред и стойностите съдържат интервал преди кавичките',
      source: auditSource('ОГАФАРМ (ЕВАРОС ЕООД)_106609436.csv'),
    },
    {
      kind: 'promo_above_regular',
      chain: 'Lilly Drogerie',
      store_name: 'Лили Дрогерие Бургас',
      product_name: 'Шампоан Garnier',
      details: '„Промоция“ 3.29 е по-висока от редовната цена',
      source: auditSource('Лили Дрогерие (mock).csv', 1204),
    },
    ...['Банани кг', 'Домати чери 250 г', 'Краставици кг', 'Лук кромид кг', 'Картофи кг', 'Мандарини кг'].map((p, i) => ({
      kind: 'zero_price' as const,
      chain: 'Кауфланд България',
      store_name: 'Кауфланд Бургас Меден Рудник',
      product_name: p,
      details: 'Цена на дребно 0',
      source: auditSource('Кауфланд (mock).csv', 300 + i * 17),
    })),
    {
      kind: 'promo_equals_regular',
      chain: 'Billa',
      store_name: 'Билла Бургас ул. Демокрация',
      product_name: 'Кисело мляко 400 г',
      details: '„Промоция“ 1.19, равна на редовната цена',
      source: auditSource('Билла (mock).csv', 880),
    },
    {
      kind: 'duplicate_row',
      chain: 'Минимарт',
      store_name: 'Минимарт Бургас',
      product_name: 'Захар 1 кг',
      details: 'Продукт 100231 е подаден повече от веднъж за този обект',
      source: auditSource('Минимарт (mock).csv', 45),
    },
  ],
};

export const mockApi = {
  health: () => delay(true),
  getCities: () => delay(CITIES),
  getProducts: (city: string) =>
    delay<ProductsResponse>({ city: CITIES.find((c) => c.code === city) ?? CITIES[0], date: DATE, products: PRODUCTS }),
  postBasket: (body: BasketRequest) => delay(basket(body)),
  postReceipt: (_photoUri: string) => mockReceipt(),
  // The evidence card is drawn by the backend; there is nothing to share without it.
  postReceiptEvidence: (_photoUri: string): Promise<ArrayBuffer> =>
    Promise.reject(
      new ApiError('Доказателството се прави от сървъра. С тестовите данни няма какво да се сподели.', null),
    ),
  getAudit: (filter: { kind?: AuditKind; chain?: string } = {}) =>
    delay<AuditResponse>({
      ...AUDIT,
      items: AUDIT.items.filter((i) => (!filter.kind || i.kind === filter.kind) && (!filter.chain || i.chain.includes(filter.chain))),
    }),
};
