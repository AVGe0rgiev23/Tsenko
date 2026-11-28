import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/client';

type Result<T> = { key: string; attempt: number; data?: T; error?: string };

export type RequestState<T> =
  | { status: 'loading'; data: null; error: null; reload: () => void }
  | { status: 'ok'; data: T; error: null; reload: () => void }
  | { status: 'error'; data: null; error: string; reload: () => void };

/**
 * Loads something from the API, with loading / error / retry.
 * `key` says what is loaded (e.g. the city code): when it changes, it loads again.
 */
export function useRequest<T>(load: () => Promise<T>, key: string): RequestState<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let cancelled = false;
    loadRef
      .current()
      .then((data) => {
        if (!cancelled) setResult({ key, attempt, data });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const error = e instanceof ApiError ? e.message : 'Нещо се обърка. Опитай пак.';
        setResult({ key, attempt, error });
      });
    return () => {
      cancelled = true;
    };
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((a) => a + 1), []);

  // A result for an older key or attempt counts as still loading.
  const current = result && result.key === key && result.attempt === attempt ? result : null;
  if (!current) return { status: 'loading', data: null, error: null, reload };
  if (current.error !== undefined) return { status: 'error', data: null, error: current.error, reload };
  return { status: 'ok', data: current.data as T, error: null, reload };
}
