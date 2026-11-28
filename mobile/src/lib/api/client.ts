// The only place the app talks to the backend (three-layer rule).
//
// Minimal version so the screens can be built now. Г3 finishes it: X-Device-Id,
// GET /health on start, the shared error shape, and the city picker.
//
// EXPO_PUBLIC_API_URL = the backend (deployed HTTPS URL, or the laptop's IP in the
// demo fallback). Never localhost: a phone cannot reach it.
// Without it, or with EXPO_PUBLIC_USE_MOCKS=true, the app uses mock data.

import { Platform } from 'react-native';

import { ApiError } from './errors';
import { mockApi } from './mocks';
import type { AuditResponse, BasketRequest, BasketResponse, City, ProductsResponse, ReceiptResponse } from './types';

export { ApiError };

const BASE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export const USE_MOCKS = !BASE || process.env.EXPO_PUBLIC_USE_MOCKS === 'true';

const DEFAULT_TIMEOUT_MS = 15_000;
const RECEIPT_TIMEOUT_MS = 60_000; // AI reading is slow

/** multipart/form-data with the receipt photo in the field `photo` (team doc §18.4). */
async function receiptForm(photoUri: string): Promise<FormData> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    // In the browser the picker gives a blob: or data: URI; FormData needs the Blob itself.
    const blob = await (await fetch(photoUri)).blob();
    form.append('photo', blob, 'receipt.jpg');
  } else {
    // React Native's FormData takes {uri, name, type} for files.
    form.append('photo', { uri: photoUri, name: 'receipt.jpg', type: 'image/jpeg' } as unknown as Blob);
  }
  return form;
}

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
    res = await fetch(`${BASE}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError('Сървърът не е достъпен. Провери интернета и опитай пак.', null);
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    // The backend sends {"error": "...", "message": "<Bulgarian text>"}; show message as it is.
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(body?.message ?? `Сървърът върна грешка (${res.status}).`, res.status);
  }
  return res;
}

const httpApi = {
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

  getAudit: () => request<AuditResponse>('/audit'),
};

export type Api = typeof httpApi;

export const api: Api = USE_MOCKS ? mockApi : httpApi;
