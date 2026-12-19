// Fitness uses a dedicated dark surface in both app themes.
export const steel = {
  top: '#303B48',
  bg: '#0B1016',
  panel: '#161E27',
  raised: '#25303D',
  edge: '#3B4754',
  ink: '#F6F9FC',
  muted: '#B3BFCC',
  blue: '#99D5FF',
  silver: '#DBE6F1',
  tint: '#24394B',
  action: ['#F7FAFE', '#A7B8C9'],
  backdrop: ['#303B48', '#17202A', '#0B1016'],
};

export function useStepPalette<P>(_light: P, dark: P): { palette: P; isDark: boolean } {
  return { palette: dark, isDark: true };
}

// Styles are built once per (factory, palette) and shared by every component
// instance, so list rows and calendar cells don't each rebuild a StyleSheet.
const styleCache = new WeakMap<Function, Map<unknown, unknown>>();

export function useStepStyles<P, S>(light: P, dark: P, createStyles: (palette: P) => S) {
  const { palette, isDark } = useStepPalette(light, dark);
  let byPalette = styleCache.get(createStyles);
  if (!byPalette) {
    byPalette = new Map();
    styleCache.set(createStyles, byPalette);
  }
  let styles = byPalette.get(palette) as S | undefined;
  if (!styles) {
    styles = createStyles(palette);
    byPalette.set(palette, styles);
  }
  return { palette, styles, isDark };
}
