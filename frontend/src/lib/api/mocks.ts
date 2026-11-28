// Mock backend for frontend development only (NEXT_PUBLIC_USE_MOCKS=true).
// Never use this in the demo: the demo must show real data only.
// Prices are loosely based on the verified 26.11.2026 findings in the team doc.

import type {
  AuditResponse,
  BasketRequest,
  BasketResponse,
  City,
  Product,
  ProductsResponse,
  ReceiptResponse,
  Store,
  StorePrice,
} from "./types";

const DATE = "2026-11-26";
const DELAY_MS = 300;

const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), DELAY_MS));

const CITIES: City[] = [
  { code: "07079", name: "Бургас" },
  { code: "68134", name: "София" },
];

const STORES: Store[] = [
  { id: "kaufland-burgas-1", chain: "Kaufland", name: "Кауфланд Бургас Меден Рудник" },
  { id: "billa-burgas-1", chain: "Billa", name: "Билла Бургас ул. Демокрация" },
  { id: "lidl-burgas-1", chain: "Lidl", name: "Лидл Бургас Изгрев" },
];

const FILES: Record<string, string> = {
  Kaufland: "Кауфланд (mock).csv",
  Billa: "Билла (Билла България ЕООД)_130007884.csv",
  Lidl: "Лидл (mock).csv",
};

function price(store: Store, regular: number, promo: number | null = null): StorePrice {
  return {
    store,
    regular_price: regular,
    promo_price: promo,
    effective_price: promo !== null && promo > 0 && promo <= regular ? promo : regular,
    match_level: "EXACT",
    source: { file: FILES[store.chain], date: DATE },
  };
}

const [KAUFLAND, BILLA, LIDL] = STORES;

const PRODUCTS: Product[] = [
  {
    id: "butter-president-125",
    name: "Краве масло President 125 г",
    category: 12,
    size: 125,
    unit: "g",
    prices: [price(KAUFLAND, 2.99), price(BILLA, 4.29)],
  },
  {
    id: "milk-3-1l",
    name: "Прясно мляко 3% 1 л",
    category: 10,
    size: 1,
    unit: "l",
    prices: [price(KAUFLAND, 1.89), price(BILLA, 2.19, 1.99), price(LIDL, 1.79)],
  },
  {
    id: "bread-white-500",
    name: "Хляб бял 500 г",
    category: 1,
    size: 500,
    unit: "g",
    prices: [price(KAUFLAND, 0.99), price(BILLA, 1.15), price(LIDL, 0.95)],
  },
  {
    id: "eggs-m-10",
    name: "Яйца М 10 бр.",
    category: 14,
    size: 10,
    unit: "pcs",
    prices: [price(KAUFLAND, 3.49), price(BILLA, 3.99), price(LIDL, 3.39)],
  },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

function basket(req: BasketRequest): BasketResponse {
  const city = CITIES.find((c) => c.code === req.city) ?? CITIES[0];
  const stores = STORES.map((store) => {
    const lines = [];
    const missing: string[] = [];
    for (const item of req.items) {
      const p = PRODUCTS.find((x) => x.id === item.product_id)?.prices.find(
        (sp) => sp.store.id === store.id,
      );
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
  for (const s of complete) {
    s.overpay_vs_cheapest = cheapest ? round2(s.total - cheapest.total) : null;
  }

  return {
    city,
    date: DATE,
    stores,
    cheapest_store_id: cheapest?.store.id ?? null,
    min_total: cheapest?.total ?? null,
    max_total: complete.length ? Math.max(...complete.map((s) => s.total)) : null,
  };
}

const RECEIPT: ReceiptResponse = {
  store: BILLA,
  date: DATE,
  lines: [
    {
      text: "КР.МАСЛО ПРЕЗ.125Г",
      quantity: 1,
      paid_unit_price: 4.29,
      reported_price: 4.29,
      difference: 0,
      status: "match",
      match_level: "EXACT",
      source: { file: FILES.Billa, date: DATE },
    },
    {
      text: "ПР.МЛЯКО 3% 1Л",
      quantity: 2,
      paid_unit_price: 2.19,
      reported_price: 1.99,
      difference: 0.2,
      status: "higher",
      match_level: "EXACT",
      source: { file: FILES.Billa, date: DATE },
    },
    {
      text: "ХЛЯБ БЯЛ 500Г",
      quantity: 1,
      paid_unit_price: 1.19,
      reported_price: 1.15,
      difference: 0.04,
      status: "rounding",
      match_level: "HIGH",
      source: { file: FILES.Billa, date: DATE },
    },
    {
      text: "ТОРБИЧКА",
      quantity: 1,
      paid_unit_price: 0.15,
      reported_price: null,
      difference: null,
      status: "not_found",
      match_level: null,
      source: null,
    },
  ],
  summary: { checked: 3, mismatched: 1, total_difference: 0.4 },
  needs_review: [],
};

const AUDIT: AuditResponse = {
  date: DATE,
  items: [
    {
      kind: "promo_above_regular",
      chain: "Lilly Drogerie",
      store_name: "Лили Дрогерие Бургас",
      product_name: "Шампоан Garnier",
      details: "Редовна цена 2,49 €, „промоция“ 3,29 €",
      source: { file: "Лили Дрогерие.csv", date: DATE },
    },
    {
      kind: "zero_price",
      chain: "Минимарт",
      store_name: "Минимарт Бургас",
      product_name: "Захар 1 кг",
      details: "Цена на дребно 0,00 €",
      source: { file: "Минимарт.csv", date: DATE },
    },
  ],
};

export const mockApi = {
  getCities: () => delay(CITIES),
  getProducts: (city: string) =>
    delay<ProductsResponse>({
      city: CITIES.find((c) => c.code === city) ?? CITIES[0],
      date: DATE,
      products: PRODUCTS,
    }),
  postBasket: (body: BasketRequest) => delay(basket(body)),
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  postReceipt: (_photo: File) => delay(RECEIPT),
  getAudit: () => delay(AUDIT),
};
