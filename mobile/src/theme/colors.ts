// TEMPORARY (Г1): just enough colour so the skeleton isn't blinding.
// Г2 replaces this with the real theme: tokens copied from
// frontend/src/design/tokens.ts, Manrope, and the dark/light switch.
// Do not add new colours here; take them from tokens.ts when Г2 lands.
import { useColorScheme } from 'react-native';

export const colors = {
  dark: {
    bg: '#221F1D',
    surface: '#2C2A28',
    line: '#434747',
    fg: '#FFFFFF',
    muted: '#9EA7A6',
    accent: '#B0CA6F',
  },
  light: {
    bg: '#FFFFFF',
    surface: '#F1F6E6',
    line: '#C0D9D3',
    fg: '#221F1D',
    muted: '#626862',
    accent: '#5A6E2C',
  },
} as const;

export type Palette = Record<keyof (typeof colors)['dark'], string>;

/** Dark is the default; light only when the device asks for it. */
export function usePalette(): Palette {
  return useColorScheme() === 'light' ? colors.light : colors.dark;
}
