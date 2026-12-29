import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = {
  title: string;
  excerpt?: string | null;
  thumbnail?: string | null;
  tag?: string | null;
  onPress: () => void;
};

/** Article as a list row: square artwork on the left, copy on the right. */
const ArticleRow: React.FC<Props> = ({ title, excerpt, thumbnail, tag, onPress }) => {
  const t = useServicesTheme();
  const c = t.colors;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.row, { backgroundColor: c.surface, borderColor: c.borderSoft }]}
    >
      <View style={[styles.thumb, { backgroundColor: c.surfaceAlt }]}>
        {thumbnail ? <Image source={{ uri: thumbnail }} style={styles.image} resizeMode="contain" /> : null}
      </View>
      <View style={styles.copy}>
        {tag ? <Text style={[styles.tag, { color: t.isDark ? '#FFFFFF' : '#3545A3' }]} numberOfLines={1}>{tag}</Text> : null}
        <Text style={[styles.title, { color: c.textStrong }]} numberOfLines={2}>{title}</Text>
        {excerpt ? <Text style={[styles.excerpt, { color: c.muted }]} numberOfLines={2}>{excerpt}</Text> : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={c.muted} />
    </TouchableOpacity>
  );
};

export default ArticleRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    paddingRight: 8,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  thumb: { width: 88, height: 88, borderRadius: 14, padding: 6 },
  image: { width: '100%', height: '100%' },
  copy: { flex: 1 },
  tag: { fontSize: 11, fontFamily: 'Manrope', fontWeight: '800', color: '#3545A3', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  title: { fontSize: 15, lineHeight: 20, fontFamily: 'Manrope', fontWeight: '700' },
  excerpt: { fontSize: 12.5, lineHeight: 17, fontFamily: 'Manrope', fontWeight: '500', marginTop: 3 },
});
