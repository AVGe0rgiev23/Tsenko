"use client";

// Pinned scrollytelling section: one day of state data as dots.
// 1) the screen fills with 4 393 dots (1 dot = 250 prices) while a counter runs to 1 098 150;
// 2) everything dims and only the dots holding broken rows light up;
// 3) closing line.
// Proportions are real: problem rows / all rows from the 26.11.2026 archive.

import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { daily, dirty, promo, SOURCE } from "@/content/facts";

const PER_DOT = 250;
const DOTS = Math.round(daily.rows / PER_DOT);
const BAD_ROWS = dirty.zeroPrices + dirty.nonNumericPrices + dirty.duplicateRows + promo.rowsAboveRegular;
const BAD_DOTS = Math.round(BAD_ROWS / PER_DOT);

// Scroll phases (0..1 of the pinned section).
const FILL_END = 0.42;
const DIM_START = 0.48;
const DIM_END = 0.6;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const fmt = (n: number) => n.toLocaleString("bg-BG");

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function Haystack() {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });

  return (
    <section
      ref={sectionRef}
      aria-labelledby="haystack-title"
      className={reduce ? "py-10" : "relative h-[340vh]"}
    >
      <div className={reduce ? "" : "sticky top-0 flex h-dvh items-center pt-16"}>
        <div className="grid w-full grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <h2 id="haystack-title" className="sr-only">
            Един ден държавни данни
          </h2>
          <div className={`relative ${reduce ? "flex flex-col gap-10" : "min-h-[300px] lg:min-h-[380px]"}`}>
            <Caption progress={scrollYProgress} range={[0, 0.04, FILL_END, FILL_END + 0.05]} static={!!reduce} first>
              <p className="text-[13px] font-semibold text-muted">Един ден държавни данни · {daily.date}</p>
              <p className="text-6xl font-extrabold tracking-[-0.04em] lg:text-8xl">
                <RowCounter progress={scrollYProgress} static={!!reduce} />
              </p>
              <p className="text-lg leading-relaxed lg:text-xl">
                цени, подадени от веригите за един ден. Всяка точка е {PER_DOT} от тях.
              </p>
            </Caption>
            <Caption progress={scrollYProgress} range={[DIM_START, DIM_START + 0.05, 0.8, 0.86]} static={!!reduce}>
              <p className="text-[13px] font-semibold text-muted">Светещите точки</p>
              <p className="text-6xl font-extrabold tracking-[-0.04em] text-hot lg:text-8xl">{fmt(BAD_ROWS)}</p>
              <p className="text-lg leading-relaxed lg:text-xl">
                проблемни реда: нулеви цени, „цени“, които не са числа, дубликати и „промоции“ над редовната цена.
              </p>
            </Caption>
            <Caption progress={scrollYProgress} range={[0.86, 0.92, 0.98, 1]} static={!!reduce} last>
              <p className="text-4xl font-extrabold leading-tight tracking-[-0.03em] lg:text-6xl">
                Всички са в официалните файлове.
                <br />
                <span className="text-accent">Ние ги намерихме.</span>
              </p>
              <a href={SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-[13px] text-muted underline hover:text-fg">
                Източник: {SOURCE.name}, архив {daily.date}
              </a>
            </Caption>
          </div>
          <DotField progress={scrollYProgress} static={!!reduce} />
        </div>
      </div>
    </section>
  );
}

function Caption({
  progress,
  range,
  static: isStatic,
  first = false,
  last = false,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number, number, number];
  static: boolean;
  first?: boolean;
  last?: boolean;
  children: ReactNode;
}) {
  const opacity = useTransform(progress, range, [first ? 1 : 0, 1, 1, last ? 1 : 0]);
  const y = useTransform(progress, range, [first ? 0 : 40, 0, 0, last ? 0 : -40]);
  if (isStatic) return <div className="flex flex-col gap-4">{children}</div>;
  return (
    <motion.div className="absolute inset-0 flex flex-col justify-center gap-4" style={{ opacity, y }}>
      {children}
    </motion.div>
  );
}

function RowCounter({ progress, static: isStatic }: { progress: MotionValue<number>; static: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useMotionValueEvent(progress, "change", (v) => {
    if (isStatic || !ref.current) return;
    ref.current.textContent = fmt(Math.round(clamp01(v / FILL_END) * daily.rows));
  });
  return (
    <>
      <span className="sr-only">{fmt(daily.rows)}</span>
      <span ref={ref} aria-hidden="true">
        {fmt(isStatic ? daily.rows : 0)}
      </span>
    </>
  );
}

function DotField({ progress, static: isStatic }: { progress: MotionValue<number>; static: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { margin: "200px 0px" });

  // Fixed random order of appearance and fixed "bad" dots (seeded, so it is stable).
  const { order, bad } = useMemo(() => {
    const rnd = mulberry32(26112026);
    const order = Array.from({ length: DOTS }, (_, i) => i);
    for (let i = DOTS - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const bad = new Set<number>();
    while (bad.size < BAD_DOTS) bad.add(Math.floor(rnd() * DOTS));
    return { order, bad };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cols = 1;
    let cell = 1;
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth;
      h = box.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.sqrt((w * h) / DOTS);
      cols = Math.max(1, Math.floor(w / cell));
      cell = w / cols;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    const css = getComputedStyle(document.documentElement);
    let colors = { dot: "", hot: "" };
    const readColors = () => {
      colors = { dot: css.getPropertyValue("--c-muted").trim(), hot: css.getPropertyValue("--c-hot").trim() };
    };
    readColors();
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", readColors);

    let raf = 0;
    const draw = (time: number) => {
      const p = isStatic ? 1 : progress.get();
      const fill = clamp01(p / FILL_END);
      const dim = clamp01((p - DIM_START) / (DIM_END - DIM_START));
      const visible = Math.floor(fill * DOTS);
      const r = Math.max(1, cell * 0.26);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = colors.dot;
      ctx.globalAlpha = 0.85 - 0.65 * dim;
      for (let i = 0; i < visible; i++) {
        const idx = order[i];
        if (dim > 0 && bad.has(idx)) continue;
        const cx = (idx % cols) * cell + cell / 2;
        const cy = Math.floor(idx / cols) * cell + cell / 2;
        if (cy > h) continue;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (dim > 0) {
        const pulse = isStatic ? 0.5 : (Math.sin(time / 380) + 1) / 2;
        ctx.fillStyle = colors.hot;
        ctx.strokeStyle = colors.hot;
        bad.forEach((idx) => {
          const cx = (idx % cols) * cell + cell / 2;
          const cy = Math.floor(idx / cols) * cell + cell / 2;
          ctx.globalAlpha = dim;
          ctx.beginPath();
          ctx.arc(cx, cy, r * (1 + 0.8 * dim), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = dim * (1 - pulse) * 0.8;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, r * (2 + 5 * pulse), 0, Math.PI * 2);
          ctx.stroke();
        });
      }
      ctx.globalAlpha = 1;
      if (!isStatic && inView) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mq.removeEventListener("change", readColors);
    };
  }, [progress, isStatic, inView, order, bad]);

  return (
    <div ref={boxRef} className="h-[42vh] w-full lg:h-[64vh]" role="img" aria-label={`${fmt(DOTS)} точки, всяка по ${PER_DOT} цени. ${BAD_DOTS} от тях светят: проблемните редове.`}>
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}
