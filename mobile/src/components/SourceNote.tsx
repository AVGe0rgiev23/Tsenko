import { Linking, Pressable } from 'react-native';

import { AppText } from '@/components/AppText';
import { SOURCE } from '@/content/facts';

/** "Източник: КЗП · kolkostruva.bg, архив 26.11.2026". Every number needs one. */
export function SourceNote({ detail }: { detail: string }) {
  const text = `Източник: ${SOURCE.name}, ${detail}`;
  return (
    <Pressable
      onPress={() => Linking.openURL(SOURCE.url)}
      accessibilityRole="link"
      accessibilityLabel={text}
      hitSlop={8}
      style={{ minHeight: 44, justifyContent: 'center' }}>
      <AppText variant="label" style={{ textDecorationLine: 'underline' }}>
        {text}
      </AppText>
    </Pressable>
  );
}
