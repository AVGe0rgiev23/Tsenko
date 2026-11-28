import { Link, Redirect, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CityChip } from '@/components/CityChip';
import { useOnboarding } from '@/lib/onboarding';
import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';

/** The three tabs: Кошница · Бележка · Одит. „За Ценко“ opens from the header. */
export default function TabLayout() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { done } = useOnboarding();

  // The first time the app opens, show the welcome screen first (only once).
  if (!done) return <Redirect href="/welcome" />;

  return (
    <Tabs
      screenOptions={{
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: p.bg, borderBottomWidth: 1, borderBottomColor: p.line },
        headerTitleStyle: { fontFamily: font.extrabold, fontSize: 20, color: p.fg },
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 8 }}>
            <CityChip />
            <Link href="/about" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="За Ценко"
                style={({ pressed }) => ({
                  width: 44,
                  height: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.5 : 1,
                })}>
                <SymbolView name={{ ios: 'info.circle', android: 'info', web: 'info' }} size={26} tintColor={p.fg} />
              </Pressable>
            </Link>
          </View>
        ),
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.muted,
        // Taller than the default so 15px labels fit (the plan's minimum text size).
        tabBarStyle: { height: 68 + insets.bottom, paddingTop: 6, backgroundColor: p.bg, borderTopColor: p.line },
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 15 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Кошница',
          headerTitle: 'Моята кошница',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="receipt"
        options={{
          title: 'Бележка',
          headerTitle: 'Бележката не лъже',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'receipt', android: 'receipt_long', web: 'receipt_long' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="audit"
        options={{
          title: 'Одит',
          headerTitle: 'Одит на държавата',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'checklist', android: 'fact_check', web: 'fact_check' }} tintColor={color} size={24} />
          ),
        }}
      />
    </Tabs>
  );
}
