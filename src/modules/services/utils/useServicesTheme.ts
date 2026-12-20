import { useContext, useMemo } from 'react';
import { useAppTheme } from '../../../theme/ThemeContext';
import { ThemeDescriptorContext } from '../theme/categoryContext';
import { getServiceCategoryTheme, type CategoryDescriptor, type ServiceCategoryTheme } from '../theme/serviceTheme';

export const useServicesTheme = () => {
  const { isDark, theme } = useAppTheme();
  const descriptor = useContext(ThemeDescriptorContext) as CategoryDescriptor;
  const category: ServiceCategoryTheme | null = descriptor ? getServiceCategoryTheme(descriptor, isDark) : null;

  const palette = category ?? getServiceCategoryTheme(undefined, isDark);
  const button = palette.button;

  return useMemo(
    () => ({
      isDark,
      appTheme: theme,
      /** The active category's theme, or null outside a category journey. */
      category,
      colors: {
        background: isDark ? '#000000' : '#F5F6F8',
        surface: isDark ? '#15171B' : '#FFFFFF',
        surfaceAlt: isDark ? '#1D222A' : '#F6F8FB',
        elevated: isDark ? '#1D222A' : '#FFFFFF',
        text: isDark ? '#FFFFFF' : '#111318',
        textStrong: isDark ? '#FFFFFF' : '#101828',
        muted: isDark ? '#B2BAC7' : '#586373',
        subtle: isDark ? '#9BA6B7' : '#657184',
        border: palette.border,
        borderSoft: isDark ? '#282D35' : '#E9EDF2',
        divider: isDark ? '#303640' : '#E2E7ED',
        iconBg: palette.iconBackground,
        skeleton: isDark ? '#252B34' : '#E5E7EB',
        shadow: '#000000',
        primary: palette.primary,
        primaryDark: palette.accentText,
        button,
        primarySoft: palette.primarySoft,
        accent: palette.accentText,
        success: isDark ? '#6EE7B7' : '#14733E',
      },
      gradients: {
        primary: [button, button],
        brand: [button, button],
        card: isDark ? ['#1D222A', '#15171B'] : ['#FFFFFF', '#F3F6FA'],
      },
    }),
    [button, category, isDark, palette, theme],
  );
};
