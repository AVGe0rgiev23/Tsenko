"use client";

// A news-ticker strip of the real daily numbers. It drifts left on its own and
// speeds up / reverses with the scroll velocity (a classic award-site touch).

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useRef } from "react";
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

const BASE_SPEED = 2.2; // % of the track per second
const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

export function Ticker() {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const direction = useRef(-1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const f = factor.get();
    if (f < 0) direction.current = 1;
    else if (f > 0) direction.current = -1;
    const move = direction.current * BASE_SPEED * (delta / 1000) * (1 + Math.abs(f));
    baseX.set(baseX.get() + move);
  });

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {ITEMS.map((item) => (
        <li key={item} className="flex items-center whitespace-nowrap">
          <span>{item}</span>
          <span className="mx-8 h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative -mx-5 overflow-hidden border-y border-line py-5 text-xl font-extrabold tracking-tight lg:-mx-8 lg:text-3xl">
      <p className="sr-only">Данни от един ден ({daily.date}):</p>
      <motion.div className="flex w-max" style={{ x }}>
        {row(false)}
        {row(true)}
      </motion.div>
    </div>
  );
}
