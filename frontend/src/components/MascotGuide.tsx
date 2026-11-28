"use client";

// Ценко's face in the bottom-right corner (desktop), commenting on each section
// as you scroll. A section opts in with data-mascot="…" (the line he says) and
// optionally data-mood="angry" | "happy" (his face there; neutral otherwise).
// Purely decorative commentary, so it is hidden from screen readers.

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { brand, type MascotMood } from "@/design/brand";

type Say = { line: string; mood: MascotMood };

export function MascotGuide() {
  const [say, setSay] = useState<Say | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    // The line belongs to the last section whose top has passed 65% of the screen.
    // No gaps between sections (he never vanishes mid-page); hidden only at the very
    // top, where the big Ценко of the hero is on screen.
    let raf = 0;
    const update = () => {
      raf = 0;
      const els = document.querySelectorAll<HTMLElement>("[data-mascot]");
      const mark = window.innerHeight * 0.65;
      let active: HTMLElement | null = null;
      els.forEach((el) => {
        if (el.getBoundingClientRect().top < mark) active = el;
      });
      const el = active as HTMLElement | null;
      const mood = el?.dataset.mood;
      const next: Say | null = el?.dataset.mascot
        ? { line: el.dataset.mascot, mood: mood === "angry" || mood === "happy" ? mood : "neutral" }
        : null;
      // Only re-render when something actually changed.
      setSay((prev) => (prev?.line === next?.line && prev?.mood === next?.mood ? prev : next));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed bottom-5 right-5 z-30 hidden items-end gap-3 lg:flex">
      <AnimatePresence mode="wait">
        {say ? (
          <motion.p
            key={say.line}
            className="mb-10 max-w-[280px] rounded-2xl rounded-br-sm border border-line bg-surface px-4 py-3 text-[15px] font-semibold leading-snug text-fg shadow-lg"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {say.line}
          </motion.p>
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {say ? (
          // Motion only for popping in/out and swapping faces; the idle bob is a CSS
          // animation (globals.css), so section changes never restart or jolt it.
          <motion.div
            initial={{ y: 140, rotate: -12 }}
            animate={{ y: 0, rotate: 0 }}
            exit={{ y: 140, rotate: 8 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 20 }}
          >
            <div className="mascot-float-sm relative h-24 w-24 overflow-hidden rounded-full border-2 border-line bg-surface shadow-lg">
              <AnimatePresence initial={false}>
                <motion.div
                  key={say.mood}
                  className="absolute inset-0"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -15 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 1.15 }}
                  transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 260, damping: 16 }}
                >
                  <Image
                    src={brand.mascotFaces[say.mood]}
                    alt=""
                    width={240}
                    height={240}
                    className={`h-full w-full ${say.mood === "neutral" ? "object-cover" : "object-contain p-1"}`}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
