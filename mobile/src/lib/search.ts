// Product search that forgives how people type:
// case, accents and quotes don't matter, every word typed must appear, and
// Cyrillic and Latin find each other ("президент" → Président, "барила" → Barilla,
// "vereya" → Верея).

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l',
  м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya',
};

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // é → e
    .replace(/[„“"«»',.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A rough "sounds like" form in Latin letters, used only to compare. */
function sound(s: string): string {
  return [...s]
    .map((c) => CYR[c] ?? c)
    .join('')
    .replace(/ts|tz|zz/g, 's')
    .replace(/z/g, 's')
    .replace(/w/g, 'v')
    .replace(/(.)\1+/g, '$1'); // "barilla" → "barila"
}

export function matches(name: string, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const n = normalize(name);
  const ns = sound(n);
  return q.split(' ').every((word) => n.includes(word) || ns.includes(sound(word)));
}
