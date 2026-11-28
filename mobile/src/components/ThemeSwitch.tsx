import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { minTarget, radius } from '@/theme/tokens';

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Като телефона' },
  { value: 'dark', label: 'Тъмна' },
  { value: 'light', label: 'Светла' },
];

/** Dark / light / follow the phone. The choice is saved on the phone. */
export function ThemeSwitch() {
  const { preference, setPreference, palette: p } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Тема" style={[styles.root, { backgroundColor: p.surface }]}>
      {OPTIONS.map((o) => {
        const on = o.value === preference;
        return (
          <Pressable
            key={o.value}
            onPress={() => setPreference(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.option, on && { backgroundColor: p.accent }]}>
            <AppText variant="label" style={{ color: on ? p.onAccent : p.fg }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', borderRadius: radius.lg, padding: 4, gap: 4 },
  option: {
    flex: 1,
    minHeight: minTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
