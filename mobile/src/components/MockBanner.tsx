import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';

/**
 * Strip on every screen that shows mock data. Mock data is for development only;
 * the demo shows real data, so if this strip is visible on Sunday, something is wrong.
 */
export function MockBanner({ text = 'ТЕСТОВИ ДАННИ · не са реални цени' }: { text?: string }) {
  const p = usePalette();
  return (
    <View
      style={[styles.root, { backgroundColor: p.hot }]}
      accessibilityRole="alert"
      accessibilityLabel="Тестови данни. Това не са реални цени.">
      <AppText variant="label" style={[styles.text, { color: p.onAccent }]}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingVertical: 6, paddingHorizontal: 16, alignItems: 'center' },
  text: { letterSpacing: 0.6 },
});
