import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CenkoSays } from '@/components/Cenko';
import { FilterChips } from '@/components/FilterChips';
import { ErrorState, LoadingState } from '@/components/LoadingState';
import { MockBanner } from '@/components/MockBanner';
import { ProductRow } from '@/components/ProductRow';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { api, USE_MOCKS } from '@/lib/api/client';
import type { Product } from '@/lib/api/types';
import { useBasket } from '@/lib/basket';
import { useCity } from '@/lib/city';
import { formatDate } from '@/lib/format';
import { matches } from '@/lib/search';
import { useRequest } from '@/lib/useRequest';
import { gutter } from '@/theme/tokens';

type Filter = 'all' | 'basket';

const productsText = (n: number) => (n === 1 ? '1 продукт' : `${n} продукта`);

/**
 * „Моята кошница“, step 1 (Л1): pick the products and how many.
 * GET /products?city= gives the list; „Сравни“ opens the result (Л2).
 */
export default function BasketScreen() {
  const router = useRouter();
  const city = useCity();
  const { quantities, count, setQuantity, clear } = useBasket();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  // A new search or filter starts at the top of the list, so no result is hidden above.
  const listRef = useRef<FlatList<Product>>(null);
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [query, filter]);

  const products = useRequest(() => api.getProducts(city.code), city.code);

  const visible = useMemo(() => {
    const list = products.data?.products ?? [];
    return list.filter((p) => (filter === 'all' || quantities[p.id]) && matches(p.name, query));
  }, [products.data, filter, quantities, query]);

  const onChange = useCallback((id: string, q: number, name: string) => setQuantity(id, q, name), [setQuantity]);

  const renderItem = useCallback(
    ({ item, index }: { item: Product; index: number }) => (
      <ProductRow
        index={index}
        id={item.id}
        name={item.name}
        storeCount={item.prices.length}
        quantity={quantities[item.id] ?? 0}
        onChange={onChange}
      />
    ),
    [quantities, onChange],
  );

  const banner = USE_MOCKS ? <MockBanner /> : null;

  if (products.status === 'loading') {
    return (
      <Screen banner={banner} scroll={false}>
        <LoadingState text="Зареждам продуктите…" />
      </Screen>
    );
  }
  if (products.status === 'error') {
    return (
      <Screen banner={banner} scroll={false}>
        <ErrorState message={products.error} onRetry={products.reload} />
      </Screen>
    );
  }

  const total = products.data.products.length;

  return (
    <Screen
      banner={banner}
      scroll={false}
      footer={
        <Button
          title={count === 0 ? 'Добави поне един продукт' : `Сравни ${productsText(count)}`}
          disabled={count === 0}
          accessibilityHint={`Показва колко струва кошницата във всеки магазин в ${city.name}`}
          onPress={() => {
            Keyboard.dismiss();
            router.push('/basket-result');
          }}
        />
      }>
      <View style={styles.top}>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Търси: мляко, масло, Barilla…"
          accessibilityLabel="Търси продукт"
        />
        <FilterChips<Filter>
          accessibilityLabel="Покажи"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `Всички · ${total}` },
            { value: 'basket', label: `В кошницата · ${count}` },
          ]}
        />
      </View>

      <FlatList
        ref={listRef}
        data={visible}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        extraData={quantities}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          filter === 'all' && !query ? (
            <View style={styles.intro}>
              <CenkoSays
                mood={count > 0 ? 'happy' : 'neutral'}
                nudge={count}
                text={
                  count === 0
                    ? `Избери какво купуваш. Аз ще обиколя магазините в ${city.name}.`
                    : `${productsText(count)} в кошницата. Натисни „Сравни“, щом си готов.`
                }
              />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <AppText variant="strong">
              {filter === 'basket' && !query ? 'Кошницата е празна.' : `Няма продукт „${query}“.`}
            </AppText>
            <AppText variant="body" color="muted">
              {filter === 'basket' && !query
                ? 'Добави продукти от „Всички“.'
                : 'Списъкът е с основните продукти, проверени на ръка. Опитай с друга дума.'}
            </AppText>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <AppText variant="label">
              {productsText(total)} · цени от {formatDate(products.data.date)} · източник КЗП
            </AppText>
            {count > 0 ? (
              <Pressable
                onPress={clear}
                accessibilityRole="button"
                style={styles.clear}
                hitSlop={4}>
                <AppText variant="label" color="hot" style={styles.underline}>
                  Изчисти кошницата
                </AppText>
              </Pressable>
            ) : null}
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 8, gap: 12 },
  list: { paddingHorizontal: gutter, paddingBottom: 24 },
  intro: { paddingTop: 8, paddingBottom: 8 },
  empty: { paddingVertical: 32, gap: 8 },
  footer: { paddingTop: 20, gap: 8, alignItems: 'flex-start' },
  clear: { minHeight: 44, justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
});
