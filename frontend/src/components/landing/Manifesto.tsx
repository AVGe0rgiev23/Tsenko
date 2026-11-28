"use client";

// The closing line of the pitch, lighting up word by word as you scroll.

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { FadeUp } from "@/components/motion/Motion";
import { brand } from "@/design/brand";

const TEXT = "Ценко показва разликите в цените и посочва източника. Всеки може да провери.";

export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = TEXT.split(" ");

  return (
    <section aria-label="Манифест" data-mascot="Бележката не лъже. Аз също." data-mood="happy" className="flex flex-col gap-10 py-10 lg:py-20">
      <p
        ref={ref}
        className="max-w-5xl text-[40px] font-extrabold leading-[1.08] tracking-[-0.035em] sm:text-6xl lg:text-[76px]"
      >
        <span className="sr-only">{TEXT}</span>
        <span aria-hidden="true">
          {words.map((word, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {word}
            </Word>
          ))}
        </span>
      </p>
      <FadeUp>
        <p className="text-5xl font-extrabold tracking-[-0.04em] text-accent sm:text-7xl lg:text-[110px]">{brand.slogan}</p>
      </FadeUp>
    </section>
  );
}

function Word({
  progress,
  range,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number];
  children: string;
}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <>
      <motion.span style={{ opacity }}>{children}</motion.span>{" "}
    </>
  );
}
