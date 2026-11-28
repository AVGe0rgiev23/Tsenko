import type { AuditKind, AuditResponse } from '@/lib/api/types';

/** How the app names each kind of anomaly. Never „измама“: these are data problems. */
export const AUDIT_KIND: Record<
  AuditKind,
  { title: string; one: string; many: string; explain: string }
> = {
  zero_price: {
    title: 'Нулеви цени',
    one: 'нулева цена',
    many: 'нулеви цени',
    explain: 'Цена 0,00 € в официалните данни. Никой не продава без пари.',
  },
  promo_above_regular: {
    title: '„Промоции“ над редовната цена',
    one: '„промоция“ над редовната цена',
    many: '„промоции“ над редовната цена',
    explain: '„Промоционалната“ цена е по-висока от редовната.',
  },
  non_numeric_price: {
    title: '„Цени“, които не са числа',
    one: '„цена“, която не е число',
    many: '„цени“, които не са числа',
    explain: 'На мястото на цената стои текст.',
  },
  chain_not_reported: {
    title: 'Вериги без данни',
    one: 'верига без данни',
    many: 'вериги без данни',
    explain: 'Веригата не е подала цените си за деня, въпреки че е длъжна.',
  },
  invalid_category: {
    title: 'Невъзможни категории',
    one: 'невъзможна категория',
    many: 'невъзможни категории',
    explain: 'Официалните категории са от 1 до 101. Тук стои друго число.',
  },
  broken_header: {
    title: 'Счупени файлове',
    one: 'счупен файл',
    many: 'счупени файла',
    explain: 'Заглавният ред на файла е повреден. Без поправка файлът не се чете.',
  },
  promo_equals_regular: {
    title: '„Промоции“, равни на редовната цена',
    one: '„промоция“, равна на редовната цена',
    many: '„промоции“, равни на редовната цена',
    explain: 'Обявена е промоция, но цената е същата.',
  },
  duplicate_row: {
    title: 'Дублирани редове',
    one: 'дублиран ред',
    many: 'дублирани реда',
    explain: 'Един и същ продукт е подаден повече от веднъж за един магазин.',
  },
};

/** Most telling first (same order as the backend): what misleads a shopper, then broken data. */
export const KIND_ORDER: AuditKind[] = [
  'promo_above_regular',
  'zero_price',
  'non_numeric_price',
  'chain_not_reported',
  'invalid_category',
  'broken_header',
  'promo_equals_regular',
  'duplicate_row',
];

/** The backend's default limit for GET /audit. */
export const AUDIT_LIMIT = 200;

export type KindCount = { kind: AuditKind; count: number; atLeast: boolean };

/**
 * How many of each kind. From `counts` when the backend sends it; otherwise the
 * loaded items are counted, and marked "at least" when the list hit the limit.
 */
export function kindCounts(data: AuditResponse): KindCount[] {
  const atLeast = !data.counts && data.items.length >= AUDIT_LIMIT;
  return KIND_ORDER.map((kind) => ({
    kind,
    count: data.counts?.[kind] ?? data.items.filter((i) => i.kind === kind).length,
    atLeast,
  })).filter((c) => c.count > 0);
}

/** The number for the top of the screen: zero prices if there are any, else the most telling kind. */
export function heroKind(counts: KindCount[]): KindCount | null {
  return counts.find((c) => c.kind === 'zero_price') ?? counts[0] ?? null;
}

export function countWord(kind: AuditKind, n: number): string {
  return n === 1 ? AUDIT_KIND[kind].one : AUDIT_KIND[kind].many;
}
