import { useAppTheme } from '../../../theme/ThemeContext';

const light = {
  background: '#F4F6FA', card: '#FFFFFF', border: '#E1E6ED',
  text: '#18202C', secondaryText: '#586577', primary: '#344864',
  avatar: '#DDE6F2', avatarText: '#314664',
};
export const darkChat = {
  background: '#000000', card: '#141414', border: '#303030',
  text: '#FFFFFF', secondaryText: '#B5B5B5', primary: '#555555',
  avatar: '#303030', avatarText: '#F5F5F5',
};

export function useChatColors() {
  return useAppTheme().isDark ? darkChat : light;
}
