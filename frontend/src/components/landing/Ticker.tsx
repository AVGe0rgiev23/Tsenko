import { daily } from "@/content/facts";

const fmt = (n: number) => n.toLocaleString("bg-BG");

const ITEMS = [
  `${fmt(daily.rows)} цени на ден`,
  `${fmt(daily.stores)} магазина`,
  `${fmt(daily.settlements)} населени места`,
  `${fmt(daily.files)} файла от веригите`,
  `${daily.burgasChains} вериги в Бургас`,
  `${daily.burgasStores} магазина в Бургас`,
];

/** A news-ticker strip of the real daily numbers. Pauses on hover and with reduced motion. */
export function Ticker() {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {ITEMS.map((item) => (
        <li key={item} className="flex items-center whitespace-nowrap">
          <span>{item}</span>
          <span className="mx-6 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker group relative -mx-5 overflow-hidden border-y border-line py-4 text-[15px] font-extrabold lg:-mx-8">
      <p className="sr-only">Данни от един ден ({daily.date}):</p>
      <div className="ticker-track flex w-max group-hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
