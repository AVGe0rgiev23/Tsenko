"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { City } from "@/lib/api/types";
import { DEFAULT_CITY, setCityCode, useCityCode } from "@/lib/city";

export function CityPicker() {
  const selected = useCityCode() ?? DEFAULT_CITY;
  const [cities, setCities] = useState<City[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getCities()
      .then((list) => {
        if (!cancelled) setCities(list);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="text-[13px] text-hot">Градовете не се заредиха.</p>;

  return (
    <label className="flex items-center gap-2 text-[13px] font-semibold text-muted">
      Град
      <span className="relative">
        <select
          value={selected}
          onChange={(e) => setCityCode(e.target.value)}
          disabled={!cities}
          className="min-h-11 appearance-none rounded-[10px] bg-surface py-2 pl-4 pr-10 text-[15px] font-semibold text-fg"
        >
          {cities ? (
            cities.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))
          ) : (
            <option value={selected}>Зареждане…</option>
          )}
        </select>
        <svg
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </label>
  );
}
