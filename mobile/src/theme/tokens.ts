// Design tokens, copied from frontend/src/design/tokens.ts (the website).
// That file is the source of truth: change colours there first, then here.
// Direction C2 „Скала“, palette from the avatar designer. Dark is the default.

export const colors = {
  dark: {
    bg: '#221F1D',
    surface: '#2C2A28',
    line: '#434747',
    fg: '#FFFFFF',
    muted: '#9EA7A6',
    accent: '#B0CA6F', // buttons, links, the scale bracket, big numbers
    onAccent: '#221F1D',
    cool: '#C0D9D3', // cheapest / fine
    hot: '#E0805F', // overpaying / price higher than reported
  },
  light: {
    bg: '#FFFFFF',
    surface: '#F1F6E6',
    line: '#C0D9D3',
    fg: '#221F1D',
    muted: '#626862',
    accent: '#5A6E2C',
    onAccent: '#FFFFFF',
    cool: '#3F6B63',
    hot: '#B5502F',
  },
} as const;

export type ColorToken = keyof (typeof colors)['dark'];
export type Palette = Record<ColorToken, string>;
export type Scheme = keyof typeof colors;

/** Pure black from the palette (device frames, shadows). */
export const ink = '#000000';

export const radius = { sm: 6, md: 10, lg: 12, pill: 999 } as const;

/**
 * Type scale in px. The app never goes below 15 px (pensioners are users too),
 * so `label` is 15 here, where the website uses 13.
 */
export const fontSize = {
  label: 15,
  body: 17,
  bodyLarge: 18,
  title: 22,
  display: 34,
  hero: 88,
} as const;

/** Minimum touch target. */
export const minTarget = 44;

/** Side padding of every screen. */
export const gutter = 20;
