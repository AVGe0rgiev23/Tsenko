"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ArrowIcon } from "@/components/ui/Button";
import { LiveMascot } from "@/components/ui/Mascot";
import { CountUp, EASE_OUT, RevealWords } from "@/components/motion/Motion";
import { butter, daily, SOURCE } from "@/content/facts";
import { brand } from "@/design/brand";

export function Hero() {
  // As you scroll away, the hero drifts up and fades; the avatar lags behind.
  const topRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: topRef, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.15]);
  const mascotY = useTransform(scrollYProgress, [0, 1], [0, 70]);

  return (
    <section className="relative">
      <motion.div
        ref={topRef}
        style={{ y: textY, opacity: textOpacity }}
        className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_440px]"
      >
        <div className="flex flex-col gap-8">
          <motion.p
            className="flex items-center gap-2.5 text-[13px] font-semibold text-muted"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
            </span>
            Отворени данни на КЗП · обновяват се всеки ден
          </motion.p>

          <h1 className="text-[42px] font-extrabold [font-variant-numeric:proportional-nums] leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[72px]">
            <RevealWords text={"В един дневен архив на КЗП има 1,1 милиона ценови записа."} className="block" />
            <RevealWords
              text="Никой не ги проверява."
              delay={0.45}
              className="block text-muted"
              wordClassName={(w) => (w === "Никой" ? "text-hot" : "")}
            />
          </h1>

          <motion.div
            className="flex max-w-xl flex-col gap-8"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.95 }}
          >
            <p className="text-lg leading-relaxed lg:text-xl">
              <b className="text-accent">{brand.mascotName} ги проверява.</b> Запознай се: {brand.mascotName} е миеща
              мечка, която рови в държавните данни вместо в кофите. Сравнява цените, които веригите сами обявяват,
              между магазините и с това, което реално си платил на касата.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#app"
                className="inline-flex min-h-14 items-center gap-2 rounded-xl bg-accent px-6 text-[17px] font-extrabold text-on-accent transition-transform hover:-translate-y-0.5"
              >
                Изтегли приложението <ArrowIcon />
              </a>
              <a
                href="#findings"
                className="inline-flex min-h-14 items-center gap-2 rounded-xl border-[1.5px] border-line px-6 text-[17px] font-extrabold text-fg transition-colors hover:border-accent"
              >
                Какво изрови {brand.mascotName}
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="order-first mt-28 justify-self-center lg:order-none lg:mt-0 lg:justify-self-end"
          style={{ y: mascotY }}
          initial={{ opacity: 0, scale: 0.92, rotate: -3 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.6 }}
        >
          <LiveMascot
            bubble={
              <>
                {butter.high.price.toLocaleString("bg-BG", { minimumFractionDigits: 2 })} € за масло, което в друг
                магазин в Бургас е {butter.low.price.toLocaleString("bg-BG", { minimumFractionDigits: 2 })} €?!
              </>
            }
          />
        </motion.div>
      </motion.div>

      <ButterScale />
      <p className="sr-only">
        На {daily.date} има {daily.rows.toLocaleString("bg-BG")} записа от {daily.stores} търговски обекта.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------

const LO = 2.5;
const HI = 4.5;
const TICKS = [2.5, 3, 3.5, 4, 4.5];
const pos = (v: number) => ((v - LO) / (HI - LO)) * 100;
const eur = (v: number) => new Intl.NumberFormat("bg-BG", { minimumFractionDigits: 2 }).format(v);

/** The verified butter example on the C2 scale, drawn when it scrolls into view. */
function ButterScale() {
  const a = pos(butter.low.price);
  const b = pos(butter.high.price);
  const view = { once: true, margin: "0px 0px -15% 0px" } as const;

  return (
    <motion.figure
      data-mascot="Същото масло. Същия ден. 1,30 € разлика. Как така?!"
      className="mt-16 flex flex-col gap-8 border-t border-line pt-10 lg:mt-24"
      initial="hidden"
      whileInView="shown"
      viewport={view}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight lg:text-[32px]">
          Същото масло. Същата улица. Същия ден.
        </h2>
        <p className="text-[13px] font-semibold text-muted">
          {butter.product} · {butter.city}
        </p>
      </div>

      <div
        role="img"
        aria-label={`${butter.product} в ${butter.city}: ${eur(butter.low.price)} € в ${butter.low.chain} и ${eur(
          butter.high.price,
        )} € в ${butter.high.chain}, разлика ${eur(butter.diff)} € или ${butter.pct}%.`}
        className="relative h-44"
      >
        {/* bracket: two legs rise, then the top line opens from the middle */}
        <div className="absolute top-6 h-9" style={{ left: `${a}%`, width: `${b - a}%` }} aria-hidden="true">
          <motion.span
            className="absolute bottom-0 left-0 top-0 w-[2.5px] -translate-x-1/2 origin-bottom bg-accent"
            variants={{ hidden: { scaleY: 0 }, shown: { scaleY: 1 } }}
            transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.9 }}
          />
          <motion.span
            className="absolute bottom-0 right-0 top-0 w-[2.5px] translate-x-1/2 origin-bottom bg-accent"
            variants={{ hidden: { scaleY: 0 }, shown: { scaleY: 1 } }}
            transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.9 }}
          />
          <motion.span
            className="absolute inset-x-0 top-0 h-[2.5px] bg-accent"
            variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 1.2 }}
          />
        </div>
        <motion.span
          className="absolute top-0 -translate-x-1/2 whitespace-nowrap bg-bg px-2 text-[15px] font-extrabold text-accent sm:text-lg lg:px-3 lg:text-2xl"
          style={{ left: `${(a + b) / 2}%` }}
          variants={{ hidden: { opacity: 0, y: 8 }, shown: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.6, ease: EASE_OUT, delay: 1.6 }}
        >
          +{eur(butter.diff)} € · +{butter.pct}%
        </motion.span>

        {/* axis */}
        <motion.div
          className="absolute inset-x-0 top-[66px] h-0.5 origin-left bg-line"
          variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
          transition={{ duration: 1, ease: EASE_OUT }}
        />
        {TICKS.map((t, i) => (
          <span
            key={t}
            className={`absolute top-[84px] whitespace-nowrap text-[11px] text-muted ${
              i === 0 ? "" : i === TICKS.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
            }`}
            style={{ left: `${pos(t)}%` }}
            aria-hidden="true"
          >
            {eur(t)} €
          </span>
        ))}

        {/* dots */}
        <motion.span
          className="absolute top-[56px] h-[22px] w-[22px] -translate-x-1/2 rounded-full bg-cool"
          style={{ left: `${a}%` }}
          variants={{ hidden: { scale: 0 }, shown: { scale: 1 } }}
          transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.5 }}
        />
        <motion.span
          className="absolute top-[56px] h-[22px] w-[22px] -translate-x-1/2 rounded-full bg-hot"
          style={{ left: `${b}%` }}
          variants={{ hidden: { scale: 0 }, shown: { scale: 1 } }}
          transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.7 }}
        />

        {/* labels */}
        <div className="absolute top-[112px] flex -translate-x-[20%] flex-col" style={{ left: `${a}%` }} aria-hidden="true">
          <span className="whitespace-nowrap text-2xl font-extrabold lg:text-3xl">
            <CountUp value={butter.low.price} decimals={2} suffix=" €" delay={0.5} />
          </span>
          <span className="text-[13px] text-muted">{butter.low.chain}</span>
        </div>
        <div
          className="absolute top-[112px] flex -translate-x-[80%] flex-col items-end"
          style={{ left: `${b}%` }}
          aria-hidden="true"
        >
          <span className="whitespace-nowrap text-2xl font-extrabold text-hot lg:text-3xl">
            <CountUp value={butter.high.price} decimals={2} suffix=" €" delay={0.7} />
          </span>
          <span className="text-[13px] text-muted">{butter.high.chain}</span>
        </div>
      </div>

      <figcaption className="flex flex-wrap justify-between gap-2 text-[13px] text-muted">
        <span>
          В различните магазини на {butter.high.chain} в {butter.city} — от {eur(butter.high.price)} до{" "}
          {eur(butter.high.max)} €.
        </span>
        <a href={SOURCE.archive26} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">
          Източник: {SOURCE.name}, архив {butter.date}, Kaufland ред {butter.low.row}, Billa редове{" "}
          {butter.high.row} и {butter.high.maxRow}
        </a>
      </figcaption>
    </motion.figure>
  );
}
