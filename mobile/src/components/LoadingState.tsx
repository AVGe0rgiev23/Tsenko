import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { usePalette } from '@/theme/ThemeProvider';

/** Centered spinner with a sentence, e.g. "Зареждам продуктите…". */
export function LoadingState({ text }: { text: string }) {
  const p = usePalette();
  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={p.accent} />
      <AppText variant="body" color="muted">
        {text}
      </AppText>
    </View>
  );
}

/** The error message from the backend, shown as it is, and a retry button. */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.root} accessibilityLiveRegion="assertive">
      <AppText variant="title" style={styles.center}>
        Не успях да заредя данните.
      </AppText>
      <AppText variant="body" color="muted" style={styles.center}>
        {message}
      </AppText>
      <Button title="Опитай пак" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  center: { textAlign: 'center' },
});
