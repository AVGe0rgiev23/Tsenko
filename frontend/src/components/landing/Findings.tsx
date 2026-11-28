"use client";

// „Какво изрови Ценко“: the three findings that matter, as three numbers in one row.
// Short on purpose: the site is walked through in about two minutes of the pitch.
// Numbers and wording follow the archive check in PR #55 (data/README.md).

import Image from "next/image";
import type { ReactNode } from "react";
import { CountUp, FadeUp } from "@/components/motion/Motion";
import { dirty, myth, promo, SOURCE } from "@/content/facts";
import { brand } from "@/design/brand";

const eur = (v: number) => new Intl.NumberFormat("bg-BG", { minimumFractionDigits: 2 }).format(v);
const num = (v: number) => v.toLocaleString("bg-BG");

export function Findings() {
  return (
    <section
      id="findings"
      aria-labelledby="findings-title"
      data-mascot="„Промоция“, по-скъпа от редовната цена? Сериозно?!"
      data-mood="angry"
      className="flex scroll-mt-24 flex-col gap-10"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-6">
        <FadeUp className="flex flex-col gap-3">
          <p className="text-[13px] font-semibold text-accent">Какво изрови {brand.mascotName}</p>
          <h2 id="findings-title" className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] lg:text-[52px]">
            Три неща в държавните архиви, които всеки може да провери.
          </h2>
        </FadeUp>
        {/* Ценко in full: checked the data, not impressed. Mint outline = the sticker look of the basket mascot. */}
        <FadeUp delay={0.2} className="relative -mb-6 self-end">
          <p className="absolute -left-2 -top-3 z-10 -translate-x-full whitespace-nowrap rounded-2xl rounded-br-sm border border-line bg-surface px-3 py-2 text-[14px] font-semibold shadow-lg max-sm:hidden">
            Проверих. Не съм впечатлен.
          </p>
          <div className="mascot-float">
            <Image
              src={brand.mascotStandingSrc}
              alt={brand.mascotStandingAlt}
              width={740}
              height={1000}
              sizes="(min-width: 1024px) 190px, 110px"
              className="h-[150px] w-auto select-none [filter:drop-shadow(2px_0_0_#C0D9D3)_drop-shadow(-2px_0_0_#C0D9D3)_drop-shadow(0_2px_0_#C0D9D3)_drop-shadow(0_-2px_0_#C0D9D3)] lg:h-[260px]"
              draggable={false}
            />
          </div>
        </FadeUp>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-3">
        <Stat
          value={<CountUp value={promo.products} />}
          title="„промоции“, по-скъпи от редовната цена"
          text={`В ${promo.stores} магазина. Например ${promo.example.product}, ${promo.example.chain}: ${eur(
            promo.example.regular,
          )} € редовна, ${eur(promo.example.promo)} € „промоция“ (ред ${num(promo.example.row)}).`}
          delay={0}
        />
        <Stat
          tone="hot"
          value={<CountUp value={dirty.recheck.zeroPrices} />}
          title={`цени, равни на нула, на ${dirty.recheck.date}`}
          text={`${dirty.recheck.zeroPricesKaufland} от тях в данните на една верига. Така са в публикувания архив на КЗП.`}
          delay={0.12}
        />
        <Stat
          value={<CountUp value={100} suffix="%" />}
          title="еднаква най-ниска цена в Бургас и София"
          text={`Lidl: ${num(myth.lidl.same)} от ${num(myth.lidl.total)} продукта, Kaufland: ${num(
            myth.kaufland.same,
          )} от ${num(myth.kaufland.total)}. Същият код, същата верига, ${myth.date}.`}
          delay={0.24}
        />
      </div>

      <p className="text-[13px] text-muted">
        Източник: {SOURCE.name}, архиви{" "}
        <a href={SOURCE.archive26} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">
          {promo.date}
        </a>{" "}
        и{" "}
        <a href={SOURCE.archive27} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">
          {dirty.recheck.date}
        </a>
      </p>
    </section>
  );
}

function Stat({
  value,
  title,
  text,
  tone = "accent",
  delay,
}: {
  value: ReactNode;
  title: string;
  text: string;
  tone?: "accent" | "hot";
  delay: number;
}) {
  return (
    <FadeUp delay={delay} className="flex flex-col gap-3 rounded-2xl bg-surface p-6 lg:p-8">
      <p
        className={`text-[80px] font-extrabold leading-[0.9] tracking-[-0.05em] lg:text-[104px] ${
          tone === "hot" ? "text-hot" : "text-accent"
        }`}
      >
        {value}
      </p>
      <h3 className="text-xl font-extrabold leading-snug tracking-tight">{title}</h3>
      <p className="text-[15px] leading-relaxed text-muted">{text}</p>
    </FadeUp>
  );
}
