// The signature graphic of C2: stores as dots on a line from cheap to expensive,
// with a bracket between the cheapest and the most expensive one.
// Only geometry is computed here; every money value shown comes from the backend.

import { formatEur } from "@/lib/format";

export interface ScaleStore {
  id: string;
  label: string; // e.g. chain name
  total: number; // EUR, complete baskets only
}

export function PriceScale({
  stores,
  spread,
}: {
  stores: ScaleStore[];
  /** Most expensive − cheapest, as returned by the backend (overpay_vs_cheapest). */
  spread: number | null;
}) {
  if (stores.length === 0) return null;

  const sorted = [...stores].sort((a, b) => a.total - b.total);
  const cheapest = sorted[0];
  const priciest = sorted[sorted.length - 1];

  const lo = Math.floor(cheapest.total);
  let hi = Math.ceil(priciest.total);
  if (hi === lo) hi = lo + 1;
  const step = hi - lo > 6 ? 2 : 1;
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] !== hi) {
    hi = ticks[ticks.length - 1] + step;
    ticks.push(hi);
  }
  const pos = (v: number) => ((v - lo) / (hi - lo)) * 100;

  const summary = `Цени на пълната кошница: от ${formatEur(cheapest.total)} (${cheapest.label}) до ${formatEur(
    priciest.total,
  )} (${priciest.label}).`;

  return (
    <figure className="flex flex-col gap-3">
      <div role="img" aria-label={summary} className="relative h-20">
        {spread !== null && sorted.length > 1 ? (
          <>
            <div
              className="absolute top-2 h-7 rounded-t-md border-2 border-b-0 border-accent"
              style={{ left: `${pos(cheapest.total)}%`, width: `${pos(priciest.total) - pos(cheapest.total)}%` }}
            />
            <span
              className="absolute top-0 -translate-x-1/2 -translate-y-1/2 bg-bg px-2 text-[15px] font-extrabold text-accent"
              style={{ left: `${(pos(cheapest.total) + pos(priciest.total)) / 2}%` }}
            >
              +{formatEur(spread)}
            </span>
          </>
        ) : null}
        <div className="absolute inset-x-0 top-[46px] h-0.5 bg-line" />
        {sorted.map((s) => {
          const isEnd = s === cheapest || s === priciest;
          return (
            <span
              key={s.id}
              className={`absolute -translate-x-1/2 rounded-full ${
                isEnd ? "top-[38px] h-[18px] w-[18px]" : "top-[42px] h-2.5 w-2.5 bg-muted"
              } ${s === cheapest ? "bg-fg" : ""} ${s === priciest && s !== cheapest ? "bg-hot" : ""}`}
              style={{ left: `${pos(s.total)}%` }}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] text-muted" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t}>{t} €</span>
        ))}
      </div>
      <figcaption className="flex justify-between gap-4">
        <span className="flex flex-col">
          <span className="text-xl font-extrabold">{formatEur(cheapest.total)}</span>
          <span className="text-[13px] text-muted">{cheapest.label} · най-евтино</span>
        </span>
        {priciest !== cheapest ? (
          <span className="flex flex-col items-end">
            <span className="text-xl font-extrabold">{formatEur(priciest.total)}</span>
            <span className="text-[13px] text-muted">{priciest.label} · най-скъпо</span>
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
