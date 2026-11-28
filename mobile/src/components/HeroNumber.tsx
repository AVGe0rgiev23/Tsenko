import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';
import { fontSize } from '@/theme/tokens';

type Props = {
  /** Small grey line above: "Твоята кошница · 3 продукта". */
  label?: string;
  /** Already formatted by the caller, e.g. "1,30 €" or "376". */
  value: string;
  /** One sentence under the number that says what it means. */
  caption?: string;
  /** accent = the normal big number, hot = overpaying / a problem. */
  tone?: 'accent' | 'hot';
  /** Read by screen readers instead of label + value + caption. */
  accessibilityLabel?: string;
};

const NUMBER = /\d[\d ]*(?:,\d+)?/;

/** The first number in an already formatted value, and how to print it again at any size. */
function parseValue(value: string): { target: number; format: (n: number) => string } | null {
  const m = NUMBER.exec(value);
  if (!m) return null;
  const [intPart, decPart = ''] = m[0].split(',');
  const decimals = decPart.length;
  const grouped = intPart.includes(' ');
  const target = Number(intPart.replace(/ /g, '')) + (decimals ? Number(`0.${decPart}`) : 0);
  const format = (n: number) => {
    const [i, d] = n.toFixed(decimals).split('.');
    const int = grouped ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : i;
    return value.slice(0, m.index) + (d ? `${int},${d}` : int) + value.slice(m.index + m[0].length);
  };
  return { target, format };
}

/**
 * Counts the first number in a formatted value up from zero, keeping its format
 * ("376" → 0…376, "+0,42 €" → +0,00…+0,42 €). Like the website.
 */
function useCountUp(value: string, duration = 900): string {
  const reduce = useReducedMotion();
  const parsed = useMemo(() => parseValue(value), [value]);
  const [frame, setFrame] = useState<{ value: string; t: number }>({ value: '', t: 1 });

  useEffect(() => {
    if (reduce || !parsed) return;
    const start = Date.now();
    let id = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      setFrame({ value, t });
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value, parsed, reduce, duration]);

  if (reduce || !parsed) return value;
  const t = frame.value === value ? frame.t : 0;
  return parsed.format(parsed.target * (1 - Math.pow(1 - t, 3))); // ease-out
}

/** The one huge number per screen that answers the screen's question. */
export function HeroNumber({ label, value, caption, tone = 'accent', accessibilityLabel }: Props) {
  const p = usePalette();
  const shown = useCountUp(value);
  // adjustsFontSizeToFit only works on phones. On the web the number would be cut („+0,4…“)
  // on narrow screens, so there it shrinks from the measured width instead.
  const [width, setWidth] = useState(0);
  const size =
    Platform.OS === 'web' && width > 0
      ? Math.max(fontSize.hero * 0.4, Math.min(fontSize.hero, width / (value.length * 0.62)))
      : fontSize.hero;
  return (
    <View
      onLayout={Platform.OS === 'web' ? (e) => setWidth(e.nativeEvent.layout.width) : undefined}
      style={styles.root}
      accessible
      accessibilityLabel={accessibilityLabel ?? [label, value, caption].filter(Boolean).join('. ')}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      {/* Layout animations follow the phone's "reduce motion" setting. */}
      <Animated.Text
        entering={FadeInDown.duration(500)}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.4}
        style={[
          styles.value,
          { color: p[tone] },
          size !== fontSize.hero && { fontSize: size, lineHeight: size * 1.05, letterSpacing: -size * 0.05 },
        ]}>
        {shown}
      </Animated.Text>
      {caption ? <AppText variant="bodyLarge">{caption}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  value: {
    fontFamily: font.extrabold,
    fontSize: fontSize.hero,
    lineHeight: fontSize.hero * 1.05,
    letterSpacing: -fontSize.hero * 0.05,
  },
});
