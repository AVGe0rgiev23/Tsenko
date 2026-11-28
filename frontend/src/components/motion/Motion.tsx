"use client";

// Small animation building blocks on top of `motion`.
// All of them respect "reduce motion" (MotionConfig reducedMotion="user" in Providers,
// plus explicit checks where we drive values by hand).

import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Headline that rises in word by word from behind a mask. */
export function RevealWords({
  text,
  delay = 0,
  className = "",
  wordClassName = () => "",
}: {
  text: string;
  delay?: number;
  className?: string;
  wordClassName?: (word: string, index: number) => string;
}) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <Fragment key={i}>
            {/* The mask must leave room for descenders (д, ц, щ) and the breve of й,
                so it extends past the line box; negative margins keep line spacing as is. */}
            <span className="-mb-[0.22em] -mt-[0.12em] inline-block overflow-hidden pb-[0.22em] pt-[0.12em] align-bottom">
              <motion.span
                className={`inline-block ${wordClassName(word, i)}`}
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, ease: EASE_OUT, delay: delay + i * 0.055 }}
              >
                {word}
              </motion.span>
            </span>
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/** Fades and lifts its children in the first time they scroll into view. */
export function FadeUp({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.8, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.div>
  );
}

/** A number that counts up from 0 when it scrolls into view. Server-renders the final value. */
export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  duration = 1.6,
  delay = 0,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const fmt = useMemo(
    () => new Intl.NumberFormat("bg-BG", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    [decimals],
  );
  const final = fmt.format(value) + suffix;

  // Before it is seen, show 0 (only when animations are allowed).
  useIsoLayoutEffect(() => {
    if (!reduce && !inView && ref.current) ref.current.textContent = fmt.format(0) + suffix;
  }, []);

  useEffect(() => {
    if (!inView || !ref.current) return;
    if (reduce) {
      ref.current.textContent = final;
      return;
    }
    const controls = animate(0, value, {
      duration,
      delay,
      ease: EASE_OUT,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = fmt.format(v) + suffix;
      },
    });
    return () => controls.stop();
  }, [inView, reduce, value, duration, delay, fmt, suffix, final]);

  return (
    <>
      <span className="sr-only">{final}</span>
      <span ref={ref} aria-hidden="true">
        {final}
      </span>
    </>
  );
}

/** A horizontal bar that grows from the left when in view. `fraction` is 0..1. */
export function GrowBar({
  fraction,
  className = "",
  delay = 0,
}: {
  fraction: number;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={`h-full origin-left ${className}`}
      style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%` }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 1.1, ease: EASE_OUT, delay }}
    />
  );
}

/** Draws a strike-through line across its children when in view (every line, if it wraps). */
export function StrikeThrough({ children, delay = 0.3 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.del
      className="no-underline [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
      style={{
        backgroundImage: "linear-gradient(var(--c-hot), var(--c-hot))",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "0 58%",
      }}
      initial={{ backgroundSize: "0% 0.09em" }}
      whileInView={{ backgroundSize: "100% 0.09em" }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ duration: 0.8, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.del>
  );
}
