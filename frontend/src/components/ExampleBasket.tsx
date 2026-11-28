"use client";

// Home-page hero: the staple product list as one example basket, shown on the scale.

import { useEffect, useState } from "react";
import { ArrowIcon, ButtonLink } from "@/components/ui/Button";
import { HeroNumber } from "@/components/ui/HeroNumber";
import { Mascot } from "@/components/ui/Mascot";
import { PriceScale } from "@/components/ui/PriceScale";
import { api } from "@/lib/api/client";
import type { BasketResponse } from "@/lib/api/types";
import { DEFAULT_CITY, useCityCode } from "@/lib/city";
import { formatDate, formatEur } from "@/lib/format";

export function HomeHero() {
  const city = useCityCode() ?? DEFAULT_CITY;
  // key: start fresh (loading state) whenever the city changes.
  return <ExampleBasket key={city} city={city} />;
}

function ExampleBasket({ city }: { city: string }) {
  const [result, setResult] = useState<BasketResponse | null>(null);
  const [productCount, setProductCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getProducts(city)
      .then((res) => {
        if (cancelled) return null;
        setProductCount(res.products.length);
        return api.postBasket({
          city,
          items: res.products.map((p) => ({ product_id: p.id, quantity: 1 })),
        });
      })
      .then((basket) => {
        if (!cancelled && basket) setResult(basket);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Грешка при зареждане.");
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  const complete = result?.stores.filter((s) => s.coverage === 1) ?? [];
  const partial = result?.stores.filter((s) => s.coverage < 1) ?? [];
  const spread = complete.reduce<number | null>(
    (max, s) => (s.overpay_vs_cheapest !== null && (max === null || s.overpay_vs_cheapest > max) ? s.overpay_vs_cheapest : max),
    null,
  );

  return (
    <div className="flex flex-col gap-14">
      <section className="grid grid-cols-[minmax(0,1fr)] items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-8">
          {error ? (
            <p role="alert" className="text-hot">
              {error}
            </p>
          ) : !result ? (
            <p className="text-muted">Сравняваме цените…</p>
          ) : spread === null ? (
            <HeroNumber
              label={`Примерна кошница · ${result.city.name}`}
              value="—"
              caption="Днес няма магазин с всички продукти от кошницата, затова не сравняваме."
            />
          ) : (
            <HeroNumber
              label={`Една и съща кошница · ${productCount} продукта · ${result.city.name}`}
              value={formatEur(spread)}
              caption={`разлика между най-евтиния и най-скъпия магазин в ${result.city.name} на ${formatDate(result.date)}.`}
            />
          )}
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/basket">
              Сглоби своя кошница <ArrowIcon />
            </ButtonLink>
            <ButtonLink href="/receipt" variant="secondary">
              Провери касова бележка
            </ButtonLink>
          </div>
        </div>
        <div className="order-first lg:order-none">
          <Mascot />
        </div>
      </section>

      {result && complete.length > 0 ? (
        <section aria-labelledby="scale-title" className="flex flex-col gap-6 border-t border-line pt-8">
          <h2 id="scale-title" className="text-[13px] font-semibold text-muted">
            Цена на пълната кошница по магазини
          </h2>
          <PriceScale
            stores={complete.map((s) => ({ id: s.store.id, label: s.store.chain, total: s.total }))}
            spread={spread}
          />
          {partial.length > 0 ? (
            <p className="text-[15px] text-muted">
              Не са на скалата, защото нямат всички продукти:{" "}
              {partial.map((s) => `${s.store.chain} (${formatEur(s.total)})`).join(", ")}.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
