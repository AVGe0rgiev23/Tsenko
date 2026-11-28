import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/**
 * The selected city, top right, as on the website's phone mock-ups.
 * Г3 turns this into the city picker (saved on the phone, default Бургас).
 */
export function CityChip({ name = 'Бургас' }: { name?: string }) {
  const p = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={`Град: ${name}`}
      style={[styles.chip, { backgroundColor: p.surface }]}>
      <AppText variant="label" color="fg">
        {name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: radius.sm, paddingHorizontal: 10, minHeight: 32, justifyContent: 'center' },
});
