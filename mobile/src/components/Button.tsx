import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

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

/** Big, easy-to-hit button (56 px high), as on the website. */
export function Button({ title, onPress, variant = 'primary', disabled, loading, icon, accessibilityHint }: Props) {
  const p = usePalette();
  const primary = variant === 'primary';
  const fg = primary ? p.onAccent : p.accent;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        primary ? { backgroundColor: p.accent } : { borderColor: p.accent, borderWidth: 1.5 },
        { opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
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
    </Pressable>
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
