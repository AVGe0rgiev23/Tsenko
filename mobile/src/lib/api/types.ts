// API contract types, copied from frontend/src/lib/api/types.ts (the website).
// Keep both in sync; contract changes are agreed in the team doc (§17) first.
// Field names are snake_case to match FastAPI.

/** All money values are in EUR, as numbers (e.g. 2.99). */
export type Eur = number;

/** Where a number came from: the official kolkostruva.bg file and day. */
export interface Source {
  file: string; // e.g. "Билла (Билла България ЕООД)_130007884.csv"
  date: string; // ISO date, e.g. "2026-11-26"
  row?: number;
}

/** Only EXACT and HIGH matches are counted in totals (doc section 5). */
export type MatchLevel = "EXACT" | "HIGH" | "POSSIBLE";

// GET /cities --------------------------------------------------------------

export interface City {
  code: string; // ЕКАТТЕ code, e.g. "07079"
  name: string; // e.g. "Бургас"
}

// GET /products?city= -------------------------------------------------------

export interface Store {
  id: string; // backend-generated; the source data has no store ID
  chain: string; // e.g. "Kaufland"
  name: string; // "Търговски обект" text from the source data
}

export interface StorePrice {
  store: Store;
  regular_price: Eur;
  promo_price: Eur | null;
  effective_price: Eur; // computed by the backend, never by the frontend
  match_level: MatchLevel;
  source: Source;
}

export interface Product {
  id: string;
  name: string; // display name of the staple product
  category: number; // official group 1–101
  size: number | null;
  unit: "g" | "kg" | "ml" | "l" | "pcs" | null;
  prices: StorePrice[];
}

export interface ProductsResponse {
  city: City;
  date: string;
  products: Product[];
}

// POST /basket --------------------------------------------------------------

export interface BasketRequest {
  city: string; // City.code
  items: { product_id: string; quantity: number }[];
}

export interface BasketLine {
  product_id: string;
  quantity: number;
  effective_price: Eur;
  line_total: Eur;
  match_level: MatchLevel;
  source: Source;
}

export interface StoreTotal {
  store: Store;
  total: Eur; // sum over available items only
  coverage: number; // 0..1 = available items / requested items
  missing_product_ids: string[];
  lines: BasketLine[];
  /** total − cheapest complete store total; null if this store is incomplete. */
  overpay_vs_cheapest: Eur | null;
}

export interface BasketResponse {
  city: City;
  date: string;
  stores: StoreTotal[];
  /** Only among stores with 100% coverage; null if none has the full basket. */
  cheapest_store_id: string | null;
  min_total: Eur | null; // over complete stores
  max_total: Eur | null; // over complete stores
  /**
   * PROPOSAL (not in the backend yet, needs agreement in the team doc §17):
   * the products with the biggest price gap between stores, biggest first,
   * for „Най-много тежат“. The app hides that section while this is missing,
   * because the app never calculates money itself.
   */
  top_differences?: PriceGap[];
}

export interface PriceGap {
  product_id: string;
  cheapest: { store_id: string; price: Eur };
  priciest: { store_id: string; price: Eur };
  difference: Eur; // priciest − cheapest, per piece
}

// POST /receipt -------------------------------------------------------------

/**
 * match    = same as reported
 * rounding = difference ≤ 0.05 €
 * higher   = paid more than reported
 * not_found = product not found / match not confident (shown, never counted)
 * lower    = paid less than reported. OPEN: the doc does not say how to show this.
 */
export type ReceiptLineStatus = "match" | "rounding" | "higher" | "lower" | "not_found";

export interface ReceiptLine {
  text: string; // line as printed on the receipt
  quantity: number;
  paid_unit_price: Eur;
  reported_price: Eur | null;
  difference: Eur | null; // paid − reported
  status: ReceiptLineStatus;
  match_level: MatchLevel | null;
  source: Source | null;
}

export interface ReceiptResponse {
  store: Store | null;
  date: string | null;
  lines: ReceiptLine[];
  summary: {
    checked: number; // lines with a confident match
    mismatched: number; // lines with status "higher"
    total_difference: Eur; // sum of positive differences on counted lines
  };
  /**
   * Problems found while reading the receipt (Bulgarian text from the backend),
   * e.g. an unreadable price, or prices for that day not published yet. When it
   * is not empty, the lines were not compared: the app shows the reasons instead.
   */
  needs_review: ReceiptReview[];
}

export interface ReceiptReview {
  line_no: number | null; // null = about the whole receipt
  reason: string;
}

// GET /audit ----------------------------------------------------------------

export type AuditKind =
  | "zero_price"
  | "non_numeric_price"
  | "promo_above_regular"
  | "promo_equals_regular" // in the backend contract 4; was missing here
  | "duplicate_row"
  | "broken_header"
  | "invalid_category"
  | "chain_not_reported";

export interface AuditItem {
  kind: AuditKind;
  chain: string;
  store_name: string | null;
  product_name: string | null;
  details: string;
  source: Source;
}

export interface AuditResponse {
  date: string | null; // null when nothing is loaded
  items: AuditItem[]; // at most `limit` (default 200), most telling first
  /**
   * PROPOSAL (not in the backend yet): how many anomalies of each kind the day
   * has in total. `items` is cut at the limit, so counting it can be too low.
   * Without this the app counts `items` and says „поне 200“ when it hit the limit.
   */
  counts?: Partial<Record<AuditKind, number>>;
}

// Errors (team doc §18.3) -------------------------------------------------------

export type ApiErrorCode =
  | 'bad_request'
  | 'photo_too_large'
  | 'unsupported_photo'
  | 'receipt_unreadable'
  | 'rate_limited'
  | 'ai_unavailable'
  | 'server_error';

/** Every error response from the backend. `message` is Bulgarian and shown as it is. */
export interface ApiErrorBody {
  error: ApiErrorCode;
  message: string;
}
