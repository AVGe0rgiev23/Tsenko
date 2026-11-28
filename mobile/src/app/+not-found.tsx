import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/theme/colors';

export default function NotFoundScreen() {
  const p = usePalette();
  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <Text style={[styles.title, { color: p.fg }]}>Тази страница я няма.</Text>
      <Link href="/" style={[styles.link, { color: p.accent }]}>
        Към кошницата
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 22, fontWeight: '700' },
  link: { fontSize: 17, paddingVertical: 12 },
});
