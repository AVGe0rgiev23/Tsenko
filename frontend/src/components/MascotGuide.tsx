"use client";

// Ценко's face in the bottom-right corner (desktop), commenting on each section
// as you scroll. A section opts in with data-mascot="…" — the line he says there.
// Purely decorative commentary, so it is hidden from screen readers.

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { brand } from "@/design/brand";

export function MascotGuide() {
  const [line, setLine] = useState<string | null>(null);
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
      setLine((active as HTMLElement | null)?.dataset.mascot ?? null);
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
        {line ? (
          <motion.p
            key={line}
            className="mb-10 max-w-[280px] rounded-2xl rounded-br-sm border border-line bg-surface px-4 py-3 text-[15px] font-semibold leading-snug text-fg shadow-lg"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {line}
          </motion.p>
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {line ? (
          // Motion only for popping in/out; the idle bob is a CSS animation
          // (globals.css), so section changes never restart or jolt it.
          <motion.div
            initial={{ y: 140, rotate: -12 }}
            animate={{ y: 0, rotate: 0 }}
            exit={{ y: 140, rotate: 8 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 20 }}
          >
            <div className="mascot-float-sm">
              <Image
                src={brand.mascotFaceSrc}
                alt=""
                width={240}
                height={240}
                className="h-24 w-24 rounded-full border-2 border-line bg-surface object-cover shadow-lg"
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
