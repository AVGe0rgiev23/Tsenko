import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';

export default function NotFoundScreen() {
  const p = usePalette();
  return (
    <View style={[styles.container, { backgroundColor: p.bg }]}>
      <AppText variant="title">Тази страница я няма.</AppText>
      <Link href="/" style={styles.link}>
        <AppText variant="strong" color="accent">
          Към кошницата
        </AppText>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  link: { paddingVertical: 12 },
});
