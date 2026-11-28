import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { HeroNumber } from '@/components/HeroNumber';
import { PreviewNote } from '@/components/PreviewNote';
import { Screen } from '@/components/Screen';
import { SourceNote } from '@/components/SourceNote';
import { dirty, promo } from '@/content/facts';
import { formatEur, formatInt } from '@/lib/format';

// DESIGN PREVIEW with verified findings (same as the website).
// Лея replaces this with GET /audit (Л3).
const FINDINGS = [
  {
    title: '„Промоция“ над редовната цена',
    detail: `${promo.example.product}, ${promo.example.chain}: ${formatEur(promo.example.promo)} при редовна ${formatEur(promo.example.regular)}`,
    source: `архив ${promo.date}`,
  },
  {
    title: 'Невъзможна категория',
    detail: `„${dirty.junkCategory}“ при официални категории от 1 до 101`,
    source: `архив ${dirty.date}`,
  },
  {
    title: 'Дублирани редове',
    detail: `${formatInt(dirty.duplicateRows)} за един ден`,
    source: `архив ${dirty.date}`,
  },
];

export default function AuditScreen() {
  return (
    <Screen>
      <HeroNumber
        label={`Нулеви цени в държавните данни · ${dirty.recheck.date}`}
        value={formatInt(dirty.recheck.zeroPrices)}
        tone="hot"
        caption={`${dirty.recheck.zeroPricesKaufland} от тях — в данните на Kaufland.`}
      />
      <SourceNote detail={`архив ${dirty.recheck.date}`} />
      {FINDINGS.map((f) => (
        <Card key={f.title}>
          <AppText variant="strong">{f.title}</AppText>
          <AppText variant="body" color="muted">
            {f.detail}
          </AppText>
          <SourceNote detail={f.source} />
        </Card>
      ))}
      <PreviewNote>Преглед на дизайна с реални находки. Тук идва списъкът от GET /audit (Л3).</PreviewNote>
    </Screen>
  );
}
