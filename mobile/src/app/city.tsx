import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useCitySelection } from '@/lib/city';
import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';
import { fontSize, gutter, minTarget, radius } from '@/theme/tokens';

/** City picker (modal). Lists the cities that have data; the choice is saved on the phone. */
export default function CityScreen() {
  const p = usePalette();
  const { city, setCity, cities, error, reload } = useCitySelection();
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('bg');
    return (cities ?? []).filter((c) => !q || c.name.toLocaleLowerCase('bg').includes(q));
  }, [cities, query]);

  return (
    <View style={[styles.root, { backgroundColor: p.bg }]}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Търси град"
        placeholderTextColor={p.muted}
        accessibilityLabel="Търси град"
        autoCorrect={false}
        style={[styles.search, { backgroundColor: p.surface, color: p.fg, fontFamily: font.regular }]}
      />

      {error ? (
        <View style={styles.center}>
          <AppText>{error}</AppText>
          <Button title="Опитай пак" variant="secondary" onPress={reload} />
        </View>
      ) : !cities ? (
        <View style={styles.center}>
          <ActivityIndicator color={p.accent} />
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(c) => c.code}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.line }} />}
          ListEmptyComponent={<AppText color="muted">Няма такъв град с данни.</AppText>}
          renderItem={({ item }) => {
            const selected = item.code === city.code;
            return (
              <Pressable
                onPress={() => {
                  setCity(item);
                  router.back();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
                <AppText variant={selected ? 'strong' : 'body'} color={selected ? 'accent' : 'fg'}>
                  {item.name}
                </AppText>
                {selected ? (
                  <AppText variant="label" color="accent">
                    избран
                  </AppText>
                ) : null}
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: gutter, paddingTop: 16, gap: 12 },
  search: { minHeight: minTarget + 4, borderRadius: radius.md, paddingHorizontal: 14, fontSize: fontSize.body },
  center: { paddingTop: 40, alignItems: 'center', gap: 16 },
  row: { minHeight: minTarget + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
