import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import 'react-native-reanimated';

import { colors } from '@/theme/colors';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  // Reloading on /about keeps a way back to the tabs.
  anchor: '(tabs)',
};

export default function RootLayout() {
  const isLight = useColorScheme() === 'light';
  const p = isLight ? colors.light : colors.dark;
  const base = isLight ? DefaultTheme : DarkTheme;

  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: p.accent,
      background: p.bg,
      card: p.bg,
      text: p.fg,
      border: p.line,
    },
  };

  return (
    <ThemeProvider value={theme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="about" options={{ title: 'За Ценко', presentation: 'modal' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Няма такава страница' }} />
      </Stack>
      <StatusBar style={isLight ? 'dark' : 'light'} />
    </ThemeProvider>
  );
}
