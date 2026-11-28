// The only place the app talks to the backend (three-layer rule, team doc §14).
//
// EXPO_PUBLIC_API_URL = the backend (deployed HTTPS URL, or the laptop's IP in the
// demo fallback). Never localhost: a phone cannot reach it.
// Without it, or with EXPO_PUBLIC_USE_MOCKS=true, the app uses mock data.
//
// Team doc §18.3: every request sends X-Device-Id; errors come as
// {"error": "<code>", "message": "<Bulgarian text>"} and the app shows `message` as it is.

import { getDeviceId } from '@/lib/deviceId';

import { mockApi } from './mocks';
import type {
  ApiErrorBody,
  ApiErrorCode,
  AuditKind,
  AuditResponse,
  BasketRequest,
  BasketResponse,
  City,
  ProductsResponse,
  ReceiptResponse,
} from './types';

// Static `process.env.EXPO_PUBLIC_…` references: Expo inlines them at build time.
const BASE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';

export const USE_MOCKS = !BASE || process.env.EXPO_PUBLIC_USE_MOCKS === 'true';

const DEFAULT_TIMEOUT_MS = 15_000;
const RECEIPT_TIMEOUT_MS = 60_000; // AI reading is slow (team doc §18.3)
const HEALTH_TIMEOUT_MS = 5_000;

/** Network problems the backend never sends, plus the backend's own codes. */
export type ApiErrorKind = ApiErrorCode | 'offline' | 'timeout';

/**
 * What every API call throws. `message` is Bulgarian and ready to show.
 * `status` is the HTTP status (null when the server wasn't reached);
 * `code` says what happened, e.g. 'rate_limited' or 'offline'.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly code: ApiErrorKind = 'server_error',
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const OFFLINE = 'Сървърът не е достъпен. Провери интернета и опитай пак.';
const TIMEOUT = 'Сървърът отговаря твърде бавно. Опитай пак.';

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    const headers = { ...(init.headers as Record<string, string> | undefined), 'X-Device-Id': await getDeviceId() };
    res = await fetch(`${BASE}${path}`, { ...init, headers, signal: controller.signal });
  } catch {
    throw controller.signal.aborted ? new ApiError(TIMEOUT, null, 'timeout') : new ApiError(OFFLINE, null, 'offline');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    throw new ApiError(
      body?.message ?? `Сървърът върна грешка (${res.status}).`,
      res.status,
      body?.error ?? 'server_error',
    );
  }
  return (await res.json()) as T;
}

const httpApi = {
  /** GET /health on app start. false → „Сървърът не е достъпен“ on every screen. */
  health: async (): Promise<boolean> => {
    try {
      const body = await request<{ status: string }>('/health', {}, HEALTH_TIMEOUT_MS);
      return body.status === 'ok';
    } catch {
      return false;
    }
  },

  getCities: () => request<City[]>('/cities'),

  getProducts: (city: string) => request<ProductsResponse>(`/products?city=${encodeURIComponent(city)}`),

  postBasket: (body: BasketRequest) =>
    request<BasketResponse>('/basket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  /** multipart/form-data, one field named "photo" (team doc §18.4). Send a JPEG. */
  postReceipt: (photoUri: string) => {
    const form = new FormData();
    // React Native's FormData takes {uri, name, type} for files.
    form.append('photo', { uri: photoUri, name: 'receipt.jpg', type: 'image/jpeg' } as unknown as Blob);
    return request<ReceiptResponse>('/receipt', { method: 'POST', body: form }, RECEIPT_TIMEOUT_MS);
  },

  /** GET /audit, optionally filtered by kind and/or chain. */
  getAudit: (filter: { kind?: AuditKind; chain?: string } = {}) => {
    const q = new URLSearchParams();
    if (filter.kind) q.set('kind', filter.kind);
    if (filter.chain) q.set('chain', filter.chain);
    const qs = q.toString();
    return request<AuditResponse>(`/audit${qs ? `?${qs}` : ''}`);
  },
};

export type Api = typeof httpApi;

export const api: Api = USE_MOCKS ? mockApi : httpApi;
