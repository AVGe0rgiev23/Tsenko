import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { colors, type Palette, type Scheme } from './tokens';

/** What the person chose. "system" follows the phone. */
export type ThemePreference = 'system' | 'dark' | 'light';

const STORAGE_KEY = 'tsenko.theme'; // same key as the website

type ThemeValue = {
  scheme: Scheme;
  palette: Palette;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  /** False until the saved choice has been read; the splash screen waits for it. */
  ready: boolean;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const device = useColorScheme();
  const [preference, setPref] = useState<ThemePreference>('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'dark' || v === 'light' || v === 'system') setPref(v);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPref(p);
    AsyncStorage.setItem(STORAGE_KEY, p).catch(() => {});
  }, []);

  // Dark is the default: light only when chosen, or when the phone asks for it.
  const scheme: Scheme = preference === 'system' ? (device === 'light' ? 'light' : 'dark') : preference;

  const value = useMemo(
    () => ({ scheme, palette: colors[scheme], preference, setPreference, ready }),
    [scheme, preference, setPreference, ready],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}

/** The colours of the current theme. */
export function usePalette(): Palette {
  return useTheme().palette;
}
