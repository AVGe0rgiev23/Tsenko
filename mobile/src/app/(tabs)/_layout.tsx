import { Link, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/theme/colors';

/** The three tabs: Кошница · Бележка · Одит. „За Ценко“ opens from the header. */
export default function TabLayout() {
  const p = usePalette();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.muted,
        // Taller than the default so 15px labels fit (the plan's minimum text size).
        tabBarStyle: { height: 68 + insets.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 15, fontWeight: '600' },
        headerRight: () => (
          <Link href="/about" asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="За Ценко"
              hitSlop={8}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                marginRight: 8,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.5 : 1,
              })}>
              <SymbolView
                name={{ ios: 'info.circle', android: 'info', web: 'info' }}
                size={26}
                tintColor={p.fg}
              />
            </Pressable>
          </Link>
        ),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Кошница',
          headerTitle: 'Моята кошница',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="receipt"
        options={{
          title: 'Бележка',
          headerTitle: 'Бележката не лъже',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'receipt', android: 'receipt_long', web: 'receipt_long' }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="audit"
        options={{
          title: 'Одит',
          headerTitle: 'Одит на държавата',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'checklist', android: 'fact_check', web: 'fact_check' }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
    </Tabs>
  );
}
