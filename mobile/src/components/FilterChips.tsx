import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';
import { minTarget, radius } from '@/theme/tokens';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

/** A row of pill buttons where exactly one is selected. */
export function FilterChips<T extends string>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  const p = usePalette();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[
              styles.chip,
              on ? { backgroundColor: p.fg, borderColor: p.fg } : { borderColor: p.line },
            ]}>
            <AppText variant="label" style={{ color: on ? p.bg : p.fg }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    minHeight: minTarget,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
