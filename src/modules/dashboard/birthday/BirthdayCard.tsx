import React, { memo } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { fs, rs } from '../../../utils/responsive';
import type { BirthdayEmployee } from './types';

const AVATAR_SIZE = rs(60);

export type WishStatus = 'idle' | 'sending' | 'sent';

export type Palette = {
  surface: string;
  border: string;
  text: string;
  muted: string;
  chip: string;
  avatarBg: string;
  button: string;
  buttonText: string;
};

export const paletteFor = (isDark: boolean): Palette => (isDark
  ? { surface: '#151517', border: '#2A2A2E', text: '#FFFFFF', muted: '#A1A1AA', chip: '#262629', avatarBg: '#2A2A2E', button: '#FFFFFF', buttonText: '#000000' }
  : { surface: '#FFFFFF', border: '#ECECEF', text: '#111111', muted: '#6B7280', chip: '#F3F4F6', avatarBg: '#111111', button: '#111111', buttonText: '#FFFFFF' });

const Avatar = memo(({ name, photo, p }: { name: string; photo?: string | null; p: Palette }) => {
  const initials = name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
  return (
    <View style={[styles.avatar, { backgroundColor: p.avatarBg, borderColor: p.border }]}>
      {photo ? (
        <Image source={{ uri: photo }} style={styles.avatarImage} resizeMode="cover" />
      ) : (
        <Text style={[styles.initials, { color: p.avatarBg === '#111111' ? '#FFFFFF' : p.text }]}>{initials}</Text>
      )}
    </View>
  );
});

const WishButton = memo(({ status, onPress, p }: { status: WishStatus; onPress: () => void; p: Palette }) => {
  const sent = status === 'sent';
  const sending = status === 'sending';
  return (
    <Pressable
      onPress={onPress}
      disabled={sent || sending}
      hitSlop={rs(8)}
      accessibilityRole="button"
      accessibilityLabel={sent ? 'Wishes sent' : 'Send birthday wishes'}
      accessibilityState={{ disabled: sent || sending, busy: sending }}
      style={({ pressed }) => [
        styles.wishButton,
        { backgroundColor: sent ? p.chip : p.button },
        pressed && styles.pressed,
      ]}
    >
      {sending ? (
        <ActivityIndicator size="small" color={p.buttonText} style={styles.spinner} />
      ) : (
        <MaterialCommunityIcons name={sent ? 'check' : 'gift-outline'} size={fs(14)} color={sent ? p.text : p.buttonText} />
      )}
      <Text style={[styles.wishText, { color: sent ? p.text : p.buttonText }]}>
        {sent ? 'Wished' : sending ? 'Sending…' : 'Send wishes'}
      </Text>
    </Pressable>
  );
});

const WishesReceivedChip = memo(({ count, onPress, p }: { count: number; onPress?: () => void; p: Palette }) => (
  <Pressable
    onPress={onPress}
    hitSlop={rs(8)}
    accessibilityRole="button"
    accessibilityLabel={`${count} birthday ${count === 1 ? 'wish' : 'wishes'} received, open chat`}
    style={({ pressed }) => [styles.wishButton, { backgroundColor: p.chip }, pressed && styles.pressed]}
  >
    <MaterialCommunityIcons name="gift-outline" size={fs(14)} color={p.text} />
    <Text style={[styles.wishText, { color: p.text }]}>{count} {count === 1 ? 'wish' : 'wishes'}</Text>
  </Pressable>
));

const BirthdayCard = memo(({
  employee,
  isDark,
  wishStatus = 'idle',
  onSendWish,
  wishesReceived = 0,
  onOpenChat,
}: {
  employee: BirthdayEmployee;
  isDark: boolean;
  wishStatus?: WishStatus;
  onSendWish?: (employee: BirthdayEmployee) => void;
  wishesReceived?: number;
  onOpenChat?: () => void;
}) => {
  const { width } = useWindowDimensions();
  const cardWidth = width - rs(32); // matches dashboard horizontal padding
  const p = paletteFor(isDark);
  const message = employee.message ?? 'Wishing you a year filled with success and happiness.';

  return (
    <View style={[styles.card, { width: cardWidth, backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.topRow}>
        <View style={[styles.tag, { backgroundColor: p.chip }]}>
          <MaterialCommunityIcons name="cake-variant-outline" size={fs(13)} color={p.text} />
          <Text style={[styles.tagText, { color: p.text }]}>
            {employee.isSelf ? 'Happy birthday to you' : 'Birthday today'}
          </Text>
        </View>
        {!employee.isSelf && onSendWish ? <WishButton status={wishStatus} onPress={() => onSendWish(employee)} p={p} /> : null}
        {employee.isSelf && wishesReceived > 0 ? <WishesReceivedChip count={wishesReceived} onPress={onOpenChat} p={p} /> : null}
      </View>

      <View style={styles.body}>
        <Avatar name={employee.name} photo={employee.photo} p={p} />
        <View style={styles.info}>
          <Text style={[styles.name, { color: p.text }]} numberOfLines={1}>{employee.name}</Text>
          <Text style={[styles.role, { color: p.muted }]} numberOfLines={1}>
            {[employee.designation, employee.department].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>

      <Text style={[styles.message, { color: p.muted, borderLeftColor: p.border }]} numberOfLines={2}>
        {message}
      </Text>
    </View>
  );
});

export default BirthdayCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(22),
    borderWidth: 1,
    padding: rs(16),
    ...Platform.select({
      ios: { shadowColor: '#000000', shadowOffset: { width: 0, height: rs(4) }, shadowOpacity: 0.07, shadowRadius: rs(10) },
      android: { elevation: 2 },
    }),
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rs(14) },
  tag: { flexDirection: 'row', alignItems: 'center', gap: rs(6), borderRadius: rs(20), paddingHorizontal: rs(11), paddingVertical: rs(6) },
  tagText: { fontSize: fs(11.5), fontWeight: '700', letterSpacing: 0.1 },
  wishButton: { flexDirection: 'row', alignItems: 'center', gap: rs(6), borderRadius: rs(20), paddingHorizontal: rs(14), paddingVertical: rs(8) },
  wishText: { fontSize: fs(12), fontWeight: '700' },
  spinner: { transform: [{ scale: 0.7 }], width: fs(14), height: fs(14) },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  body: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  initials: { fontSize: fs(19), fontWeight: '800', letterSpacing: 0.5 },
  info: { flex: 1 },
  name: { fontSize: fs(18), fontFamily: 'Manrope', fontWeight: '800', letterSpacing: -0.3 },
  role: { fontSize: fs(12.5), marginTop: rs(3) },
  message: { fontSize: fs(12.5), lineHeight: fs(18), fontStyle: 'italic', marginTop: rs(14), paddingLeft: rs(10), borderLeftWidth: 2 },
});
