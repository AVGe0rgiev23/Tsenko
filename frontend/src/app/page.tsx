import { Findings } from "@/components/landing/Findings";
import { Haystack } from "@/components/landing/Haystack";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Manifesto } from "@/components/landing/Manifesto";
import { Ticker } from "@/components/landing/Ticker";
import { brand } from "@/design/brand";

export default function Home() {
  return (
    <div className="flex flex-col gap-20 lg:gap-28">
      <Hero />
      <Ticker />
      <Haystack />
      <Findings />
      <HowItWorks />
      <Manifesto />
      {/* Next: the download section. */}
      <section id="app" data-mascot="Вземи ме в джоба си!" className="scroll-mt-24 border-t border-line py-16 text-muted">
        <h2 className="text-2xl font-extrabold text-fg">Вземи {brand.mascotName} в джоба си</h2>
        <p className="mt-2">Линкът и QR кодът идват тук.</p>
      </section>
    </div>
  );
}
