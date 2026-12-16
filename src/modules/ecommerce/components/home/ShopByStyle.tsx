import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { fs, rs } from '../../../../utils/responsive';

const COLLECTIONS = [
  { title: 'Men', image: require('../../../../assets/shop-by-style/men.png') },
  { title: 'Women', image: require('../../../../assets/shop-by-style/women.png') },
  { title: 'Kids', image: require('../../../../assets/shop-by-style/kids.png') },
] as const;

export default function ShopByStyle() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { theme } = useAppTheme();
  const openCollection = (collection: typeof COLLECTIONS[number]) => {
    navigation.navigate('Department', {
      section: collection.title.toLowerCase() as 'men' | 'women' | 'kids',
      title: collection.title,
    });
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: theme.text }]}>Shop by style</Text>
      <View style={styles.row}>
        {COLLECTIONS.map(collection => (
          <TouchableOpacity
            key={collection.title}
            accessibilityRole="button"
            accessibilityLabel={`Shop ${collection.title}`}
            activeOpacity={0.85}
            onPress={() => openCollection(collection)}
            style={styles.card}
          >
            <Image source={collection.image} style={styles.photo} resizeMode="cover" />
            <View style={styles.tileHeading}>
              <Text style={styles.title}>{collection.title}</Text>
              <MaterialCommunityIcons name="chevron-right" size={16} color="#202020" />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: rs(16), paddingTop: rs(20), paddingBottom: rs(24) },
  heading: { fontSize: fs(17), fontWeight: '700', textAlign: 'center', marginBottom: rs(18) },
  row: { flexDirection: 'row', gap: rs(10), alignItems: 'stretch' },
  card: { flex: 1, minWidth: 0, aspectRatio: 2 / 3, overflow: 'hidden', borderRadius: rs(4), backgroundColor: '#ECECEC' },
  photo: { width: '100%', height: '100%' },
  tileHeading: { position: 'absolute', top: rs(10), left: rs(8), right: rs(6), flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: fs(12), fontWeight: '700', color: '#202020', textTransform: 'uppercase', flexShrink: 1 },
});
