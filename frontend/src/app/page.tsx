import { AppCta } from "@/components/landing/AppCta";
import { Findings } from "@/components/landing/Findings";
import { Haystack } from "@/components/landing/Haystack";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Manifesto } from "@/components/landing/Manifesto";

// About two minutes of the pitch, top to bottom:
// problem (Hero) → the data is broken (Haystack, Findings) → the app (HowItWorks) → close (Manifesto, AppCta).
export default function Home() {
  return (
    <div className="flex flex-col gap-20 lg:gap-28">
      <Hero />
      <Haystack />
      <Findings />
      <HowItWorks />
      <Manifesto />
      <AppCta />
    </div>
  );
}
