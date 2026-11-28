import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { MockBanner } from "@/components/MockBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ценко",
  description: "Бележката не лъже. Проверка на цените, които веригите обявяват пред държавата.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// App shell: header, navigation, content, data-source footer.
// Visual design is intentionally left out until the team agrees on it.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bg">
      <body>
        <MockBanner />
        <header>
          <Link href="/">Ценко</Link>
          <nav aria-label="Основна навигация">
            <ul>
              <li>
                <Link href="/basket">Моята кошница</Link>
              </li>
              <li>
                <Link href="/receipt">Провери бележка</Link>
              </li>
              <li>
                <Link href="/audit">Одит на данните</Link>
              </li>
            </ul>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          <p>
            Източник на данните: отворени данни на Комисията за защита на потребителите (КЗП),{" "}
            <a href="https://kolkostruva.bg/opendata" target="_blank" rel="noopener noreferrer">
              kolkostruva.bg/opendata
            </a>
            .
          </p>
        </footer>
      </body>
    </html>
  );
}
