import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import { useServicesTheme } from '../../utils/useServicesTheme';

export function useInsuranceFooter() {
  const tabs = useBottomTabsInset();
  const { bottom } = useSafeAreaInsets();
  const { colors } = useServicesTheme();

  // The floating tabs already include the device safe area.
  return {
    flexShrink: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Math.max(tabs, bottom) + 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  };
}
