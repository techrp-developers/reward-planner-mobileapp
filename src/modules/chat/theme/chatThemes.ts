import { darkChat } from './useChatColors';
import type { ChatThemeKey } from '../types';

export type ChatThemePreset = {
  key: ChatThemeKey;
  name: string;
  accent: string;
  darkAccent?: string;
  lightBackground: string;
  darkBackground: string;
  lightOtherBubble: string;
  darkOtherBubble: string;
};

export const CHAT_THEMES: ChatThemePreset[] = [
  // Classic: the light version mirrors dark mode (white canvas, grey incoming, black outgoing).
  { key: 'default', name: 'Classic', accent: '#111111', lightBackground: '#FFFFFF', darkBackground: darkChat.background, darkAccent: darkChat.primary, lightOtherBubble: '#F3F4F6', darkOtherBubble: '#222222' },
  { key: 'violet', name: 'Violet', accent: '#7C3AED', lightBackground: '#F5F3FF', darkBackground: '#17102A', lightOtherBubble: '#EDE9FE', darkOtherBubble: '#312E81' },
  { key: 'ocean', name: 'Ocean', accent: '#0284C7', lightBackground: '#EFF6FF', darkBackground: '#071A2B', lightOtherBubble: '#DBEAFE', darkOtherBubble: '#0C4A6E' },
  { key: 'forest', name: 'Forest', accent: '#059669', lightBackground: '#F0FDF4', darkBackground: '#071C12', lightOtherBubble: '#DCFCE7', darkOtherBubble: '#14532D' },
  { key: 'sunset', name: 'Sunset', accent: '#EA580C', lightBackground: '#FFF7ED', darkBackground: '#25140A', lightOtherBubble: '#FFEDD5', darkOtherBubble: '#7C2D12' },
];

export function getChatTheme(key?: string | null) {
  return CHAT_THEMES.find(theme => theme.key === key) || CHAT_THEMES[0];
}
