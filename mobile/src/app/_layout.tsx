import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { BasketProvider } from '@/lib/basket';
import { CityProvider } from '@/lib/city';
import { OnboardingProvider, useOnboarding } from '@/lib/onboarding';
import { ServerStatusProvider } from '@/lib/serverStatus';
import { font, fontFiles } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  // Reloading on /about keeps a way back to the tabs.
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ServerStatusProvider>
        <CityProvider>
          <OnboardingProvider>
            <BasketProvider>
              <RootStack />
            </BasketProvider>
          </OnboardingProvider>
        </CityProvider>
      </ServerStatusProvider>
    </ThemeProvider>
  );
}

function RootStack() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const { scheme, palette: p, ready } = useTheme();
  const onboarding = useOnboarding();
  const loaded = (fontsLoaded || !!fontError) && ready && onboarding.ready;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, primary: p.accent, background: p.bg, card: p.bg, text: p.fg, border: p.line },
    fonts: {
      regular: { fontFamily: font.regular, fontWeight: '400' as const },
      medium: { fontFamily: font.semibold, fontWeight: '600' as const },
      bold: { fontFamily: font.extrabold, fontWeight: '800' as const },
      heavy: { fontFamily: font.extrabold, fontWeight: '800' as const },
    },
  };

  return (
    <NavThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: font.extrabold, fontSize: 20 },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="basket-result" options={{ title: 'Сравнение', headerBackTitle: 'Кошница' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="about" options={{ title: 'За Ценко', presentation: 'modal' }} />
        <Stack.Screen name="city" options={{ title: 'Избери град', presentation: 'modal' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Няма такава страница' }} />
      </Stack>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
    </NavThemeProvider>
  );
}
