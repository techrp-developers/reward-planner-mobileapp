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
        background: isDark ? '#000000' : '#F7F7FC',
        surface: isDark ? '#17161F' : '#FFFFFF',
        surfaceAlt: isDark ? '#211F2D' : '#F6F5FC',
        elevated: isDark ? '#211F2D' : '#FFFFFF',
        text: isDark ? '#FFFFFF' : '#111318',
        textStrong: isDark ? '#FFFFFF' : '#101828',
        muted: isDark ? '#B2BAC7' : '#586373',
        subtle: isDark ? '#9BA6B7' : '#657184',
        border: palette.border,
        borderSoft: isDark ? '#302D41' : '#E9E7F2',
        divider: isDark ? '#39354B' : '#E3E0EE',
        iconBg: palette.iconBackground,
        skeleton: isDark ? '#2C293C' : '#E5E7EB',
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
        card: isDark ? ['#211F2D', '#17161F'] : ['#FFFFFF', '#F4F3FB'],
      },
    }),
    [button, category, isDark, palette, theme],
  );
};
