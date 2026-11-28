import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, USE_MOCKS } from '@/lib/api/client';

// GET /health on app start (team doc §18.3). If it fails, every <Screen> shows
// „Сървърът не е достъпен“ with a retry button.

export type ServerStatus = 'checking' | 'up' | 'down';

type Value = { status: ServerStatus; usingMocks: boolean; recheck: () => void };
const ServerStatusContext = createContext<Value | null>(null);

export function ServerStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ServerStatus>('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api.health().then((ok) => {
      if (!cancelled) setStatus(ok ? 'up' : 'down');
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const recheck = useCallback(() => {
    setStatus('checking');
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ status, usingMocks: USE_MOCKS, recheck }), [status, recheck]);
  return <ServerStatusContext.Provider value={value}>{children}</ServerStatusContext.Provider>;
}

export function useServerStatus(): Value {
  const ctx = useContext(ServerStatusContext);
  if (!ctx) throw new Error('useServerStatus must be used inside <ServerStatusProvider>');
  return ctx;
}
