import { useRouter } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Mascot } from '@/components/Mascot';
import { Screen } from '@/components/Screen';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { SOURCE } from '@/content/facts';
import { api, USE_MOCKS } from '@/lib/api/client';
import { useCity } from '@/lib/city';
import { formatDate } from '@/lib/format';
import { useOnboarding } from '@/lib/onboarding';
import { useRequest } from '@/lib/useRequest';
import { minTarget } from '@/theme/tokens';

const REPO_URL = 'https://github.com/AVGe0rgiev23/Tsenko';
// The website link comes with Г5 (Vercel deploy); add it here as SITE_URL then.

/** „За Ценко“ (Л4): where the data comes from, how fresh it is, theme, code. */
export default function AboutScreen() {
  const router = useRouter();
  const city = useCity();
  const { reset } = useOnboarding();
  // The date of the newest prices for the city, from the same endpoint as the basket.
  const products = useRequest(() => api.getProducts(city.code), city.code);

  const freshness =
    products.status === 'ok'
      ? `Последните цени за ${city.name} са от ${formatDate(products.data.date)}${USE_MOCKS ? ' (тестови данни)' : ''}.`
      : products.status === 'loading'
        ? 'Проверявам колко са пресни данните…'
        : 'Не успях да проверя колко са пресни данните.';

  return (
    <Screen>
      <Mascot says="Държавата събира цените. Ние ги проверяваме." size={190} />

      <View style={styles.section}>
        <AppText variant="display">Бележката не лъже.</AppText>
        <AppText variant="bodyLarge">
          Ценко е миеща мечка, която рови в държавните данни вместо в кофите. Сравнява цените, които веригите сами
          обявяват, между магазините и с това, което реално си платил на касата.
        </AppText>
      </View>

      <View style={styles.section}>
        <AppText variant="title">Откъде са данните</AppText>
        <AppText variant="body">
          Големите търговски вериги са длъжни всеки ден да подават цените си към Комисията за защита на
          потребителите (КЗП). КЗП ги публикува като отворени данни на kolkostruva.bg. Ценко ползва само тях.
        </AppText>
        <Card>
          <AppText variant="strong" accessibilityLiveRegion="polite">
            {freshness}
          </AppText>
          <AppText variant="label">
            Цените за един ден се публикуват на следващия ден. Бележка от днес може да се провери утре.
          </AppText>
        </Card>
        <Pressable
          onPress={() => Linking.openURL(SOURCE.url)}
          accessibilityRole="link"
          style={styles.link}
          hitSlop={4}>
          <AppText variant="strong" color="accent" style={styles.underline}>
            {SOURCE.name}
          </AppText>
        </Pressable>
      </View>

      <View style={styles.section}>
        <AppText variant="title">Показваме несъответствия, не обвинения.</AppText>
        <AppText variant="body">
          Когато цената на касата е различна от обявената, пишем „несъответствие“. Една бележка доказва една
          покупка, не нарушение. Всяко число в приложението води до файла и датата в държавните данни.
        </AppText>
      </View>

      <View style={styles.section}>
        <AppText variant="title">Тема</AppText>
        <ThemeSwitch />
      </View>

      <View style={styles.section}>
        <AppText variant="title">Отворен код</AppText>
        <AppText variant="body">
          Кодът е публичен: всеки може да провери как смятаме. Направено на LiberHack 2026 в Бургас.
        </AppText>
        <Button title="Виж кода в GitHub" variant="secondary" onPress={() => Linking.openURL(REPO_URL)} />
      </View>

      <Pressable
        onPress={() => {
          reset();
          router.replace('/welcome');
        }}
        accessibilityRole="button"
        style={styles.link}
        hitSlop={4}>
        <AppText variant="label" style={styles.underline}>
          Покажи началния екран отново
        </AppText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  link: { minHeight: minTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline' },
});
