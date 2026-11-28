import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

const ALT = 'Ценко: миеща мечка в пазарска кошница, която гледа шокирано касова бележка';

type Props = {
  /** What Ценко says, in a speech bubble above him. */
  says?: string;
  size?: number;
  /** "face" = just the head, for small places. */
  variant?: 'full' | 'face';
};

/** Ценко, the raccoon. With an optional speech bubble, as on the website. */
export function Mascot({ says, size = 220, variant = 'full' }: Props) {
  const p = usePalette();
  const reduce = useReducedMotion();
  const float = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    float.set(withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduce, float]);
  // He floats and sways a little; the bubble floats with him, as on the website.
  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -float.get() * 6 }, { rotate: `${(float.get() - 0.5) * 2}deg` }],
  }));
  return (
    <Animated.View style={[styles.root, floatStyle]}>
      {says ? (
        <Animated.View
          entering={FadeIn.duration(300).delay(400)}
          style={[styles.bubble, { backgroundColor: p.surface, borderColor: p.line }]}>
          <AppText variant="strong" style={styles.bubbleText}>
            {says}
          </AppText>
          <View style={[styles.tail, { backgroundColor: p.surface, borderColor: p.line }]} />
        </Animated.View>
      ) : null}
      <Animated.Image
        source={
          variant === 'face'
            ? require('../../assets/images/brand/mascot-face.png')
            : require('../../assets/images/brand/mascot.png')
        }
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityLabel={ALT}
        accessibilityRole="image"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 4 },
  bubble: {
    maxWidth: 280,
    borderWidth: 1,
    borderRadius: radius.lg + 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 6,
  },
  bubbleText: { lineHeight: 23 },
  tail: {
    position: 'absolute',
    bottom: -7,
    right: 48,
    width: 14,
    height: 14,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
});
