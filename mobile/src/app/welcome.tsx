import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Mascot } from '@/components/Mascot';
import { useOnboarding } from '@/lib/onboarding';
import { usePalette } from '@/theme/ThemeProvider';
import { gutter } from '@/theme/tokens';

const POINTS = [
  { n: '1', title: 'Моята кошница', text: 'колко струват твоите продукти във всеки магазин в града.' },
  { n: '2', title: 'Бележката не лъже', text: 'снимаш касовата бележка, Ценко проверява всеки ред.' },
  { n: '3', title: 'Одит на държавата', text: 'грешките в официалните данни, всеки ден.' },
];

/**
 * First open (Л4): Ценко and one sentence. Shown only the first time.
 * Г3 adds the city choice here (default Бургас, saved on the phone).
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const p = usePalette();
  const { finish } = useOnboarding();

  const start = () => {
    finish();
    router.replace('/');
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: p.bg }]} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Mascot says="Здравей! Аз съм Ценко." size={210} />
        <AppText variant="display" style={styles.center}>
          Държавата събира цените. Ние ги проверяваме.
        </AppText>
        <View style={styles.points}>
          {POINTS.map((pt) => (
            <View key={pt.n} style={styles.point}>
              <AppText variant="strong" color="accent" style={styles.num}>
                {pt.n}
              </AppText>
              <AppText variant="body" style={styles.flex}>
                <AppText variant="strong">{pt.title}:</AppText> {pt.text}
              </AppText>
            </View>
          ))}
        </View>
        <AppText variant="label" style={styles.center}>
          Данните са от КЗП (kolkostruva.bg). Показваме несъответствия, не обвинения.
        </AppText>
      </ScrollView>
      <View style={styles.footer}>
        <Button title="Започни" onPress={start} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 16, gap: 20 },
  center: { textAlign: 'center' },
  points: { gap: 12 },
  point: { flexDirection: 'row', gap: 12 },
  num: { width: 20 },
  flex: { flex: 1 },
  footer: { paddingHorizontal: gutter, paddingBottom: 12, paddingTop: 8 },
});
