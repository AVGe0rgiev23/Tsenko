// The only place the frontend talks to the backend (three-layer rule).
//
// Requests go to same-origin /api/*, which next.config.ts rewrites to the
// FastAPI backend (BACKEND_URL). With NEXT_PUBLIC_USE_MOCKS=true the client
// returns mock data instead, so screens can be built before the backend exists.

import { mockApi } from "./mocks";
import type {
  AuditResponse,
  BasketRequest,
  BasketResponse,
  City,
  ProductsResponse,
  ReceiptResponse,
} from "./types";

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

const BASE = "/api";
const DEFAULT_TIMEOUT_MS = 15_000;
const RECEIPT_TIMEOUT_MS = 60_000; // AI reading is slow

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiError("Няма връзка със сървъра.", null);
  }
  if (!res.ok) {
    throw new ApiError(`Сървърът върна грешка (${res.status}).`, res.status);
  }
  return (await res.json()) as T;
}

const httpApi = {
  getCities: () => request<City[]>("/cities"),

  getProducts: (city: string) =>
    request<ProductsResponse>(`/products?city=${encodeURIComponent(city)}`),

  postBasket: (body: BasketRequest) =>
    request<BasketResponse>("/basket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  postReceipt: (photo: File) => {
    const form = new FormData();
    form.append("photo", photo);
    return request<ReceiptResponse>(
      "/receipt",
      { method: "POST", body: form },
      RECEIPT_TIMEOUT_MS,
    );
  },

  getAudit: () => request<AuditResponse>("/audit"),
};

export type Api = typeof httpApi;

export const api: Api = USE_MOCKS ? mockApi : httpApi;
