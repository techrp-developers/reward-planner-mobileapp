import { daylight, steel } from "../../../utils/useStepTheme";
import { Platform, type ViewStyle } from 'react-native';

// Single visual system for every step-tracker onboarding screen (Android + iOS),
// in light and dark variants with identical keys.
export const OB_LIGHT = {
  bg: '#FFFFFF',
  bgAlt: '#F8F9FF',
  text: '#10152D',
  muted: '#646B80',
  subtle: '#9AA1B2',
  border: '#ECEEF5',
  track: '#E3E6EF',
  selected: daylight.blue,
  selectedBg: daylight.tint,
  lavender: daylight.tint,
  lavenderText: daylight.blue,
  glow: 'rgba(128,82,255,0.07)',
  glowBlue: 'rgba(66,107,255,0.06)',
  gradient: daylight.action,
  success: '#22B25F',
  successBg: '#E8F8EE',
  coin: '#F2A516',
  coinBg: '#FFF6E2',
  warning: '#9A5B00',
  warningBg: '#FFF6E5',
  error: '#C9303F',
  errorBg: '#FFF0F1',
  card: '#FFFFFF',
  white: '#FFFFFF',
};

export type ObPalette = typeof OB_LIGHT;

export const OB_DARK: ObPalette = {
  bg: steel.bg,
  bgAlt: steel.panel,
  text: steel.ink,
  muted: steel.muted,
  subtle: steel.muted,
  border: 'rgba(159,202,235,0.14)',
  track: steel.raised,
  selected: steel.blue,
  selectedBg: 'rgba(159,202,235,0.16)',
  lavender: 'rgba(159,202,235,0.14)',
  lavenderText: steel.silver,
  glow: 'rgba(159,202,235,0.12)',
  glowBlue: 'rgba(159,202,235,0.10)',
  gradient: ['#497698', '#28465F'],
  success: '#34D399',
  successBg: 'rgba(34,178,95,0.16)',
  coin: '#FFC24D',
  coinBg: 'rgba(242,165,22,0.16)',
  warning: '#FFC24D',
  warningBg: 'rgba(159,202,235,0.14)',
  error: '#FF6B76',
  errorBg: 'rgba(201,48,63,0.18)',
  card: steel.panel,
  white: '#FFFFFF',
};

export const OB_LAYOUT = {
  padding: 24,
  buttonHeight: 56,
  buttonRadius: 18,
  cardRadius: 22,
} as const;

export const softShadow = (elevation = 3, opacity = 0.08): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#2B2F6B',
      shadowOpacity: opacity,
      shadowRadius: elevation * 4,
      shadowOffset: { width: 0, height: elevation * 1.5 },
    },
    default: { elevation },
  }) as ViewStyle;
