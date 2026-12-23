import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../../theme/ThemeContext';

type Tab = 'home' | 'claims';

/** Bottom bar shared by the insurance screens: Dashboard (app home), Home (insurance) and Claims. */
export default function InsuranceTabBar({ active }: { active: Tab }) {
  const { t: translateUi } = useTranslation('common');
  const { isDark } = useAppTheme();
  const navigation = useNavigation<any>();

  const items: Array<{ key: 'dashboard' | Tab; label: string; icon: string; activeIcon: string; onPress: () => void }> = [
    { key: 'dashboard', label: translateUi('common:dashboard'), icon: 'view-dashboard-outline', activeIcon: 'view-dashboard', onPress: () => navigation.navigate('Dashboard') },
    { key: 'home', label: translateUi('common:home'), icon: 'home-outline', activeIcon: 'home', onPress: () => navigation.navigate('HealthDashboard') },
    { key: 'claims', label: translateUi('common:claims'), icon: 'file-document-outline', activeIcon: 'file-document', onPress: () => navigation.navigate('HealthClaimsScreen') },
  ];

  const strong = isDark ? '#FFFFFF' : '#111111';
  const muted = isDark ? '#A1A1AA' : '#6B7280';

  return (
    <View style={[styles.bar, { backgroundColor: isDark ? '#111113' : '#FFFFFF', borderTopColor: isDark ? '#27272A' : '#E4E4E7' }]}>
      {items.map(item => {
        const selected = item.key === active;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.item}
            activeOpacity={0.6}
            onPress={selected ? undefined : item.onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <MaterialCommunityIcons name={selected ? item.activeIcon : item.icon} size={24} color={selected ? strong : muted} />
            <Text style={[styles.label, { color: selected ? strong : muted, fontWeight: selected ? '700' : '600' }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, paddingBottom: 10 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 12, fontFamily: 'Manrope' },
});
