import { useAppTheme } from '../../../theme/ThemeContext';

const light = {
  background: '#F5F5F5', card: '#FFFFFF', text: '#222222',
  secondaryText: '#606060', border: '#E5E5E5', muted: '#F4F4F4',
};
const dark = {
  background: '#101010', card: '#202020', text: '#FFFFFF',
  secondaryText: '#C0C0C0', border: '#343434', muted: '#303030',
};

export function useOrderDetailColors() {
  return useAppTheme().isDark ? dark : light;
}
