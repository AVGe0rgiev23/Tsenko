import { Button } from '@/components/Button';
import { HeroNumber } from '@/components/HeroNumber';
import { PreviewNote } from '@/components/PreviewNote';
import { PriceScale } from '@/components/PriceScale';
import { Screen } from '@/components/Screen';
import { SourceNote } from '@/components/SourceNote';
import { butter } from '@/content/facts';
import { formatEur } from '@/lib/format';

// DESIGN PREVIEW with the verified butter example (same as the website).
// Лея replaces this with the real basket: product picker (Л1) and result (Л2).
/** "Краве масло President" → "краве масло President" (brand names keep their capitals). */
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export default function BasketScreen() {
  return (
    <Screen footer={<Button title="Добави продукти" />}>
      <HeroNumber
        label="Твоята кошница · 1 продукт"
        value={formatEur(butter.diff)}
        caption={`надплащаш, ако купиш ${lowerFirst(butter.product)} от най-скъпия магазин.`}
      />
      <PriceScale
        stores={[
          { name: butter.low.chain, price: butter.low.price },
          { name: butter.high.chain, price: butter.high.price },
        ]}
        diffLabel={`+${formatEur(butter.diff)} · +${butter.pct}%`}
      />
      <SourceNote detail={`архив ${butter.date}, ${butter.city}`} />
      <PreviewNote>Преглед на дизайна с реален пример. Тук идват изборът на продукти и сравнението (Л1, Л2).</PreviewNote>
    </Screen>
  );
}
