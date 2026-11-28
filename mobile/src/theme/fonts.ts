// Manrope with the Bulgarian letterforms baked in (see assets/fonts/README.md).
// On Android a custom font ignores fontWeight, so each weight is its own family:
// use `font.regular`, `font.semibold` or `font.extrabold`, never fontWeight.

export const font = {
  regular: 'ManropeBG-Regular',
  semibold: 'ManropeBG-SemiBold',
  extrabold: 'ManropeBG-ExtraBold',
} as const;

export const fontFiles = {
  [font.regular]: require('../../assets/fonts/ManropeBG-400Regular.ttf'),
  [font.semibold]: require('../../assets/fonts/ManropeBG-600SemiBold.ttf'),
  [font.extrabold]: require('../../assets/fonts/ManropeBG-800ExtraBold.ttf'),
};
