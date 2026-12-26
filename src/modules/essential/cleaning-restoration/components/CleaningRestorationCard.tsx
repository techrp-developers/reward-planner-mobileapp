import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', borderRadius: 14 },
  circle: { alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 7, fontSize: 13, lineHeight: 18, fontWeight: '600', textAlign: 'center' },
});
