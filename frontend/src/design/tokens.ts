// Design tokens for direction C2 „Скала“ — the single source of truth.
//
// Plain TypeScript on purpose: the web app turns these into CSS variables
// (see themeCss below), and the future Expo app can import the same object.
// Dark is the default; light is applied automatically via prefers-color-scheme.

export const colors = {
  dark: {
    bg: "#0D1017",
    surface: "#171C27",
    line: "#262D3B",
    fg: "#EEF1F7",
    muted: "#98A1B3",
    accent: "#7C9BFF", // brand accent: links, primary button, the scale bracket
    onAccent: "#0D1017",
    hot: "#FF8A6B", // overpaying / price higher than reported
  },
  light: {
    bg: "#F4F6FA",
    surface: "#FFFFFF",
    line: "#D9DEE8",
    fg: "#10141C",
    muted: "#586176",
    accent: "#2F55D4",
    onAccent: "#FFFFFF",
    hot: "#C2401F",
  },
} as const;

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

/** CSS variables for both themes. Injected once in the root layout. */
export const themeCss =
  `:root{color-scheme:dark;${block(colors.dark)}}` +
  `@media (prefers-color-scheme: light){:root{color-scheme:light;${block(colors.light)}}}`;
