import { Link } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText';
import { useCity } from '@/lib/city';
import { usePalette } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/** The selected city, top right. Tap → the city picker (/city). */
export function CityChip() {
  const p = usePalette();
  const city = useCity();
  return (
    <Link href="/city" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Град: ${city.name}`}
        accessibilityHint="Отваря избора на град"
        hitSlop={8}
        style={({ pressed }) => [styles.chip, { backgroundColor: p.surface, opacity: pressed ? 0.6 : 1 }]}>
        <AppText variant="label" color="fg">
          {city.name} ▾
        </AppText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: radius.sm, paddingHorizontal: 10, minHeight: 32, justifyContent: 'center' },
});
