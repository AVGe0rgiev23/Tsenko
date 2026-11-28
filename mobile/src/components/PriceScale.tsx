import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { formatEur } from '@/lib/format';
import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';

export type ScaleStore = {
  /** Shown under the dot, e.g. "Kaufland". */
  name: string;
  /** Total or price from the backend, in euro. */
  price: number;
};

type Props = {
  /** Complete stores only (a store without the full basket is never on the scale). */
  stores: ScaleStore[];
  /** The difference as the backend gave it, already formatted: "+1,30 € · +43%". */
  diffLabel?: string;
};

const PAD = 0.1; // keep the end dots away from the screen edge
const DOT = 18;

/**
 * The C2 „Скала“: stores from cheapest to most expensive on one line,
 * with a bracket over the gap. Same drawing as on the website.
 * Positions on the line are layout only; no money is calculated here.
 */
export function PriceScale({ stores, diffLabel }: Props) {
  const p = usePalette();
  const [width, setWidth] = useState(0);

  if (stores.length === 0) return null;
  const sorted = [...stores].sort((a, b) => a.price - b.price);
  const lo = sorted[0];
  const hi = sorted[sorted.length - 1];
  const span = hi.price - lo.price;
  const x = (price: number) =>
    width * (span === 0 ? 0.5 : PAD + ((price - lo.price) / span) * (1 - 2 * PAD));

  const a11y =
    sorted.length === 1
      ? `${lo.name}: ${formatEur(lo.price)}`
      : `Най-евтино: ${lo.name}, ${formatEur(lo.price)}. Най-скъпо: ${hi.name}, ${formatEur(hi.price)}.` +
        (diffLabel ? ` Разлика ${diffLabel}.` : '');

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={a11y} style={styles.root}>
      <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && span > 0 ? (
          <Animated.View
            entering={FadeIn.duration(500).delay(300)}
            style={[styles.bracket, { left: x(lo.price), width: x(hi.price) - x(lo.price), borderColor: p.accent }]}
          />
        ) : null}
        {width > 0 && diffLabel && span > 0 ? (
          <Animated.Text
            entering={FadeIn.duration(500).delay(600)}
            numberOfLines={1}
            style={[
              styles.diff,
              { color: p.accent, backgroundColor: p.bg, left: (x(lo.price) + x(hi.price)) / 2 - 80 },
            ]}>
            {diffLabel}
          </Animated.Text>
        ) : null}
        <View style={[styles.axis, { backgroundColor: p.line }]} />
        {width > 0
          ? sorted.map((s, i) => {
              const end = i === 0 || i === sorted.length - 1;
              const color = i === 0 ? p.cool : i === sorted.length - 1 ? p.hot : p.muted;
              const size = end ? DOT : 10;
              return (
                <Animated.View
                  key={`${s.name}-${i}`}
                  entering={ZoomIn.duration(400).delay(100 * i)}
                  style={[
                    styles.dot,
                    { width: size, height: size, left: x(s.price) - size / 2, top: AXIS_Y - size / 2 + 1, backgroundColor: color },
                  ]}
                />
              );
            })
          : null}
      </View>

      <View style={styles.labels}>
        <View>
          <AppText variant="title">{formatEur(lo.price)}</AppText>
          <AppText variant="label">{lo.name}</AppText>
        </View>
        {sorted.length > 1 ? (
          <View style={styles.right}>
            <AppText variant="title" color="hot">
              {formatEur(hi.price)}
            </AppText>
            <AppText variant="label">{hi.name}</AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const AXIS_Y = 52;

const styles = StyleSheet.create({
  root: { gap: 8 },
  track: { height: AXIS_Y + DOT },
  bracket: {
    position: 'absolute',
    top: 24,
    height: AXIS_Y - 24 - 8,
    borderWidth: 2.5,
    borderBottomWidth: 0,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  diff: {
    position: 'absolute',
    top: 0,
    width: 160,
    textAlign: 'center',
    fontFamily: font.extrabold,
    fontSize: 17,
    lineHeight: 24,
  },
  axis: { position: 'absolute', left: 0, right: 0, top: AXIS_Y, height: 2 },
  dot: { position: 'absolute', borderRadius: 999 },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  right: { alignItems: 'flex-end' },
});
