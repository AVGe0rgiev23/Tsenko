import { Findings } from "@/components/landing/Findings";
import { Hero } from "@/components/landing/Hero";
import { Ticker } from "@/components/landing/Ticker";

export default function Home() {
  return (
    <div className="flex flex-col gap-20 lg:gap-28">
      <Hero />
      <Ticker />
      <Findings />
      {/* Next: „Как работи“ and the download section (#app). */}
      <section id="app" className="scroll-mt-24 border-t border-line py-16 text-muted">
        <h2 className="text-2xl font-extrabold text-fg">Приложението</h2>
        <p className="mt-2">Линкът и QR кодът идват тук.</p>
      </section>
    </div>
  );
}
