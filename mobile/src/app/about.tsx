import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Mascot } from '@/components/Mascot';
import { Screen } from '@/components/Screen';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { SOURCE } from '@/content/facts';

const REPO_URL = 'https://github.com/AVGe0rgiev23/Tsenko';

// First version of „За Ценко“. Лея finishes the texts and the first-open screen (Л4).
export default function AboutScreen() {
  return (
    <Screen>
      <Mascot says="Държавата събира цените. Ние ги проверяваме." size={200} />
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
          Отворените данни на Комисията за защита на потребителите ({SOURCE.name}). Цените за деня се публикуват на
          следващия ден.
        </AppText>
        <AppText variant="strong" color="accent">
          Показваме несъответствия, не обвинения.
        </AppText>
      </View>
      <View style={styles.section}>
        <AppText variant="title">Тема</AppText>
        <ThemeSwitch />
      </View>
      <Button title="Кодът е отворен" variant="secondary" onPress={() => Linking.openURL(REPO_URL)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
});
