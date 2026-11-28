import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { StatusIcon } from '@/components/StatusIcon';
import type { StoreTotal } from '@/lib/api/types';
import { formatDate, formatEur, formatEurDiff } from '@/lib/format';
import { usePalette } from '@/theme/ThemeProvider';

type Props = {
  store: StoreTotal;
  /** 1, 2, 3… among the complete stores; null for an incomplete basket. */
  rank: number | null;
  cheapest: boolean;
  /** How many products the person asked for. */
  requested: number;
  names: Record<string, string>;
};

/**
 * One store in the result. Tap to see each product's price and the official
 * file it comes from. Every number here is from the backend.
 */
export function StoreRow({ store, rank, cheapest, requested, names }: Props) {
  const p = usePalette();
  const [open, setOpen] = useState(false);
  const complete = store.missing_product_ids.length === 0;
  const have = store.lines.length;

  const summary = complete
    ? cheapest
      ? 'Най-евтино'
      : `${formatEurDiff(store.overpay_vs_cheapest ?? 0)} над най-евтиното`
    : `${have} от ${requested} продукта`;

  return (
    <View style={[styles.root, { borderBottomColor: p.line }]}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${store.store.chain}, ${store.store.name}. ${formatEur(store.total)}. ${summary}.`}
        accessibilityHint={open ? 'Скрива цените по продукти' : 'Показва цените по продукти и източника'}
        style={({ pressed }) => [styles.head, { opacity: pressed ? 0.7 : 1 }]}>
        {rank !== null ? (
          <AppText variant="strong" color="muted" style={styles.rank}>
            {rank}
          </AppText>
        ) : null}
        <View style={styles.name}>
          <AppText variant="strong">{store.store.chain}</AppText>
          <AppText variant="label" numberOfLines={open ? undefined : 1}>
            {store.store.name}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="strong">{formatEur(store.total)}</AppText>
          {complete ? (
            <View style={styles.status}>
              <StatusIcon status={cheapest ? 'match' : 'higher'} size={16} />
              <AppText variant="label" color={cheapest ? 'cool' : 'hot'}>
                {cheapest ? 'Най-евтино' : `${formatEurDiff(store.overpay_vs_cheapest ?? 0)}`}
              </AppText>
            </View>
          ) : (
            <AppText variant="label">
              {have} от {requested}
            </AppText>
          )}
        </View>
      </Pressable>

      {!complete ? (
        <AppText variant="label" color="hot" style={styles.missing}>
          Липсва: {store.missing_product_ids.map((id) => names[id] ?? id).join(', ')}
        </AppText>
      ) : null}

      {open ? (
        <View style={[styles.lines, { backgroundColor: p.surface }]}>
          {store.lines.map((l) => (
            <View key={l.product_id} style={styles.line}>
              <View style={styles.name}>
                <AppText variant="body">
                  {names[l.product_id] ?? l.product_id}
                  {l.quantity > 1 ? ` × ${l.quantity}` : ''}
                </AppText>
                <AppText variant="label">
                  {l.source.file}, {formatDate(l.source.date)}
                  {l.match_level === 'HIGH' ? ' · сходен продукт' : ''}
                </AppText>
              </View>
              <AppText variant="strong">{formatEur(l.line_total)}</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  rank: { width: 20 },
  name: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end', gap: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  missing: { paddingBottom: 10 },
  lines: { borderRadius: 10, padding: 14, gap: 12, marginBottom: 10 },
  line: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
});
