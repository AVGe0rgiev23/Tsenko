import type { ApiErrorCode } from './types';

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
