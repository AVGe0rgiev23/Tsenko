import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { QuantityStepper } from '@/components/QuantityStepper';
import { usePalette } from '@/theme/ThemeProvider';

type Props = {
  id: string;
  name: string;
  /** How many of the city's stores have this product (from the backend data). */
  storeCount: number;
  quantity: number;
  onChange: (id: string, quantity: number, name: string) => void;
  /** Position in the list: the first rows slide in one after another. */
  index?: number;
};

const storesText = (n: number) => (n === 1 ? 'в 1 магазин' : `в ${n} магазина`);

/** One product in the picker: name, where it is sold, and the quantity buttons. */
export const ProductRow = memo(function ProductRow({ id, name, storeCount, quantity, onChange, index = 99 }: Props) {
  const p = usePalette();
  return (
    <Animated.View
      entering={index < 10 ? FadeInDown.delay(index * 45).duration(320) : undefined}
      style={[styles.row, { borderBottomColor: p.line }]}>
      <View style={styles.text}>
        <AppText variant="strong">{name}</AppText>
        <AppText variant="label">{storesText(storeCount)}</AppText>
      </View>
      <QuantityStepper quantity={quantity} onChange={(q) => onChange(id, q, name)} productName={name} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, gap: 2 },
});
