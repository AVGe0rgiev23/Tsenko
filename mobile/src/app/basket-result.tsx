import { AppText } from '@/components/AppText';
import { PreviewNote } from '@/components/PreviewNote';
import { Screen } from '@/components/Screen';
import { useBasket } from '@/lib/basket';

// Л2 builds the result here: POST /basket, HeroNumber „Надплащаш до X €“,
// PriceScale, the stores, the incomplete baskets and „Най-много тежат“.
export default function BasketResultScreen() {
  const { count } = useBasket();
  return (
    <Screen>
      <AppText variant="title">В кошницата: {count}</AppText>
      <PreviewNote>Тук идва сравнението на магазините (Л2).</PreviewNote>
    </Screen>
  );
}
