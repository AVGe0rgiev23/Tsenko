import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api } from '@/lib/api/client';
import type { City } from '@/lib/api/types';

// The selected city: saved on the phone, Бургас until the person picks another.
// Screens read it with useCity(); the picker uses useCitySelection().

const KEY = 'tsenko.city'; // same key as the website
export const DEFAULT_CITY: City = { code: '07079', name: 'Бургас' };

type CitySelection = {
  city: City;
  setCity: (city: City) => void;
  /** Cities that have data (GET /cities), sorted by name; null while loading. */
  cities: City[] | null;
  /** Bulgarian message when the list could not be loaded. */
  error: string | null;
  reload: () => void;
};

const CityContext = createContext<CitySelection | null>(null);

export function CityProvider({ children }: { children: ReactNode }) {
  const [city, setCityState] = useState<City>(DEFAULT_CITY);
  const [cities, setCities] = useState<City[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // The saved choice (stored as the ЕКАТТЕ code; the name comes from the list).
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((code) => {
        if (code) setCityState((c) => (c.code === code ? c : { code, name: c.name }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .getCities()
      .then((list) => {
        if (cancelled) return;
        const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, 'bg'));
        setCities(sorted);
        setError(null);
        setCityState((c) => sorted.find((x) => x.code === c.code) ?? c);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Градовете не се заредиха.');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const setCity = useCallback((c: City) => {
    setCityState(c);
    AsyncStorage.setItem(KEY, c.code).catch(() => {});
  }, []);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo(() => ({ city, setCity, cities, error, reload }), [city, setCity, cities, error, reload]);
  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}

/** The selected city, e.g. { code: '07079', name: 'Бургас' }. Pass city.code to the API. */
export function useCity(): City {
  return useCitySelection().city;
}

/** Everything the city picker needs: the city, setCity and the list from GET /cities. */
export function useCitySelection(): CitySelection {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used inside <CityProvider>');
  return ctx;
}
