import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { InlineScript } from "@/components/InlineScript";
import { MascotGuide } from "@/components/MascotGuide";
import { Providers } from "@/components/Providers";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { SOURCE } from "@/content/facts";
import { brand } from "@/design/brand";
import { colors, themeCss, themeInitScript } from "@/design/tokens";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "800"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: `${brand.name} — ${brand.slogan}`,
  description:
    "В архива на КЗП за 26 ноември 2026 г. има близо 1,1 милиона ценови записа. Ценко показва какво има в тях.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: colors.dark.bg },
    { media: "(prefers-color-scheme: light)", color: colors.light.bg },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // lang="bg" also turns on the Bulgarian letterforms of Manrope (д, т, л…), on purpose.
    <html lang="bg" className={manrope.variable} suppressHydrationWarning>
      <head>
        {/* Theme colours from src/design/tokens.ts (static, trusted string). */}
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        {/* Applies a saved light/dark choice before first paint (no flash). */}
        <InlineScript html={themeInitScript} />
      </head>
      <body className="flex min-h-dvh flex-col overflow-x-clip">
        <Providers>
          <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3 lg:px-8">
              <Logo />
              <nav aria-label="Основна навигация" className="ml-auto flex items-center gap-3 sm:gap-6">
                <a href="#findings" className="hidden min-h-11 items-center text-[15px] font-semibold text-muted hover:text-fg md:flex">
                  Какво изрови Ценко
                </a>
                <a href="#how" className="hidden min-h-11 items-center text-[15px] font-semibold text-muted hover:text-fg sm:flex">
                  Приложението
                </a>
                <ThemeToggle />
                <a
                  href="#app"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-[10px] bg-accent px-4 text-[15px] font-extrabold text-on-accent"
                >
                  <span className="sm:hidden">Приложението</span>
                  <span className="hidden sm:inline">Виж приложението</span>
                </a>
              </nav>
            </div>
          </header>
          <MascotGuide />
          <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 lg:px-8 lg:py-20">{children}</main>
          <footer className="border-t border-line">
            <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-5 py-6 text-[13px] text-muted lg:px-8">
              <p>
                Данни:{" "}
                <a href={SOURCE.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-fg">
                  {SOURCE.name}
                </a>
              </p>
              <p>Показваме несъответствия, не обвинения.</p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
