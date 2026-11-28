import { Text, type TextProps } from 'react-native';

import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';
import { fontSize, type ColorToken } from '@/theme/tokens';

type Variant = 'label' | 'body' | 'bodyLarge' | 'strong' | 'title' | 'display';

const VARIANTS = {
  // Small grey line above a number: "Твоята кошница · 3 продукта"
  label: { fontFamily: font.semibold, fontSize: fontSize.label, lineHeight: 20 },
  body: { fontFamily: font.regular, fontSize: fontSize.body, lineHeight: 25 },
  bodyLarge: { fontFamily: font.regular, fontSize: fontSize.bodyLarge, lineHeight: 27 },
  strong: { fontFamily: font.extrabold, fontSize: fontSize.body, lineHeight: 24 },
  title: { fontFamily: font.extrabold, fontSize: fontSize.title, lineHeight: 28, letterSpacing: -0.4 },
  display: { fontFamily: font.extrabold, fontSize: fontSize.display, lineHeight: 38, letterSpacing: -1.2 },
} as const;

const DEFAULT_COLOR: Record<Variant, ColorToken> = {
  label: 'muted',
  body: 'fg',
  bodyLarge: 'fg',
  strong: 'fg',
  title: 'fg',
  display: 'fg',
};

export type AppTextProps = TextProps & {
  variant?: Variant;
  color?: ColorToken;
};

/** All text in the app goes through this, so font and colours stay consistent. */
export function AppText({ variant = 'body', color, style, ...props }: AppTextProps) {
  const p = usePalette();
  return (
    <Text
      {...props}
      accessibilityRole={props.accessibilityRole ?? (variant === 'title' || variant === 'display' ? 'header' : undefined)}
      style={[VARIANTS[variant], { color: p[color ?? DEFAULT_COLOR[variant]] }, style]}
    />
  );
}
