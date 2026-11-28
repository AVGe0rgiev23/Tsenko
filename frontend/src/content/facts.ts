// Every number on the website, in one place, so the team can fact-check them.
// Archive totals count CSV records before cleaning. Findings use the methods
// and source rows recorded in data/README.md.

export const SOURCE = {
  name: "КЗП · kolkostruva.bg/opendata",
  url: "https://kolkostruva.bg/opendata",
  archive26: "https://kolkostruva.bg/opendata_files/2026-11-26.zip",
  archive27: "https://kolkostruva.bg/opendata_files/2026-11-27.zip",
};

/** One daily archive, 26.11.2026 (brief §4). */
export const daily = {
  date: "26.11.2026",
  rows: 1_098_150,
  stores: 1_853,
  settlements: 174,
  files: 63,
  burgasChains: 19,
  burgasStores: 90,
};

/** Same product, same city, same day (brief §2). */
export const butter = {
  date: "26.11.2026",
  product: "Краве масло President 125 г",
  city: "Бургас",
  low: { chain: "Kaufland", price: 2.99, row: 120_169 },
  high: { chain: "Billa", price: 4.29, row: 8_112, max: 4.34, maxRow: 81_064 },
  diff: 1.3, // 4,29 − 2,99
  pct: 43, // ≈ (4,29 − 2,99) / 2,99
};

/** "Promo" prices higher than the regular price (brief §2). */
export const promo = {
  date: "26.11.2026",
  products: 19,
  stores: 148,
  equalRows: 6_390,
  example: { product: "Шампоан Garnier", chain: "Lilly Drogerie", regular: 2.49, promo: 3.29, row: 100_518 },
};

/** Dirty state data (brief §2, archives of 26.11 and 27.11.2026). */
export const dirty = {
  date: "26.11.2026",
  zeroPrices: 299,
  duplicateRows: 3_318,
  flaggedRows: 3_780,
  brokenHeaderFiles: 2,
  junkCategory: "1972047017",
  recheck: { date: "27.11.2026", zeroPrices: 376, zeroPricesKaufland: 375 },
};

/** Burgas vs Sofia, same product code, same chain (brief §2). */
export const myth = {
  date: "26.11.2026",
  lidl: { same: 762, total: 762 },
  kaufland: { same: 2_144, total: 2_144 },
  billa: { same: 1_239, cheaperInBurgas: 0, pricierInBurgas: 2 },
};
