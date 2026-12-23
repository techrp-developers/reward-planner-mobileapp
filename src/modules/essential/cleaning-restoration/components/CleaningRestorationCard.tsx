import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
<<<<<<< HEAD
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../../services/navigation/type';
import { useServicesTheme } from '../../../services/utils/useServicesTheme';

export default function CleaningRestorationCard({ width }: { width: number }) {
  const { colors, isDark } = useServicesTheme();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();

  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cleaning and Restoration" activeOpacity={0.85} onPress={() => navigation.navigate('CleaningRestorationCategories')} style={[styles.card, { width }, isDark && { borderColor: colors.border }]}>
      <LinearGradient colors={isDark ? [colors.surfaceAlt, colors.surface] : ['#FFF5D8', '#FFF9EA']} style={StyleSheet.absoluteFill} />
      <Text style={[styles.title, isDark && { color: colors.text }]}>Cleaning & Restoration</Text>
      <View style={styles.artwork}><MaterialCommunityIcons name="shimmer" size={40} color={isDark ? colors.text : '#7A5A00'} /></View>
=======
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AppStackParamList } from '../../../../navigation/RootNavigator';
import { useAppTheme } from '../../../../theme/ThemeContext';

/** Standalone entry tile; matches the circular category tiles around it. */
export default function CleaningRestorationCard({ width }: { width: number }) {
  const { theme: colors, isDark } = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const size = Math.min(width, 76);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Cleaning and Restoration"
      activeOpacity={0.85}
      onPress={() => navigation.navigate('CleaningRestorationStack')}
      style={[styles.wrap, { width }]}
    >
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: isDark ? colors.card : '#F3F4F6' }]}>
        <MaterialCommunityIcons name="shimmer" size={Math.round(size * 0.46)} color={isDark ? '#FFFFFF' : '#111111'} />
      </View>
      <Text style={[styles.label, { color: isDark ? colors.text : '#171923' }]} numberOfLines={2}>Cleaning &{'\n'}Restoration</Text>
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
<<<<<<< HEAD
  card: {
    borderRadius: 16,
    height: 120,
    marginBottom: 8,
    padding: 12,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(101, 73, 195, 0.18)',
  },

  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    lineHeight: 18,
  },

  artwork: { position: 'absolute', right: 1, bottom: 0 },
=======
  wrap: { alignItems: 'center', borderRadius: 14 },
  circle: { alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 7, fontSize: 13, lineHeight: 18, fontWeight: '600', textAlign: 'center' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
});
