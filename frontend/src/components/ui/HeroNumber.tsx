import type { ReactNode } from "react";

/** The one huge number per screen (C2). `tone="hot"` for overpaying on a receipt. */
export function HeroNumber({
  label,
  value,
  caption,
  tone = "accent",
}: {
  label: ReactNode;
  value: string;
  caption?: ReactNode;
  tone?: "accent" | "hot";
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p
        className={`text-[88px] font-extrabold leading-[0.92] tracking-[-0.05em] lg:text-[152px] ${
          tone === "hot" ? "text-hot" : "text-accent"
        }`}
      >
        {value}
      </p>
      {caption ? <p className="max-w-xl text-[17px] leading-relaxed lg:text-xl">{caption}</p> : null}
    </div>
  );
}
