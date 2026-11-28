// Display helpers only. All money arithmetic happens in the backend.

const eur = new Intl.NumberFormat("bg-BG", { style: "currency", currency: "EUR" });

/** 2.99 → "2,99 €" */
export function formatEur(value: number): string {
  return eur.format(value);
}

/** "2026-11-26" → "26.11.2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}
