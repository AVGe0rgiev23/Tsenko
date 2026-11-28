"use client";

// Functional city picker. Styling waits for the design discussion.

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { City } from "@/lib/api/types";
import { setCityCode, useCityCode } from "@/lib/city";

export function CityPicker() {
  const selected = useCityCode();
  const [cities, setCities] = useState<City[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getCities()
      .then((list) => {
        if (!cancelled) setCities(list);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Грешка при зареждане.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!cities) return <p>Зареждане на градовете…</p>;

  return (
    <label>
      Град{" "}
      <select value={selected ?? ""} onChange={(e) => setCityCode(e.target.value)}>
        <option value="" disabled>
          Избери град
        </option>
        {cities.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}
