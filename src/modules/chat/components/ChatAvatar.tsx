import { useChatColors } from '../theme/useChatColors';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { chatImageUrl, initials } from '../utils';

export default function ChatAvatar({ name, uri, size = 52, online = false, fallbackColors }: { name?: string; uri?: string | null; size?: number; online?: boolean; fallbackColors?: { avatar: string; avatarText: string } }) {
  const colors = useChatColors();
  const fallback = fallbackColors ?? colors;
  const source = chatImageUrl(uri);
  return (
    <View style={{ width: size, height: size }}>
      {source ? (
        <Image source={{ uri: source }} style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} />
      ) : (
        <View style={[styles.fallback, { backgroundColor: fallback.avatar, width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.initials, { color: fallback.avatarText, fontSize: size * 0.34 }]}>{initials(name)}</Text>
        </View>
      )}
      {online ? <View style={[styles.online, { borderColor: colors.card }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: '#E5E7EB' },
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  initials: { fontWeight: '800' },
  online: { position: 'absolute', width: 13, height: 13, borderRadius: 7, right: 0, bottom: 1, backgroundColor: '#22C55E', borderWidth: 2, borderColor: '#FFFFFF' },
});
