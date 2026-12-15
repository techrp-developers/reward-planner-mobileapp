import { useMemo } from 'react';
import { useAppTheme } from '../../../theme/ThemeContext';

export interface WellnessPalette {
  isDark: boolean;
  bg: string;
  bgGradient: [string, string, string, string];
  bgGloss: [string, string, string];
  heroGloss: [string, string, string];
  heroGradient: [string, string, string];
  heroTitleColor: string;
  calendarBorder: string;
  surface: string;
  surfaceElevated: string;
  cardBorder: string;
  cardBorderStrong: string;
  verifiedDot: string;
  sectionBand: string;
  sectionBandBorder: string;
  sectionDivider: string;
  sectionTagBg: string;
  sectionTagText: string;
  topicIconBg: string;
  calmOrbGlow: string;
  calmOrbRingBg: string;
  calmOrbRingBorder: string;
  calmOrbCore: string;
  calmOrbIcon: string;
  calmBarActive: string;
  calmBarDone: string;
  calmBarIdle: string;
  calmClockFace: string;
  calmClockOuterBorder: string;
  calmClockCardinalTick: string;
  calmClockMinorTick: string;
  calmClockWedgeActive: string;
  calmClockWedgeDone: string;
  calmClockWedgeAhead: string;
  calmClockHand: string;
  calmClockLabelActive: string;
  calmClockLabelIdle: string;
  border: string;
  borderStrong: string;
  divider: string;
  primary: string;
  primaryText: string;
  neutralControl: string;
  neutralControlText: string;
  heroBg: string;
  heroSubtle: string;
  heroEyebrow: string;
  accentPeach: string;
  accentPeachText: string;
  accentSand: string;
  accentSandText: string;
  mutedPill: string;
  mutedPillText: string;
  navyEmergency: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  tabBg: string;
  tabBorder: string;
  tabActive: string;
  tabInactive: string;
  successBg: string;
  successText: string;
  danger: string;
}

const LIGHT_PALETTE: WellnessPalette = {
  isDark: false,
  bg: '#FFFFFF',
  bgGradient: ['#FFFFFF', '#FFFFFF', '#E5EFE8', '#D2E3D7'],
  bgGloss: [
    'rgba(255, 255, 255, 0.96)',
    'rgba(255, 255, 255, 0.55)',
    'rgba(255, 255, 255, 0)',
  ],
  heroGloss: [
    'rgba(255, 255, 255, 0.36)',
    'rgba(255, 255, 255, 0.08)',
    'rgba(255, 255, 255, 0)',
  ],
  heroGradient: ['#A3BEAA', '#86A28D', '#66846F'],
  heroTitleColor: '#0A201A',
  calendarBorder: '#86A28D',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  cardBorder: '#E3ECE6',
  cardBorderStrong: '#C5D7CC',
  verifiedDot: '#16A34A',
  sectionBand: '#F3F7F4',
  sectionBandBorder: '#E1ECE4',
  sectionDivider: '#E4EDE7',
  sectionTagBg: '#E6F0EA',
  sectionTagText: '#1D4234',
  topicIconBg: '#EAF2ED',
  calmOrbGlow: 'rgba(134, 162, 141, 0.22)',
  calmOrbRingBg: '#F3F7F4',
  calmOrbRingBorder: '#86A28D',
  calmOrbCore: '#1F4337',
  calmOrbIcon: '#FFFFFF',
  calmBarActive: '#1F4337',
  calmBarDone: 'rgba(134, 162, 141, 0.55)',
  calmBarIdle: '#E4EDE7',
  calmClockFace: '#F8FAF9',
  calmClockOuterBorder: '#86A28D',
  calmClockCardinalTick: '#5F7B67',
  calmClockMinorTick: '#B8C8BE',
  calmClockWedgeActive: 'rgba(134, 162, 141, 0.28)',
  calmClockWedgeDone: 'rgba(134, 162, 141, 0.14)',
  calmClockWedgeAhead: 'rgba(134, 162, 141, 0.08)',
  calmClockHand: '#1F4337',
  calmClockLabelActive: '#112D23',
  calmClockLabelIdle: '#667A6E',
  border: '#E5E7EB',
  borderStrong: '#1F2937',
  divider: '#F1F5F9',
  primary: '#86A28D',
  primaryText: '#0A201A',
  neutralControl: '#1F2937',
  neutralControlText: '#FFFFFF',
  heroBg: '#86A28D',
  heroSubtle: '#17342C',
  heroEyebrow: '#112B24',
  accentPeach: '#FFFFFF',
  accentPeachText: '#111827',
  accentSand: '#FFFFFF',
  accentSandText: '#1F2937',
  mutedPill: '#F3F4F6',
  mutedPillText: '#4B5563',
  navyEmergency: '#1B3B6F',
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  tabBg: 'rgba(255, 255, 255, 0.96)',
  tabBorder: 'rgba(0, 0, 0, 0.10)',
  tabActive: '#000000',
  tabInactive: '#000000',
  successBg: '#F3F4F6',
  successText: '#111827',
  danger: '#B83A2D',
};

const DARK_PALETTE: WellnessPalette = {
  isDark: true,
  bg: '#0D1512',
  bgGradient: ['#0D1512', '#0D1512', '#192922', '#1E3129'],
  bgGloss: [
    'rgba(255, 255, 255, 0.08)',
    'rgba(255, 255, 255, 0.02)',
    'rgba(255, 255, 255, 0)',
  ],
  heroGloss: [
    'rgba(255, 255, 255, 0.20)',
    'rgba(255, 255, 255, 0.04)',
    'rgba(255, 255, 255, 0)',
  ],
  heroGradient: ['#9BB6A2', '#86A28D', '#64806B'],
  heroTitleColor: '#0A201A',
  calendarBorder: '#86A28D',
  surface: '#18181B',
  surfaceElevated: '#222226',
  cardBorder: '#323238',
  cardBorderStrong: '#43544B',
  verifiedDot: '#22C55E',
  sectionBand: '#131E19',
  sectionBandBorder: '#24362D',
  sectionDivider: '#23332B',
  sectionTagBg: '#1E332B',
  sectionTagText: '#A7D7BA',
  topicIconBg: '#1D2E26',
  calmOrbGlow: 'rgba(134, 162, 141, 0.20)',
  calmOrbRingBg: '#1E2C25',
  calmOrbRingBorder: '#86A28D',
  calmOrbCore: '#86A28D',
  calmOrbIcon: '#0A201A',
  calmBarActive: '#A7D7BA',
  calmBarDone: 'rgba(134, 162, 141, 0.55)',
  calmBarIdle: '#2A3530',
  calmClockFace: '#16201C',
  calmClockOuterBorder: '#86A28D',
  calmClockCardinalTick: '#A3BEAA',
  calmClockMinorTick: '#4B6254',
  calmClockWedgeActive: 'rgba(134, 162, 141, 0.30)',
  calmClockWedgeDone: 'rgba(134, 162, 141, 0.16)',
  calmClockWedgeAhead: 'rgba(134, 162, 141, 0.08)',
  calmClockHand: '#E6F2EB',
  calmClockLabelActive: '#F9FAFB',
  calmClockLabelIdle: '#94A89B',
  border: '#323238',
  borderStrong: '#E4E4E7',
  divider: '#27272A',
  primary: '#86A28D',
  primaryText: '#0A201A',
  neutralControl: '#F4F4F5',
  neutralControlText: '#111827',
  heroBg: '#86A28D',
  heroSubtle: '#122B24',
  heroEyebrow: '#0D241E',
  accentPeach: '#FFFFFF',
  accentPeachText: '#0A201A',
  accentSand: '#222226',
  accentSandText: '#E4E4E7',
  mutedPill: '#27272A',
  mutedPillText: '#D4D4D8',
  navyEmergency: '#224C8E',
  text: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textMuted: '#9CA3AF',
  tabBg: '#18181B',
  tabBorder: '#27272A',
  tabActive: '#F9FAFB',
  tabInactive: '#F9FAFB',
  successBg: '#27272A',
  successText: '#F9FAFB',
  danger: '#E87A6D',
};

export function useWellnessTheme(): WellnessPalette {
  const { isDark } = useAppTheme();
  return useMemo(() => (isDark ? DARK_PALETTE : LIGHT_PALETTE), [isDark]);
}
