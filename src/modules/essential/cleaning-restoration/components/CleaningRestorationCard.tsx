import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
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
});
