import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { MAX_QUANTITY } from '@/lib/basket';
import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';
import { minTarget, radius } from '@/theme/tokens';

type Props = {
  quantity: number;
  onChange: (quantity: number) => void;
  /** Product name, for screen readers: "Добави Краве масло…". */
  productName: string;
};

/**
 * "+ Добави" when the product is not in the basket, − 2 + when it is.
 * Every button is at least 44 × 44 px.
 */
export function QuantityStepper({ quantity, onChange: change, productName }: Props) {
  const p = usePalette();
  const onChange = (q: number) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    change(q);
  };

  if (quantity === 0) {
    return (
      <Pressable
        onPress={() => onChange(1)}
        accessibilityRole="button"
        accessibilityLabel={`Добави ${productName}`}
        style={({ pressed }) => [styles.add, { borderColor: p.accent, opacity: pressed ? 0.7 : 1 }]}>
        <AppText variant="strong" color="accent">
          + Добави
        </AppText>
      </Pressable>
    );
  }

  return (
    <Animated.View
      entering={ZoomIn.springify().damping(14)}
      style={[styles.stepper, { backgroundColor: p.accent }]}
      accessibilityLabel={`${productName}: ${quantity} бр.`}>
      <Pressable
        onPress={() => onChange(quantity - 1)}
        accessibilityRole="button"
        accessibilityLabel={quantity === 1 ? `Махни ${productName}` : `Една по-малко ${productName}`}
        style={({ pressed }) => [styles.step, { opacity: pressed ? 0.6 : 1 }]}>
        <AppText style={[styles.sign, { color: p.onAccent }]}>−</AppText>
      </Pressable>
      <Animated.View key={quantity} entering={ZoomIn.duration(180)}>
        <AppText
          variant="strong"
          style={[styles.qty, { color: p.onAccent }]}
          accessibilityLiveRegion="polite">
          {quantity}
        </AppText>
      </Animated.View>
      <Pressable
        onPress={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_QUANTITY}
        accessibilityRole="button"
        accessibilityLabel={`Още една ${productName}`}
        accessibilityState={{ disabled: quantity >= MAX_QUANTITY }}
        style={({ pressed }) => [styles.step, { opacity: quantity >= MAX_QUANTITY ? 0.4 : pressed ? 0.6 : 1 }]}>
        <AppText style={[styles.sign, { color: p.onAccent }]}>+</AppText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  add: {
    minHeight: minTarget,
    minWidth: 112,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, minWidth: 112 },
  step: { width: minTarget, height: minTarget, alignItems: 'center', justifyContent: 'center' },
  sign: { fontFamily: font.extrabold, fontSize: 24, lineHeight: 28 },
  qty: { minWidth: 24, textAlign: 'center' },
});
