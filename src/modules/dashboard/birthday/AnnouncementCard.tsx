import React, { memo } from 'react';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { fs, rs } from '../../../utils/responsive';
import { paletteFor } from './BirthdayCard';
import type { AnnouncementItem } from './types';

/** HR / company announcement slide. Same shell as the birthday card so the carousel feels uniform. */
const AnnouncementCard = memo(({ item, isDark }: { item: AnnouncementItem; isDark: boolean }) => {
  const { width } = useWindowDimensions();
  const cardWidth = width - rs(32);
  const p = paletteFor(isDark);

  return (
    <View style={[styles.card, { width: cardWidth, backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.topRow}>
        <View style={[styles.tag, { backgroundColor: p.chip }]}>
          <MaterialCommunityIcons name={item.icon ?? 'bullhorn-outline'} size={fs(13)} color={p.text} />
          <Text style={[styles.tagText, { color: p.text }]}>{item.tag}</Text>
        </View>
        {item.date ? <Text style={[styles.date, { color: p.muted }]}>{item.date}</Text> : null}
      </View>
      <Text style={[styles.title, { color: p.text }]} numberOfLines={2}>{item.title}</Text>
      <Text style={[styles.body, { color: p.muted }]} numberOfLines={3}>{item.body}</Text>
    </View>
  );
});

export default AnnouncementCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(22),
    borderWidth: 1,
    padding: rs(16),
    minHeight: rs(150),
    ...Platform.select({
      ios: { shadowColor: '#000000', shadowOffset: { width: 0, height: rs(4) }, shadowOpacity: 0.07, shadowRadius: rs(10) },
      android: { elevation: 2 },
    }),
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rs(14) },
  tag: { flexDirection: 'row', alignItems: 'center', gap: rs(6), borderRadius: rs(20), paddingHorizontal: rs(11), paddingVertical: rs(6) },
  tagText: { fontSize: fs(11.5), fontWeight: '700', letterSpacing: 0.1 },
  date: { fontSize: fs(11.5), fontWeight: '600' },
  title: { fontSize: fs(17), lineHeight: fs(23), fontFamily: 'Manrope', fontWeight: '800', letterSpacing: -0.2 },
  body: { fontSize: fs(13), lineHeight: fs(19), marginTop: rs(8) },
});
