"use client";

import type { ReactNode } from "react";
import { CountUp, FadeUp, GrowBar, StrikeThrough } from "@/components/motion/Motion";
import { dirty, myth, promo, SOURCE } from "@/content/facts";
import { brand } from "@/design/brand";

const eur = (v: number) => new Intl.NumberFormat("bg-BG", { minimumFractionDigits: 2 }).format(v);
const num = (v: number) => v.toLocaleString("bg-BG");

export function Findings() {
  return (
    <section id="findings" aria-labelledby="findings-title" className="flex scroll-mt-24 flex-col gap-6">
      <FadeUp className="flex flex-col gap-4 pb-6">
        <p className="text-[13px] font-semibold text-accent">Какво изрови {brand.mascotName}</p>
        <h2
          id="findings-title"
          className="max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] lg:text-[56px]"
        >
          {brand.mascotName} прерови 1,1 милиона реда държавни данни. Ето какво изрови.
        </h2>
      </FadeUp>

      <Finding
        index="01"
        mascot="„Промоция“, по-скъпа от редовната цена? Сериозно?!"
        title={<>„Промоции“, по-скъпи от редовната цена</>}
        source={`архив ${promo.date}`}
        figure={
          <div className="flex flex-col gap-5">
            <p className="text-[13px] font-semibold text-muted">
              Пример: {promo.example.product}, {promo.example.chain}
            </p>
            <Bar label="Редовна цена" value={`${eur(promo.example.regular)} €`} fraction={promo.example.regular / promo.example.promo} tone="muted" />
            <Bar label="„Промоция“" value={`${eur(promo.example.promo)} €`} fraction={1} tone="hot" delay={0.25} />
          </div>
        }
      >
        <BigNumber>
          <CountUp value={promo.products} />
        </BigNumber>
        <p className="text-lg leading-relaxed">
          продукта с „промоционална“ цена, по-висока от редовната — в{" "}
          <b>
            <CountUp value={promo.stores} />
          </b>{" "}
          магазина. Още <b>{num(promo.equalRows)}</b> реда са с „промоция“, равна на редовната цена.
        </p>
        <p className="text-[15px] text-muted">
          Най-вероятно грешки при подаването. Но никой не ги е хванал.
        </p>
      </Finding>

      <Finding
        index="02"
        mascot="Цена: 0,00 €. Ако беше вярно, щях да напълня цялата кошница."
        title="Държавните данни са мръсни"
        source={`архиви ${dirty.date} и ${dirty.recheck.date}`}
        figure={
          <dl className="grid grid-cols-2 gap-x-8 gap-y-6">
            <Stat value={dirty.zeroPrices} label="цени, равни на нула" />
            <Stat value={dirty.nonNumericPrices} label="„цени“, които не са числа" />
            <Stat value={dirty.duplicateRows} label="дублирани реда" />
            <Stat value={dirty.brokenHeaderFiles} label="файла със счупени заглавия" />
            <div className="col-span-2 flex flex-col gap-1 border-t border-line pt-5">
              <dt className="order-2 text-[15px] text-muted">
                категория в данните — при официални категории от 1 до 101
              </dt>
              <dd className="order-1 text-3xl font-extrabold tracking-tight text-hot">„{dirty.junkCategory}“</dd>
            </div>
          </dl>
        }
      >
        <BigNumber tone="hot">
          <CountUp value={dirty.recheck.zeroPrices} />
        </BigNumber>
        <p className="text-lg leading-relaxed">
          нулеви цени на {dirty.recheck.date}. <b>{dirty.recheck.zeroPricesKaufland}</b> от тях са в данните на
          Kaufland.
        </p>
        <p className="text-[15px] text-muted">
          Това е официалният източник за цените в страната. Публикува се с грешките.
        </p>
      </Finding>

      <Finding
        index="03"
        mascot="Не е по-скъпо в Бургас. По-скъпо е през улицата."
        title={
          <>
            <StrikeThrough>„В Бургас е по-скъпо, отколкото в София.“</StrikeThrough>{" "}
            <span className="text-accent">Не е.</span>
          </>
        }
        source={`архив ${myth.date}, един и същ код на продукта`}
        figure={
          <div className="flex flex-col gap-6">
            <p className="text-[13px] font-semibold text-muted">Същият продукт на същата верига: Бургас срещу София</p>
            <Bar label="Lidl" value={`${num(myth.lidl.same)} от ${num(myth.lidl.total)} еднакви`} fraction={myth.lidl.same / myth.lidl.total} tone="accent" />
            <Bar
              label="Kaufland"
              value={`${num(myth.kaufland.same)} от ${num(myth.kaufland.total)} еднакви`}
              fraction={myth.kaufland.same / myth.kaufland.total}
              tone="accent"
              delay={0.15}
            />
            <BillaBar />
          </div>
        }
      >
        <BigNumber>
          <CountUp value={100} suffix="%" />
        </BigNumber>
        <p className="text-lg leading-relaxed">
          от продуктите на Lidl струват еднакво в Бургас и в София. При Kaufland — всички без един.
        </p>
        <p className="text-[15px] text-muted">
          Разликата не е между градовете. Тя е между веригите — на една и съща улица.
        </p>
      </Finding>
    </section>
  );
}

// ---------------------------------------------------------------------------

function Finding({
  index,
  mascot,
  title,
  source,
  figure,
  children,
}: {
  index: string;
  mascot: string;
  title: ReactNode;
  source: string;
  figure: ReactNode;
  children: ReactNode;
}) {
  return (
    <article data-mascot={mascot} className="grid grid-cols-[minmax(0,1fr)] gap-10 border-t border-line py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
      <FadeUp className="flex flex-col gap-5">
        <p className="text-[13px] font-semibold text-muted">{index}</p>
        <h3 className="text-[28px] font-extrabold leading-tight tracking-tight lg:text-4xl">{title}</h3>
        {children}
        <a href={SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-[13px] text-muted underline hover:text-fg">
          Източник: {SOURCE.name}, {source}
        </a>
      </FadeUp>
      <FadeUp delay={0.15} className="self-center rounded-xl bg-surface p-6 lg:p-8">
        {figure}
      </FadeUp>
    </article>
  );
}

function BigNumber({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "hot" }) {
  return (
    <p
      className={`text-[96px] font-extrabold leading-[0.9] tracking-[-0.05em] lg:text-[128px] ${
        tone === "hot" ? "text-hot" : "text-accent"
      }`}
    >
      {children}
    </p>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="order-2 text-[15px] text-muted">{label}</dt>
      <dd className="order-1 text-4xl font-extrabold tracking-tight">
        <CountUp value={value} />
      </dd>
    </div>
  );
}

const TONE = { accent: "bg-accent", hot: "bg-hot", muted: "bg-muted" } as const;

function Bar({
  label,
  value,
  fraction,
  tone,
  delay = 0,
}: {
  label: string;
  value: string;
  fraction: number;
  tone: keyof typeof TONE;
  delay?: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-4 text-[15px]">
        <span className="font-semibold">{label}</span>
        <span className="font-extrabold">{value}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-line">
        <GrowBar fraction={fraction} className={`rounded-full ${TONE[tone]}`} delay={delay} />
      </div>
    </div>
  );
}

function BillaBar() {
  const { same, cheaperInBurgas, pricierInBurgas } = myth.billa;
  const total = same + cheaperInBurgas + pricierInBurgas;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between gap-4 text-[15px]">
        <span className="font-semibold">Billa</span>
        <span className="font-extrabold">{num(total)} продукта</span>
      </div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-line">
        <div style={{ width: `${(same / total) * 100}%` }}>
          <GrowBar fraction={1} className="bg-accent" delay={0.3} />
        </div>
        <div style={{ width: `${(cheaperInBurgas / total) * 100}%` }}>
          <GrowBar fraction={1} className="bg-cool" delay={0.7} />
        </div>
        <div style={{ width: `${Math.max(0.4, (pricierInBurgas / total) * 100)}%` }}>
          <GrowBar fraction={1} className="bg-hot" delay={1} />
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
        <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent" />{num(same)} еднакви</li>
        <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-cool" />{num(cheaperInBurgas)} по-евтини в Бургас</li>
        <li className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-hot" />{pricierInBurgas} по-скъп в Бургас</li>
      </ul>
    </div>
  );
}
