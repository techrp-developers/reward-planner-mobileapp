import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ImageSourcePropType } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useServicesTheme } from '../../utils/useServicesTheme';

export interface CalculatorItem {
  id: string;
  title: string;
  subtitle: string;
  image: ImageSourcePropType;
  screen: string;
}

interface Props {
  item: CalculatorItem;
  onPress: () => void;
  last?: boolean;
}

/** Compact list row; rows are grouped inside one card by the parent. */
const CalculatorCard: React.FC<Props> = ({ item, onPress, last }) => {
  const t = useServicesTheme();
  const c = t.colors;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[styles.row, !last && { borderBottomColor: c.divider, borderBottomWidth: StyleSheet.hairlineWidth }]}
    >
      <View style={[styles.imageTile, { backgroundColor: t.isDark ? '#111831' : '#EEF1FF' }]}>
        <Image source={item.image} style={styles.image} resizeMode="contain" />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: c.textStrong }]} numberOfLines={1}>{item.title}</Text>
        <Text style={[styles.description, { color: c.muted }]} numberOfLines={2}>{item.subtitle}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={c.muted} />
    </TouchableOpacity>
  );
};

export default CalculatorCard;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  imageTile: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  image: { width: 30, height: 30 },
  copy: { flex: 1 },
  title: { fontSize: 15, lineHeight: 20, fontFamily: 'Manrope', fontWeight: '700' },
  description: { fontSize: 12.5, lineHeight: 17, fontFamily: 'Manrope', fontWeight: '500', marginTop: 1 },
});
