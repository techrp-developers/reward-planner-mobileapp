import { useMemo } from 'react';
import { DarkTheme, LightTheme } from '../../../../theme/colors';
import { useServicesTheme } from '../../utils/useServicesTheme';

export function useMFTheme() {
  const services = useServicesTheme();
  return useMemo(() => {
    const { isDark } = services;
    const theme = services.appTheme ?? (isDark ? DarkTheme : LightTheme);
    return {
      ...services,
      colors: {
        ...services.colors,
        background: theme.background,
        surface: isDark ? theme.card : '#FFFFFF',
        surfaceAlt: isDark ? '#303038' : '#F3F4F6',
        text: theme.text,
        textStrong: theme.text,
        muted: theme.secondaryText,
        subtle: theme.secondaryText,
        border: theme.border,
        borderSoft: theme.border,
        divider: theme.border,
      },
    };
  }, [services]);
}
