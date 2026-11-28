// Design tokens for direction C2 „Скала“ — the single source of truth.
//
// Plain TypeScript on purpose: the web app turns these into CSS variables
// (see themeCss below), and the future Expo app can import the same object.
// Dark is the default; light is applied automatically via prefers-color-scheme.

// Palette from the avatar designer (coolors): 434747 000000 98AF61 C0D9D3 FFFFFF
// 9EA7A6 626862 221F1D B0CA6F D8E9B5. Values marked "derived" are darker/lighter
// steps of those colours, needed for contrast. `hot` (overpaying) is the one colour
// not in the palette: a muted terracotta chosen to sit with the olive greens.
// Every text colour here passes WCAG AA (≥ 4.5:1) on both bg and surface.
export const colors = {
  dark: {
    bg: "#221F1D",
    surface: "#2C2A28", // derived: between 221F1D and 434747
    line: "#434747",
    fg: "#FFFFFF",
    muted: "#9EA7A6",
    accent: "#B0CA6F", // brand: buttons, links, the scale bracket, big numbers
    onAccent: "#221F1D",
    cool: "#C0D9D3", // cheapest / fine
    hot: "#E0805F", // overpaying / price higher than reported (not in the palette)
  },
  light: {
    bg: "#FFFFFF",
    surface: "#F1F6E6", // derived from D8E9B5
    line: "#C0D9D3",
    fg: "#221F1D",
    muted: "#626862",
    accent: "#5A6E2C", // derived: darker 98AF61, readable on white
    onAccent: "#FFFFFF",
    cool: "#3F6B63", // derived: darker C0D9D3
    hot: "#B5502F",
  },
} as const;

/** Device frame / pure black from the palette. */
export const ink = "#000000";

export type ColorToken = keyof (typeof colors)["dark"];

export const radius = { sm: 6, md: 10, lg: 12, pill: 999 } as const;

/** Type scale in px. `hero` is the one huge number per screen. */
export const fontSize = {
  label: 13,
  body: 17,
  bodyLarge: 18,
  title: 22,
  heroMobile: 88,
  heroDesktop: 152,
} as const;

/** Minimum touch / click target. */
export const minTarget = 44;

const cssName = (token: string) => `--c-${token.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;

function block(palette: Record<string, string>) {
  return Object.entries(palette)
    .map(([token, value]) => `${cssName(token)}:${value};`)
    .join("");
}

/**
 * CSS variables for both themes. Injected once in the root layout.
 * Default: follow the device. A choice from the theme button sets
 * <html data-theme="light|dark">, which wins over the device setting.
 */
export const themeCss =
  `:root{color-scheme:dark;${block(colors.dark)}}` +
  `@media (prefers-color-scheme: light){:root:not([data-theme="dark"]){color-scheme:light;${block(colors.light)}}}` +
  `:root[data-theme="light"]{color-scheme:light;${block(colors.light)}}`;

export const THEME_STORAGE_KEY = "tsenko.theme";

/** Runs before first paint, so a saved choice never flashes the other theme. */
export const themeInitScript = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
