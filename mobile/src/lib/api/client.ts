// The only place the app talks to the backend (three-layer rule, team doc §14).
//
// EXPO_PUBLIC_API_URL = the backend (deployed HTTPS URL, or the laptop's IP in the
// demo fallback). Never localhost: a phone cannot reach it.
// Without it, or with EXPO_PUBLIC_USE_MOCKS=true, the app uses mock data.
//
// Team doc §18.3: every request sends X-Device-Id; errors come as
// {"error": "<code>", "message": "<Bulgarian text>"} and the app shows `message` as it is.

import { getDeviceId } from '@/lib/deviceId';

import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { ApiError } from './errors';
import { mockApi } from './mocks';
import type {
  ApiErrorBody,
  AuditKind,
  AuditResponse,
  BasketRequest,
  BasketResponse,
  City,
  ProductsResponse,
  ReceiptResponse,
} from './types';

export { ApiError };
export type { ApiErrorKind } from './errors';

// Static `process.env.EXPO_PUBLIC_…` references: Expo inlines them at build time.
const BASE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';

export const USE_MOCKS = !BASE || process.env.EXPO_PUBLIC_USE_MOCKS === 'true';

const DEFAULT_TIMEOUT_MS = 15_000;
const RECEIPT_TIMEOUT_MS = 60_000; // AI reading is slow (team doc §18.3)
const HEALTH_TIMEOUT_MS = 5_000;

/** multipart/form-data with the receipt photo in the field `photo` (team doc §18.4). */
async function receiptForm(photoUri: string): Promise<FormData> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    // In the browser the picker gives a blob: or data: URI; FormData needs the Blob itself.
    const blob = await (await fetch(photoUri)).blob();
    form.append('photo', blob, 'receipt.jpg');
  } else {
    // Expo replaces fetch with expo/fetch, which rejects React Native's {uri, name, type}
    // parts ("Unsupported FormDataPart"). It reads an expo-file-system File (bytes, name, type).
    form.append('photo', new File(photoUri) as unknown as Blob);
  }
  return form;
}

const OFFLINE = 'Сървърът не е достъпен. Провери интернета и опитай пак.';
const TIMEOUT = 'Сървърът отговаря твърде бавно. Опитай пак.';

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const res = await send(path, init, timeoutMs);
  return (await res.json()) as T;
}

/** fetch with a timeout; throws ApiError with the backend's Bulgarian message when not ok. */
async function send(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    const headers = { ...(init.headers as Record<string, string> | undefined), 'X-Device-Id': await getDeviceId() };
    res = await fetch(`${BASE}${path}`, { ...init, headers, signal: controller.signal });
  } catch (e) {
    // The user sees "offline"; the real cause (e.g. a bad request body) goes to the dev console.
    if (__DEV__) console.warn(`[api] ${init.method ?? 'GET'} ${path} failed:`, e);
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
  return res;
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

  postReceipt: async (photoUri: string) =>
    request<ReceiptResponse>('/receipt', { method: 'POST', body: await receiptForm(photoUri) }, RECEIPT_TIMEOUT_MS),

  /**
   * POST /receipt?format=png: the same photo, answered with the evidence card as a PNG
   * (photo, date, matched lines with their source). The backend reuses the cached
   * result for the same photo, so this costs no second AI reading.
   */
  postReceiptEvidence: async (photoUri: string): Promise<ArrayBuffer> => {
    const res = await send(
      '/receipt?format=png',
      { method: 'POST', body: await receiptForm(photoUri) },
      RECEIPT_TIMEOUT_MS,
    );
    return res.arrayBuffer();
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
