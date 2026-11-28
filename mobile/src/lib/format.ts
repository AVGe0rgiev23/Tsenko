// Display helpers only. All money arithmetic happens in the backend.
// Written by hand (not Intl) so the output is identical on every phone.

/** 2.99 → "2,99 €" */
export function formatEur(value: number): string {
  const sign = value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(2).replace('.', ',')} €`;
}

/** 0.4 → "+0,40 €", −0.2 → "−0,20 €" */
export function formatEurDiff(value: number): string {
  return value > 0 ? `+${formatEur(value)}` : formatEur(value);
}

/** 3769 → "3 769" */
export function formatInt(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** "2026-11-26" → "26.11.2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}
