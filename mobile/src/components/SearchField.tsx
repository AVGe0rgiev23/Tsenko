import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';
import { fontSize, minTarget, radius } from '@/theme/tokens';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  /** Read by screen readers. */
  accessibilityLabel: string;
};

/** Big search box with a clear (×) button. */
export function SearchField({ value, onChangeText, placeholder, accessibilityLabel }: Props) {
  const p = usePalette();
  return (
    <View style={[styles.root, { backgroundColor: p.surface, borderColor: p.line }]}>
      <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={22} tintColor={p.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={p.muted}
        accessibilityLabel={accessibilityLabel}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="never"
        style={[styles.input, { color: p.fg }]}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Изчисти търсенето"
          style={styles.clear}
          hitSlop={4}>
          <SymbolView name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }} size={22} tintColor={p.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

// Chrome draws its focus ring when outline-style is "auto", whatever the width; RN types don't know "none".
const WEB_NO_OUTLINE: unknown = { outlineStyle: 'none' };

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingLeft: 14,
  },
  input: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: fontSize.body,
    paddingVertical: 12,
    // Web only: the box itself is the frame, no second browser outline inside it.
    ...(Platform.OS === 'web' ? (WEB_NO_OUTLINE as object) : null),
  },
  clear: { width: minTarget, height: minTarget, alignItems: 'center', justifyContent: 'center' },
});
