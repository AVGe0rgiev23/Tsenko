import { ScrollView, StyleSheet, Text } from 'react-native';

import { usePalette } from '@/theme/colors';

type Props = {
  title: string;
  /** Who builds this screen and which task, e.g. "Лея · Л1". */
  owner: string;
  children?: string;
};

/** Stand-in screen until the real one is built. Remove when the screen lands. */
export function Placeholder({ title, owner, children }: Props) {
  const p = usePalette();
  return (
    <ScrollView
      style={{ backgroundColor: p.bg }}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic">
      <Text style={[styles.title, { color: p.fg }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[styles.owner, { color: p.accent }]}>{owner}</Text>
      {children ? <Text style={[styles.body, { color: p.muted }]}>{children}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: '800' },
  owner: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24 },
});
