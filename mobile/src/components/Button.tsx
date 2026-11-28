import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

type Props = {
  title: string;
  onPress?: () => void;
  /** primary = filled accent (one per screen), secondary = accent outline. */
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
  /** Optional icon after the text. */
  icon?: ReactNode;
  accessibilityHint?: string;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Big, easy-to-hit button (56 px high), as on the website. */
export function Button({ title, onPress, variant = 'primary', disabled, loading, icon, accessibilityHint }: Props) {
  const p = usePalette();
  const primary = variant === 'primary';
  const fg = primary ? p.onAccent : p.accent;
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      onPressIn={() => {
        if (!reduce) scale.set(withSpring(0.96, { damping: 15, stiffness: 400 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 10, stiffness: 300 }));
      }}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.();
      }}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        styles.base,
        primary ? { backgroundColor: p.accent } : { borderColor: p.accent, borderWidth: 1.5 },
        { opacity: disabled ? 0.5 : 1 },
        pressStyle,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          <AppText variant="strong" style={{ color: fg }}>
            {title}
          </AppText>
          {icon}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: radius.lg,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
