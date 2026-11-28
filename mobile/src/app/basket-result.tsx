import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CenkoSays, type Mood } from '@/components/Cenko';
import { HeroNumber } from '@/components/HeroNumber';
import { ErrorState, LoadingState } from '@/components/LoadingState';
import { MockBanner } from '@/components/MockBanner';
import { PriceScale } from '@/components/PriceScale';
import { Screen } from '@/components/Screen';
import { SourceNote } from '@/components/SourceNote';
import { StoreRow } from '@/components/StoreRow';
import { api, USE_MOCKS } from '@/lib/api/client';
import type { BasketResponse, PriceGap, StoreTotal } from '@/lib/api/types';
import { useBasket } from '@/lib/basket';
import { useCity } from '@/lib/city';
import { formatDate, formatEur, formatEurDiff } from '@/lib/format';
import { useRequest } from '@/lib/useRequest';
import { usePalette } from '@/theme/ThemeProvider';

const productsText = (n: number) => (n === 1 ? '1 продукт' : `${n} продукта`);
const storesText = (n: number) => (n === 1 ? '1 магазин' : `${n} магазина`);

/**
 * „Моята кошница“, step 2 (Л2): POST /basket and the answer.
 * Rule: a store without every product is never called the cheapest; it is
 * listed separately with what it is missing. All sums come from the backend.
 */
export default function BasketResultScreen() {
  const router = useRouter();
  const city = useCity();
  const { items, names, count } = useBasket();
  const key = `${city.code}|${items.map((i) => `${i.product_id}:${i.quantity}`).join(',')}`;
  const result = useRequest(() => api.postBasket({ city: city.code, items }), key);

  const banner = USE_MOCKS ? <MockBanner /> : null;
  const back = <Button title="Промени кошницата" variant="secondary" onPress={() => router.back()} />;

  if (count === 0) {
    return (
      <Screen footer={back}>
        <CenkoSays text="Кошницата е празна. Няма какво да сравня." />
        <AppText variant="title">Кошницата е празна.</AppText>
        <AppText variant="body">Добави продукти, за да ги сравним.</AppText>
      </Screen>
    );
  }
  if (result.status === 'loading') {
    return (
      <Screen banner={banner} scroll={false}>
        <LoadingState text="Сравнявам магазините…" />
      </Screen>
    );
  }
  if (result.status === 'error') {
    return (
      <Screen banner={banner} scroll={false} footer={back}>
        <ErrorState message={result.error} onRetry={result.reload} />
      </Screen>
    );
  }

  const data = result.data;
  // Ordering only (no money is calculated): complete stores cheapest first, then the rest.
  const complete = data.stores.filter((s) => s.missing_product_ids.length === 0).sort((a, b) => a.total - b.total);
  const partial = data.stores
    .filter((s) => s.missing_product_ids.length > 0)
    .sort((a, b) => b.lines.length - a.lines.length || a.total - b.total);
  const cheapest = complete.find((s) => s.store.id === data.cheapest_store_id) ?? null;
  const says = verdict(complete, cheapest);

  return (
    <Screen banner={banner} footer={back}>
      <CenkoSays mood={says.mood} text={says.text} />
      <Answer data={data} complete={complete} cheapest={cheapest} count={count} cityName={city.name} />

      {complete.length > 1 ? (
        <PriceScale
          stores={complete.map((s) => ({ name: s.store.chain, price: s.total }))}
          diffLabel={worstOverpay(complete) ? formatEurDiff(worstOverpay(complete) ?? 0) : undefined}
        />
      ) : null}

      <SourceNote detail={`цени от ${formatDate(data.date)}, ${data.city.name}`} />

      {complete.length > 0 ? (
        <View>
          <AppText variant="title">Магазини с цялата кошница</AppText>
          <AppText variant="label">Докосни магазин, за да видиш цените по продукти.</AppText>
          {complete.map((s, i) => (
            <Animated.View key={s.store.id} entering={FadeInDown.delay(250 + Math.min(i, 8) * 70).duration(320)}>
              <StoreRow
                store={s}
                rank={i + 1}
                cheapest={s.store.id === data.cheapest_store_id}
                requested={count}
                names={names}
              />
            </Animated.View>
          ))}
        </View>
      ) : null}

      {data.top_differences && data.top_differences.length > 0 ? (
        <Heaviest gaps={data.top_differences} stores={data.stores} names={names} />
      ) : null}

      {partial.length > 0 ? (
        <View>
          <AppText variant="title">Без всички продукти</AppText>
          <AppText variant="label">
            Тези магазини нямат част от кошницата, затова не ги сравняваме с останалите.
          </AppText>
          {partial.map((s) => (
            <StoreRow key={s.store.id} store={s} rank={null} cheapest={false} requested={count} names={names} />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

/** What Ценко says about the comparison. */
function verdict(complete: StoreTotal[], cheapest: StoreTotal | null): { mood: Mood; text: string } {
  if (complete.length === 0) return { mood: 'neutral', text: 'Никъде няма всичко. Ето кой какво има.' };
  if (complete.length === 1) return { mood: 'neutral', text: `Само ${complete[0].store.chain} има всичко.` };
  const worst = worstOverpay(complete) ?? 0;
  if (worst === 0) return { mood: 'happy', text: 'Навсякъде струва еднакво. Рядкост.' };
  return {
    mood: 'happy',
    text: `Пазарувай в ${cheapest?.store.chain ?? 'най-евтиния'} и спестяваш до ${formatEur(worst)}.`,
  };
}

/** The biggest overpay among complete stores, as the backend gave it (picking, not calculating). */
function worstOverpay(complete: StoreTotal[]): number | null {
  const values = complete.map((s) => s.overpay_vs_cheapest).filter((v): v is number => v !== null);
  return values.length ? Math.max(...values) : null;
}

/** The one huge number, or a clear sentence when there is nothing to compare. */
function Answer({
  data,
  complete,
  cheapest,
  count,
  cityName,
}: {
  data: BasketResponse;
  complete: StoreTotal[];
  cheapest: StoreTotal | null;
  count: number;
  cityName: string;
}) {
  const label = `Твоята кошница · ${productsText(count)} · ${cityName}`;

  if (complete.length === 0) {
    return (
      <View style={styles.answer}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="display">Никой магазин няма цялата кошница.</AppText>
        <AppText variant="bodyLarge">
          Махни някой продукт или виж по-долу кой магазин какво има.
        </AppText>
      </View>
    );
  }

  if (complete.length === 1 && cheapest) {
    return (
      <View style={styles.answer}>
        <AppText variant="label">{label}</AppText>
        <HeroNumber value={formatEur(cheapest.total)} caption={`Само ${cheapest.store.chain} има цялата кошница.`} />
      </View>
    );
  }

  const worst = worstOverpay(complete) ?? 0;
  if (worst === 0) {
    return (
      <HeroNumber
        label={label}
        value={formatEur(data.min_total ?? 0)}
        caption={`Кошницата струва еднакво в ${storesText(complete.length)}.`}
      />
    );
  }

  return (
    <HeroNumber
      label={label}
      value={formatEur(worst)}
      tone="hot"
      caption={`надплащаш, ако пазаруваш в най-скъпия магазин вместо в ${cheapest?.store.chain ?? 'най-евтиния'}.`}
      accessibilityLabel={`Надплащаш до ${formatEur(worst)}, ако пазаруваш в най-скъпия магазин вместо в ${
        cheapest?.store.chain ?? 'най-евтиния'
      }.`}
    />
  );
}

/** „Най-много тежат“: the products with the biggest gap between stores (from the backend). */
function Heaviest({ gaps, stores, names }: { gaps: PriceGap[]; stores: StoreTotal[]; names: Record<string, string> }) {
  const p = usePalette();
  const chain = (id: string) => stores.find((s) => s.store.id === id)?.store.chain ?? '';
  return (
    <Card>
      <AppText variant="title">Най-много тежат</AppText>
      <AppText variant="label">Продуктите с най-голяма разлика между магазините, за брой.</AppText>
      {gaps.map((g) => (
        <View key={g.product_id} style={[styles.gap, { borderTopColor: p.line }]}>
          <View style={styles.gapName}>
            <AppText variant="strong">{names[g.product_id] ?? g.product_id}</AppText>
            <AppText variant="label">
              {formatEur(g.cheapest.price)} в {chain(g.cheapest.store_id)} · {formatEur(g.priciest.price)} в{' '}
              {chain(g.priciest.store_id)}
            </AppText>
          </View>
          <AppText variant="strong" color="hot">
            {formatEurDiff(g.difference)}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  answer: { gap: 8 },
  gap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  gapName: { flex: 1, gap: 2 },
});
