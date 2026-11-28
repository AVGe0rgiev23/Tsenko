import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CenkoFace } from '@/components/Cenko';

/** Ценко busily bobbing, with a sentence, e.g. "Зареждам продуктите…". */
export function LoadingState({ text }: { text: string }) {
  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      <CenkoFace size={104} busy />
      <Animated.View entering={FadeIn.delay(150)}>
        <AppText variant="body" color="muted" style={styles.center}>
          {text}
        </AppText>
      </Animated.View>
    </View>
  );
}

/** The error message from the backend, shown as it is, and a retry button. */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.root} accessibilityLiveRegion="assertive">
      <CenkoFace size={88} />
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
