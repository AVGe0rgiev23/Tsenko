import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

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

/** The one huge number per screen that answers the screen's question. */
export function HeroNumber({ label, value, caption, tone = 'accent', accessibilityLabel }: Props) {
  const p = usePalette();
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
        {value}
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
