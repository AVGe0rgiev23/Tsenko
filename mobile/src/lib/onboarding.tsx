import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'tsenko.onboarded';

type OnboardingValue = {
  /** False until the saved flag has been read; the splash screen waits for it. */
  ready: boolean;
  /** True once the person has seen the first-open screen. */
  done: boolean;
  finish: () => void;
  /** Show the first-open screen again (from „За Ценко“). */
  reset: () => void;
};

const OnboardingContext = createContext<OnboardingValue | null>(null);

/** Remembers on the phone whether the first-open screen was shown. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => setDone(v === '1'))
      .catch(() => setDone(true)) // storage broken: never trap the person on the first screen
      .finally(() => setReady(true));
  }, []);

  const finish = useCallback(() => {
    setDone(true);
    AsyncStorage.setItem(STORAGE_KEY, '1').catch(() => {});
  }, []);

  const reset = useCallback(() => {
    setDone(false);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }, []);

  const value = useMemo(() => ({ ready, done, finish, reset }), [ready, done, finish, reset]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used inside <OnboardingProvider>');
  return ctx;
}
