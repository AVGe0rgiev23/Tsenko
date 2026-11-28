"use client";

// Final section: the closing line, the app as shown live in the demo, and the code.
// The app runs on a phone against the backend on the demo laptop, so there is no public
// build to link to. The repository is public (MIT) and has the steps to run everything.

import Image from "next/image";
import { FadeUp } from "@/components/motion/Motion";
import { brand } from "@/design/brand";

const REPO_URL = "https://github.com/AVGe0rgiev23/Tsenko";

export function AppCta() {
  return (
    <section
      id="app"
      aria-labelledby="app-title"
      data-mascot="Вземи ме в джоба си!"
      data-mood="happy"
      className="grid scroll-mt-24 grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-3xl bg-surface p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:p-14"
    >
      <FadeUp className="flex flex-col gap-6">
        <p className="text-[13px] font-semibold text-accent">Приложението</p>
        <h2 id="app-title" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] lg:text-[56px]">
          Вземи {brand.mascotName} в джоба си.
        </h2>
        <p className="max-w-lg text-lg leading-relaxed">
          Кошницата, проверката на бележката и одитът на държавните данни — в приложение за телефона. Видяхте
          го на живо в демото.
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <a
            href={REPO_URL}
            className="inline-flex min-h-14 flex-col justify-center rounded-xl bg-accent px-6 py-2 text-left text-on-accent"
          >
            <span className="text-[17px] font-extrabold leading-tight">Кодът в GitHub</span>
            <span className="text-[12px] font-semibold opacity-80">отворен код, MIT</span>
          </a>
          <figure className="hidden items-center gap-4 sm:flex">
            {/* Dark on white in both themes: some phones can't read an inverted code. */}
            <span className="rounded-xl bg-white p-2">
              <Image src="/brand/qr-repo.svg" alt="" width={330} height={330} className="h-24 w-24" unoptimized />
            </span>
            <figcaption className="max-w-[12rem] text-[13px] font-semibold leading-snug text-muted">
              Сканирай, за да отвориш кода на телефона.
            </figcaption>
          </figure>
        </div>
      </FadeUp>
      <FadeUp delay={0.15} className="justify-self-center">
        <div className="mascot-float">
          <Image src={brand.mascotSrc ?? brand.mascotFaceSrc} alt="" width={1400} height={1400} sizes="320px" className="h-64 w-64 lg:h-80 lg:w-80" />
        </div>
      </FadeUp>
    </section>
  );
}
