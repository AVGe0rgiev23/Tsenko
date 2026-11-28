"use client";

// Ценко, the mascot. In the hero he floats gently and tilts toward the pointer,
// and a speech bubble pops up. Everything stops with "reduce motion".

import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { brand } from "@/design/brand";

export function LiveMascot({ bubble }: { bubble?: ReactNode }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-1, 1], [-10, 10]), { stiffness: 120, damping: 14 });
  const rotateX = useSpring(useTransform(py, [-1, 1], [8, -8]), { stiffness: 120, damping: 14 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const ny = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
      px.set(Math.max(-1, Math.min(1, nx)));
      py.set(Math.max(-1, Math.min(1, ny)));
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce, px, py]);

  return (
    <div ref={ref} style={{ perspective: 900 }}>
      {/* Idle float is a CSS animation (globals.css): smooth, and never restarted by React re-renders.
          The bubble sits inside it, so they float together. */}
      <div className="mascot-float relative">
      {bubble ? (
        <motion.div
          className="absolute -top-2 left-0 z-10 max-w-[230px] -translate-y-full rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] font-semibold leading-snug shadow-lg lg:-left-14 lg:max-w-[260px]"
          initial={{ opacity: 0, scale: 0.6, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 1.5 }}
          style={{ transformOrigin: "80% 100%" }}
        >
          {bubble}
          <span
            aria-hidden="true"
            className="absolute -bottom-[7px] right-10 h-3.5 w-3.5 rotate-45 border-b border-r border-line bg-surface"
          />
        </motion.div>
      ) : null}
      <motion.div style={{ rotateX, rotateY }}>
        <Image
          src={brand.mascotSrc ?? brand.mascotFaceSrc}
          alt={brand.mascotAlt}
          width={1400}
          height={1400}
          priority
          sizes="(min-width: 1024px) 500px, 280px"
          className="h-[280px] w-[280px] select-none drop-shadow-[0_24px_40px_rgba(0,0,0,0.35)] lg:h-[500px] lg:w-[500px]"
          draggable={false}
        />
      </motion.div>
      </div>
    </div>
  );
}
