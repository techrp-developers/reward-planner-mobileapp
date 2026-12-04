import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { fs, rs } from '../../../../utils/responsive';

const COLLECTIONS = [
  { title: 'Men', caption: 'Everyday classics', icon: 'tshirt-crew-outline', color: '#315C80', background: '#EAF2F8', darkBackground: '#203243', darkColor: '#A8D0F0' },
  { title: 'Women', caption: 'Your style, your way', icon: 'hanger', color: '#974A68', background: '#FAEDF2', darkBackground: '#402A35', darkColor: '#F0B2CA' },
  { title: 'Kids', caption: 'Little adventures', icon: 'teddy-bear', color: '#896322', background: '#FBF3DF', darkBackground: '#3D3423', darkColor: '#EBD093' },
] as const;

export default function ShopByStyle() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { theme, isDark } = useAppTheme();
  const openCollection = (collection: typeof COLLECTIONS[number]) => {
    navigation.navigate('Department', {
      section: collection.title.toLowerCase() as 'men' | 'women' | 'kids',
      title: collection.title,
    });
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: theme.text }]}>Shop by style</Text>
      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Find something for everyone</Text>
      <View style={styles.row}>
        {COLLECTIONS.map(collection => {
          const color = isDark ? collection.darkColor : collection.color;
          return (
            <TouchableOpacity
              key={collection.title}
              accessibilityRole="button"
              accessibilityLabel={`Shop ${collection.title}`}
              activeOpacity={0.75}
              onPress={() => openCollection(collection)}
              style={[styles.card, { backgroundColor: isDark ? collection.darkBackground : collection.background }]}
            >
              <View style={styles.artwork}>
                <View style={[styles.circle, { backgroundColor: color }]} />
                <MaterialCommunityIcons name={collection.icon} size={rs(40)} color={color} />
              </View>
              <Text style={[styles.title, { color: theme.text }]}>{collection.title}</Text>
              <Text style={[styles.caption, { color: theme.secondaryText }]}>{collection.caption}</Text>
              <View style={styles.action}>
                <Text style={[styles.actionText, { color }]}>Explore</Text>
                <MaterialCommunityIcons name="arrow-right" size={rs(14)} color={color} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: rs(16), paddingTop: rs(6), paddingBottom: rs(22) },
  heading: { fontSize: fs(16.5), fontWeight: '700' },
  subtitle: { fontSize: fs(12), marginTop: rs(4), marginBottom: rs(14) },
  row: { flexDirection: 'row', gap: rs(10), alignItems: 'stretch' },
  card: { flex: 1, minWidth: 0, borderRadius: rs(18), paddingHorizontal: rs(8), paddingVertical: rs(14), alignItems: 'center' },
  artwork: { height: rs(68), width: '100%', alignItems: 'center', justifyContent: 'center', marginBottom: rs(8) },
  circle: { position: 'absolute', width: rs(62), height: rs(62), borderRadius: rs(31), opacity: 0.09 },
  title: { fontSize: fs(15), fontWeight: '700', textAlign: 'center' },
  caption: { fontSize: fs(10), lineHeight: fs(14), textAlign: 'center', marginTop: rs(5), flexGrow: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: rs(4), marginTop: rs(14) },
  actionText: { fontSize: fs(11), fontWeight: '600' },
});
