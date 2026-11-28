"use client";

// Final section: the closing line, then where to get the app.
// Links are placeholders until the web build and the Android APK exist.

import Image from "next/image";
import { FadeUp } from "@/components/motion/Motion";
import { brand } from "@/design/brand";

/** Set these when the builds exist (web export on Vercel, APK from EAS). */
const APP_WEB_URL: string | null = null;
const APP_APK_URL: string | null = null;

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
          Кошницата, проверката на бележката и одитът на държавните данни — в приложение за телефона.
        </p>
        <div className="flex flex-wrap gap-3">
          <StoreButton href={APP_WEB_URL} label="Отвори в браузъра" note="iPhone и Android" />
          <StoreButton href={APP_APK_URL} label="Свали за Android" note="APK" secondary />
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

function StoreButton({
  href,
  label,
  note,
  secondary = false,
}: {
  href: string | null;
  label: string;
  note: string;
  secondary?: boolean;
}) {
  const cls = `inline-flex min-h-14 flex-col justify-center rounded-xl px-6 py-2 text-left ${
    secondary ? "border-[1.5px] border-accent text-accent" : "bg-accent text-on-accent"
  }`;
  const inner = (
    <>
      <span className="text-[17px] font-extrabold leading-tight">{label}</span>
      <span className="text-[12px] font-semibold opacity-80">{href ? note : "очаквайте скоро"}</span>
    </>
  );
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <span aria-disabled="true" className={`${cls} cursor-not-allowed opacity-60`}>
      {inner}
    </span>
  );
}
