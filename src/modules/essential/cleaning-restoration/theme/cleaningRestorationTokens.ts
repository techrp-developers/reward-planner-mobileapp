<<<<<<< HEAD
import { useServicesTheme } from '../../../services/utils/useServicesTheme';

/** Reward Planners care palette (light). */
export const lightPalette = {
  brand: '#FFCC29', brandSelected: '#FFC928', ink: '#111111', text: '#12141C', muted: '#68707C',
  canvas: '#FFFFFF', surface: '#F5F6F8', inactiveTab: '#F2F2F4', cream: '#FFF8E4',
  selectedBorder: '#F3BD24', border: '#E8E8ED', info: '#FFF6DB', success: '#23864B', error: '#D32F2F',
=======
import { useAppTheme } from '../../../../theme/ThemeContext';

export const bannerYellow = { light: '#FFF7DA', main: '#FFEDB0', edge: '#FFE07E' };

/** Reward Planners care palette (light). */
export const lightPalette = {
  brand: bannerYellow.main, brandSelected: bannerYellow.main, ink: '#111111', text: '#12141C', muted: '#68707C',
  canvas: '#FFFFFF', surface: '#F5F6F8', inactiveTab: '#F2F2F4', cream: bannerYellow.light,
  selectedBorder: bannerYellow.edge, border: '#E8E8ED', info: '#FFF6DB', success: '#23864B', error: '#D32F2F',
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  disabled: '#9CA3AF', errorSurface: '#FDECEA', transparent: 'transparent',
  shoes: { background: '#FFF7CD', icon: '#7A5A00' }, leather: { background: '#FCEBDD', icon: '#6B4423' },
  bag: { background: '#FFF6E6', icon: '#5C4A2E' }, jacket: { background: '#E4F2FC', icon: '#28527A' },
  sofa: { background: '#E8F5E6', icon: '#3F6B3A' }, helmet: { background: '#EAEDF3', icon: '#3B4558' },
  trolley: { background: '#F0E9FC', icon: '#5B3F8C' }, toy: { background: '#FDE8EC', icon: '#9A3550' },
  accessory: { background: '#F2EAFB', icon: '#5B3F8C' }, neutral: { background: '#FFF8E4', icon: '#68707C' },
};

/**
 * Badge colours for the statuses the service returns (NEW, CONTACTED,
 * FOLLOW_UP, CLOSED, CANCELLED). Anything else gets the neutral fallback.
 */
export const statusColors = {
  NEW: { background: '#FFF1C7', text: '#7A5A00' },
  CONTACTED: { background: '#E3F0FC', text: '#1F5F99' },
  FOLLOW_UP: { background: '#EEE8F8', text: '#5B3F8C' },
  PAYMENT_PENDING: { background: '#FFE9D6', text: '#A04B00' },
  PAID: { background: '#DDF3EE', text: '#0F7560' },
  CLOSED: { background: '#E6F4EA', text: '#23864B' },
  CANCELLED: { background: '#FDECEA', text: '#B42318' },
};
const neutralStatus = { background: '#EEF0F3', text: '#4B5563' };
export const statusColorFor = (status: string) =>
  statusColors[status.trim().toUpperCase() as keyof typeof statusColors] || neutralStatus;

/** Statuses after which an enquiry no longer changes. */
export const FINAL_STATUSES = ['CLOSED', 'CANCELLED'];
export const isFinalStatus = (status?: string) => FINAL_STATUSES.includes(String(status || '').trim().toUpperCase());

<<<<<<< HEAD
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32 };
export const radii = { input: 14, chip: 14, card: 18, category: 18, hero: 22, button: 16, pill: 999 };
export const typography = {
  display: { fontSize: 24, lineHeight: 29, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 19, lineHeight: 25, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 14.5, lineHeight: 21 },
  caption: { fontSize: 12.5, lineHeight: 17 },
=======
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 24 };
export const radii = { input: 12, chip: 10, card: 14, category: 14, hero: 16, button: 26, pill: 999 };
export const typography = {
  display: { fontSize: 16, lineHeight: 29, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 17, lineHeight: 25, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 14, lineHeight: 21 },
  caption: { fontSize: 13, lineHeight: 17 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
};
export const elevation = {
  card: { shadowColor: lightPalette.ink, shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  footer: { shadowColor: lightPalette.ink, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: -3 }, elevation: 6 },
};
export const CARE = {
  accent: lightPalette.brand, accentSoft: lightPalette.cream, text: lightPalette.text, muted: lightPalette.muted,
  surface: lightPalette.canvas, surfaceSoft: lightPalette.surface, border: lightPalette.border,
  error: lightPalette.error, success: lightPalette.success,
  ink: lightPalette.ink, inactiveTab: lightPalette.inactiveTab, selectedBorder: lightPalette.selectedBorder,
  info: lightPalette.info, card: lightPalette.canvas, onInk: lightPalette.canvas,
};
// Additional semantic surfaces used by the current light illustrations and states.
export const visualColors = {
  c333333: '#333333',
  c333333AA: '#333333AA',
  c596C51: '#596C51',
  c5D4915: '#5D4915',
  c755A16: '#755A16',
  c766020: '#766020',
  c77652F: '#77652F',
  c7B5B12: '#7B5B12',
  c7B6A3C: '#7B6A3C',
  c8A6A1C: '#8A6A1C',
  c8D8981: '#8D8981',
  cAAA69C: '#AAA69C',
  cB9B5AA: '#B9B5AA',
  cD5D2C9: '#D5D2C9',
  cD8D4CA: '#D8D4CA',
  cE8D59D: '#E8D59D',
  cE8E6DF: '#E8E6DF',
  cF0D98F: '#F0D98F',
  cF1F0EC: '#F1F0EC',
  cF5F4F0: '#F5F4F0',
  cF8E8B9: '#F8E8B9',
<<<<<<< HEAD
  cFFCC43: '#FFCC43',
=======
  cFFCC43: bannerYellow.main,
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  cFFFFFF: '#FFFFFF',
};

export const footerContentPadding = (height: number) => Math.max(0, height) + spacing.lg;

const light = { CARE, visualColors, isDark: false };
const dark = {
  isDark: true,
  CARE: {
<<<<<<< HEAD
    ...CARE, surface: '#18181B', surfaceSoft: '#27272D', card: '#222227', text: '#FFFFFF',
    muted: '#B9B9C2', border: '#3A3A42', accentSoft: '#3A3020', inactiveTab: '#27272D',
    info: '#3A3020', error: '#FFADA6', success: '#34D399', ink: '#FFCC29', onInk: '#111111',
  },
  visualColors: {
    ...visualColors, cFFFFFF: '#222227', c596C51: '#BDDBB5',
    c755A16: '#FFDA80', c766020: '#FFDA80', c77652F: '#FFDA80',
    c7B5B12: '#FFDA80', c7B6A3C: '#FFDA80', c8A6A1C: '#FFDA80',
=======
    ...CARE, surface: '#000000', surfaceSoft: '#1C1C20', card: '#151518', text: '#FFFFFF',
    muted: '#B9B9C2', border: '#3A3A42', accentSoft: '#3A3020', inactiveTab: '#27272D',
    info: '#3A3020', error: '#FFADA6', success: '#34D399', ink: bannerYellow.main, onInk: '#111111',
  },
  visualColors: {
    ...visualColors, cFFFFFF: '#222227', c596C51: '#BDDBB5',
    c755A16: bannerYellow.main, c766020: bannerYellow.main, c77652F: bannerYellow.main,
    c7B5B12: bannerYellow.main, c7B6A3C: bannerYellow.main, c8A6A1C: bannerYellow.main,
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    cF1F0EC: '#2E2E35', cF5F4F0: '#27272D', cE8E6DF: '#3A3A42',
  },
};

// Build both sheets once and follow the app's theme override on each render.
export function createCareStyles<T>(create: (palette: typeof light) => T) {
  const sheets = {
    light: { ...light, styles: create(light) },
    dark: { ...dark, styles: create(dark) },
  };
  return function useCareStyles() {
<<<<<<< HEAD
    return useServicesTheme().isDark ? sheets.dark : sheets.light;
=======
    return useAppTheme().isDark ? sheets.dark : sheets.light;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  };
}
