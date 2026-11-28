import { Image, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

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
  return (
    <View style={styles.root}>
      {says ? (
        <Animated.View
          entering={ZoomIn.springify().delay(400)}
          style={[styles.bubble, { backgroundColor: p.surface, borderColor: p.line }]}>
          <AppText variant="strong" style={styles.bubbleText}>
            {says}
          </AppText>
          <View style={[styles.tail, { backgroundColor: p.surface, borderColor: p.line }]} />
        </Animated.View>
      ) : null}
      <Image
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
    </View>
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
