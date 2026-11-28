import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useServerStatus } from '@/lib/serverStatus';
import { usePalette } from '@/theme/ThemeProvider';
import { minTarget } from '@/theme/tokens';

/** Shown by <Screen> when GET /health failed. Tap to try again. */
export function ServerBanner() {
  const p = usePalette();
  const { status, recheck } = useServerStatus();
  if (status !== 'down') return null;
  return (
    <View style={[styles.root, { backgroundColor: p.surface, borderBottomColor: p.hot }]} accessibilityRole="alert">
      <AppText variant="strong" style={styles.text}>
        Сървърът не е достъпен.
      </AppText>
      <Pressable
        onPress={recheck}
        accessibilityRole="button"
        accessibilityLabel="Опитай пак"
        style={({ pressed }) => [styles.retry, { borderColor: p.accent, opacity: pressed ? 0.6 : 1 }]}>
        <AppText variant="label" color="accent">
          Опитай пак
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 2,
  },
  text: { flexShrink: 1 },
  retry: { minHeight: minTarget, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1.5, borderRadius: 10 },
});
