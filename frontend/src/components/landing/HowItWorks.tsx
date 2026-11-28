"use client";

// „Как работи“: a pinned section where vertical scroll moves three panels sideways.
// Each panel has a phone with a C2 screen of the app.
// Screens 1 and 3 use verified data; screen 2 is labelled as example data.

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { butter, dirty, promo } from "@/content/facts";
import { brand } from "@/design/brand";

const M = brand.mascotName;

const eur = (v: number) => new Intl.NumberFormat("bg-BG", { minimumFractionDigits: 2 }).format(v);

const PANELS = [
  {
    n: "01",
    wants: `${M} иска да знаеш колко надплащаш`,
    title: "Моята кошница",
    text: "Избираш града и продуктите. Ценко показва колко струва кошницата във всеки магазин — и колко надплащаш в най-скъпия.",
    note: `Реални цени, архив ${butter.date}`,
    screen: <BasketScreen />,
  },
  {
    n: "02",
    wants: `${M} проверява бележката ти ред по ред`,
    title: "Бележката не лъже",
    text: "Снимаш касовата бележка. Ценко сравнява всеки ред с цената, която същият магазин е обявил пред държавата за същия ден.",
    note: "Примерен екран, примерни данни",
    screen: <ReceiptScreen />,
  },
  {
    n: "03",
    wants: `${M} следи държавните данни вместо теб`,
    title: "Одит на държавата",
    text: "Всеки ден: нулеви цени, счупени файлове, „промоции“ над редовната цена. Всяко нещо води до реда в държавния файл.",
    note: `Реални находки, архиви ${dirty.date} и ${dirty.recheck.date}`,
    screen: <AuditScreen />,
  },
];

export function HowItWorks() {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -range]);
  const tilt = useTransform(scrollYProgress, [0, 1], [7, -7]);

  useEffect(() => {
    const measure = () => {
      if (trackRef.current) setRange(Math.max(0, trackRef.current.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const intro = (
    <div className="flex w-[min(82vw,440px)] shrink-0 flex-col gap-5">
      <p className="text-[13px] font-semibold text-accent">Приложението · с какво помага {M}</p>
      <h2 id="how-title" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] lg:text-[56px]">
        {M} помага в три неща.
      </h2>
      <p className="text-lg text-muted">Скролвай →</p>
    </div>
  );

  if (reduce) {
    return (
      <section id="how" data-mascot="Снимай бележката. Аз ще проверя всеки ред." data-mood="happy" aria-labelledby="how-title" className="flex scroll-mt-24 flex-col gap-16">
        {intro}
        {PANELS.map((p) => (
          <Panel key={p.n} {...p} tilt={null} />
        ))}
        <Roadmap />
      </section>
    );
  }

  return (
    <section
      id="how"
      ref={sectionRef}
      data-mascot="Снимай бележката. Аз ще проверя всеки ред." data-mood="happy"
      aria-labelledby="how-title"
      className="relative mx-[calc(50%-50vw)] h-[360vh] w-screen"
    >
      <div className="sticky top-0 flex h-dvh items-center overflow-hidden">
        <motion.div
          ref={trackRef}
          className="flex w-max items-center gap-16 pl-[max(1.25rem,calc((100vw-72rem)/2+2rem))] pr-[8vw] lg:gap-28"
          style={{ x }}
        >
          {intro}
          {PANELS.map((p) => (
            <Panel key={p.n} {...p} tilt={tilt} />
          ))}
          <Roadmap />
        </motion.div>
      </div>
    </section>
  );
}

// Ideas from the team brief ("Possible extras") — shown as the next version, not as done.
const NEXT = [
  { title: "История на цената", text: "Как се е движила цената на продукта. Архивите стигат до ноември 2025." },
  { title: "Кой вдигна цените", text: "Седмичен списък с поскъпванията по вериги." },
  { title: "Сигнал за по-евтино", text: "Известие, когато продукт от кошницата ти поевтинее другаде." },
  { title: "Карта за споделяне", text: "„Надплащам толкова на седмица“ — с числата от твоята кошница." },
];

function Roadmap() {
  return (
    <article className="flex w-[min(86vw,560px)] shrink-0 flex-col gap-6">
      <p className="text-[13px] font-semibold text-accent">Следващата версия</p>
      <h3 className="text-3xl font-extrabold tracking-tight lg:text-4xl">Какво още ще прави {M}</h3>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        {NEXT.map((item) => (
          <li key={item.title} className="flex flex-col gap-1 rounded-xl border border-line p-4">
            <span className="font-extrabold">{item.title}</span>
            <span className="text-[14px] leading-snug text-muted">{item.text}</span>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted">Идеи от плана на отбора, след хакатона.</p>
    </article>
  );
}

function Panel({
  n,
  wants,
  title,
  text,
  note,
  screen,
  tilt,
}: {
  n: string;
  wants: string;
  title: string;
  text: string;
  note: string;
  screen: ReactNode;
  tilt: MotionValue<number> | null;
}) {
  return (
    <article className="flex w-[min(86vw,820px)] shrink-0 flex-col items-start gap-8 md:flex-row md:items-center md:gap-14">
      <motion.div style={tilt ? { rotate: tilt } : undefined} className="shrink-0">
        <Phone>{screen}</Phone>
        <p className="mt-4 text-center text-[12px] text-muted">{note}</p>
      </motion.div>
      <div className="flex max-w-sm flex-col gap-4">
        <p className="text-[13px] font-semibold text-accent">{n} · {wants}</p>
        <h3 className="text-3xl font-extrabold tracking-tight lg:text-4xl">{title}</h3>
        <p className="text-lg leading-relaxed">{text}</p>
      </div>
    </article>
  );
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[480px] w-[236px] rounded-[42px] border-[9px] border-black bg-bg shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-line lg:h-[560px] lg:w-[276px]">
      <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" aria-hidden="true" />
      <div className="flex h-full flex-col gap-4 overflow-hidden rounded-[33px] px-4 pb-4 pt-10 text-fg">{children}</div>
    </div>
  );
}

function ScreenHeader({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-center justify-between text-[11px] font-semibold">
      <span className="text-[13px] font-extrabold">{left}</span>
      <span className="rounded-md bg-surface px-2 py-1">{right}</span>
    </div>
  );
}

function BasketScreen() {
  return (
    <>
      <ScreenHeader left="Ценко" right="Бургас" />
      <p className="text-[10px] font-semibold text-muted">Твоята кошница · 1 продукт</p>
      <p className="text-[46px] font-extrabold leading-none tracking-[-0.05em] text-accent">{eur(butter.diff)} €</p>
      <p className="text-[11px] leading-snug">разлика за {butter.product.toLowerCase()} между тези два магазина.</p>
      <div className="relative mt-2 h-14">
        <div className="absolute left-[12%] right-[12%] top-1 h-3 rounded-t border-2 border-b-0 border-accent" />
        <div className="absolute inset-x-0 top-[22px] h-0.5 bg-line" />
        <span className="absolute left-[12%] top-[17px] h-3 w-3 -translate-x-1/2 rounded-full bg-cool" />
        <span className="absolute left-[88%] top-[17px] h-3 w-3 -translate-x-1/2 rounded-full bg-hot" />
        <span className="absolute left-0 top-9 text-[11px] font-extrabold">{eur(butter.low.price)} €</span>
        <span className="absolute right-0 top-9 text-[11px] font-extrabold text-hot">{eur(butter.high.price)} €</span>
      </div>
      <div className="flex justify-between text-[10px] text-muted">
        <span>{butter.low.chain}</span>
        <span>{butter.high.chain}</span>
      </div>
      <div className="mt-auto rounded-xl bg-accent py-3 text-center text-[12px] font-extrabold text-on-accent">Добави продукт</div>
    </>
  );
}

function ReceiptScreen() {
  const lines: [string, string, string][] = [
    ["Масло 125 г", "съвпада", ""],
    ["Мляко 1 л ×2", "+0,40", "hot"],
    ["Хляб 500 г", "закръгляне", "muted"],
    ["Торбичка", "не се брои", "muted"],
  ];
  return (
    <>
      <ScreenHeader left="Бележка" right="Billa" />
      <p className="text-[10px] font-semibold text-muted">Над обявеното пред КЗП</p>
      <p className="text-[46px] font-extrabold leading-none tracking-[-0.05em] text-hot">+0,40 €</p>
      <p className="text-[11px]">1 от 3 продукта не съвпада.</p>
      <ul className="flex flex-col">
        {lines.map(([name, status, tone]) => (
          <li key={name} className="flex justify-between border-b border-line py-2 text-[11px]">
            <span>{name}</span>
            <span className={tone === "hot" ? "font-extrabold text-hot" : tone === "muted" ? "text-muted" : ""}>{status}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto rounded-xl border border-accent py-3 text-center text-[12px] font-extrabold text-accent">
        Изтегли доказателство
      </div>
    </>
  );
}

function AuditScreen() {
  return (
    <>
      <ScreenHeader left="Одит" right={dirty.recheck.date} />
      <p className="text-[10px] font-semibold text-muted">Нулеви цени в държавните данни</p>
      <p className="text-[46px] font-extrabold leading-none tracking-[-0.05em] text-hot">{dirty.recheck.zeroPrices}</p>
      <p className="text-[11px]">{dirty.recheck.zeroPricesKaufland} от тях — в данните на Kaufland.</p>
      <ul className="flex flex-col">
        <li className="flex flex-col border-b border-line py-2 text-[11px]">
          <span className="font-extrabold">„Промоция“ над редовната цена</span>
          <span className="text-muted">
            {promo.example.product}, {promo.example.chain}: {eur(promo.example.promo)} &gt; {eur(promo.example.regular)} €
          </span>
        </li>
        <li className="flex flex-col border-b border-line py-2 text-[11px]">
          <span className="font-extrabold">Невъзможна категория</span>
          <span className="text-muted">„{dirty.junkCategory}“ при категории 1–101</span>
        </li>
        <li className="flex flex-col py-2 text-[11px]">
          <span className="font-extrabold">Дублирани редове</span>
          <span className="text-muted">{dirty.duplicateRows.toLocaleString("bg-BG")} за един ден</span>
        </li>
      </ul>
    </>
  );
}
