import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ServerBanner } from '@/components/ServerBanner';
import { usePalette } from '@/theme/ThemeProvider';
import { gutter } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  /** Pinned under the content, e.g. the main button of the screen. */
  footer?: ReactNode;
  /** Shown above everything, e.g. <MockBanner />. */
  banner?: ReactNode;
  /** false when the screen has its own list (FlatList), which must not sit inside a ScrollView. */
  scroll?: boolean;
};

/** Every screen: theme background, side padding, scrolls, optional pinned footer. */
export function Screen({ children, footer, banner, scroll = true }: Props) {
  const p = usePalette();
  return (
    <View style={[styles.root, { backgroundColor: p.bg }]}>
      <ServerBanner />
      {banner}
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
          {children}
        </ScrollView>
      ) : (
        <View style={styles.fill}>{children}</View>
      )}
      {footer ? <View style={[styles.footer, { borderTopColor: p.line }]}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { paddingHorizontal: gutter, paddingTop: 20, paddingBottom: 32, gap: 16 },
  footer: { paddingHorizontal: gutter, paddingVertical: 12, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
