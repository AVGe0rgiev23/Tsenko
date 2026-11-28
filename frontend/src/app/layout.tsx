import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import Link from "next/link";
import { CityPicker } from "@/components/CityPicker";
import { MockBanner } from "@/components/MockBanner";
import { Logo } from "@/components/ui/Logo";
import { brand } from "@/design/brand";
import { colors, themeCss } from "@/design/tokens";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "800"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s · ${brand.name}` },
  description: "Бележката не лъже. Проверка на цените, които веригите обявяват пред държавата.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: colors.dark.bg },
    { media: "(prefers-color-scheme: light)", color: colors.light.bg },
  ],
};

const NAV = [
  { href: "/basket", label: "Моята кошница" },
  { href: "/receipt", label: "Провери бележка" },
  { href: "/audit", label: "Одит на данните" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bg" className={manrope.variable}>
      <head>
        {/* Theme colours from src/design/tokens.ts (static, trusted string). */}
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <MockBanner />
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3 lg:px-8">
            <Logo />
            <nav aria-label="Основна навигация" className="order-3 w-full lg:order-none lg:w-auto">
              <ul className="flex flex-wrap gap-x-6">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex min-h-11 items-center text-[15px] font-semibold text-muted hover:text-fg"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ml-auto">
              <CityPicker />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 lg:px-8 lg:py-16">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-5 py-6 text-[13px] text-muted lg:px-8">
            <p>
              Източник: отворени данни на КЗП,{" "}
              <a
                href="https://kolkostruva.bg/opendata"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-fg"
              >
                kolkostruva.bg/opendata
              </a>
            </p>
            <p>Показваме несъответствия, не обвинения.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
