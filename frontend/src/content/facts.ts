// Every number on the website, in one place, so the team can fact-check them.
// All values are [VERIFIED] findings copied from the team brief (§2 and §4).
// Do not add anything here that the brief marks [UNVERIFIED] or "re-check"
// (e.g. the before/after-euro comparison stays out until it is re-checked).

export const SOURCE = {
  name: "КЗП · kolkostruva.bg/opendata",
  url: "https://kolkostruva.bg/opendata",
};

/** One daily archive, 26.11.2026 (brief §4). */
export const daily = {
  date: "26.11.2026",
  rows: 1_098_150,
  stores: 1_845,
  settlements: 174,
  files: 63,
  burgasChains: 18,
  burgasStores: 88,
};

/** Same product, same city, same day (brief §2). */
export const butter = {
  date: "26.11.2026",
  product: "Краве масло President 125 г",
  city: "Бургас",
  low: { chain: "Kaufland", price: 2.99 },
  high: { chain: "Billa", price: 4.29, max: 4.34 },
  diff: 1.3, // 4,29 − 2,99
  pct: 43, // ≈ (4,29 − 2,99) / 2,99
};

/** "Promo" prices higher than the regular price (brief §2). */
export const promo = {
  date: "26.11.2026",
  products: 27,
  stores: 216,
  rowsAboveRegular: 466, // brief §4, "Known data quirks"
  equalRows: 6_342,
  example: { product: "Шампоан Garnier", chain: "Lilly Drogerie", regular: 2.49, promo: 3.29 },
};

/** Dirty state data (brief §2, archives of 26.11 and 27.11.2026). */
export const dirty = {
  date: "26.11.2026",
  zeroPrices: 299,
  nonNumericPrices: 453,
  duplicateRows: 3_769,
  brokenHeaderFiles: 2,
  junkCategory: "1972047017",
  recheck: { date: "27.11.2026", zeroPrices: 376, zeroPricesKaufland: 375 },
};

/** Burgas vs Sofia, same product code, same chain (brief §2). */
export const myth = {
  date: "26.11.2026",
  lidl: { same: 762, total: 762 },
  kaufland: { same: 2_147, total: 2_148 },
  billa: { same: 975, cheaperInBurgas: 265, pricierInBurgas: 1 },
};
