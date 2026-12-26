import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AppStackParamList } from '../../../../navigation/RootNavigator';
import type { CleaningRestorationParamList } from '../navigation';
import { createCareStyles, lightPalette } from '../theme/cleaningRestorationTokens';

const tabs = [
  { label: 'Home', icon: 'home-outline', selectedIcon: 'home' },
  { label: 'My enquiries', icon: 'clipboard-text-outline', selectedIcon: 'clipboard-text' },
] as const;

export default function CleaningBottomBar({ active }: { active: 'Home' | 'My enquiries' }) {
  const navigation = useNavigation<NativeStackNavigationProp<CleaningRestorationParamList>>();
  const { bottom } = useSafeAreaInsets();
  const { styles, CARE } = useStyles();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, 8) }]}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Dashboard"
        style={styles.item}
        onPress={() => navigation.getParent<NativeStackNavigationProp<AppStackParamList>>()?.navigate('Dashboard')}
      >
        <View style={styles.dashboard}>
          <MaterialCommunityIcons name="view-dashboard-outline" size={23} color={CARE.surface} />
        </View>
        <Text style={[styles.label, styles.active]}>Dashboard</Text>
      </TouchableOpacity>
      <View style={styles.divider} />
      {tabs.map(tab => {
        const selected = tab.label === active;
        return (
          <TouchableOpacity
            key={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.label}
            style={styles.item}
            onPress={() => {
              if (selected) return;
              if (tab.label === 'Home') navigation.popToTop();
              else navigation.navigate('CleaningRestorationEnquiries');
            }}
          >
            <View style={[styles.icon, selected && styles.highlight]}>
              <MaterialCommunityIcons
                name={selected ? tab.selectedIcon : tab.icon}
                size={23}
                color={selected ? lightPalette.ink : CARE.muted}
              />
            </View>
            <Text style={[styles.label, selected && styles.active]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 4,
    backgroundColor: CARE.surface, borderTopWidth: 1, borderTopColor: CARE.border,
  },
  item: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  divider: { width: 1, height: 28, backgroundColor: CARE.border },
  dashboard: { width: 32, height: 32, borderRadius: 10, backgroundColor: CARE.text, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 46, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  highlight: { backgroundColor: CARE.accent },
  label: { fontSize: 11, fontWeight: '500', color: CARE.muted, marginTop: 2, textAlign: 'center' },
  active: { color: CARE.text, fontWeight: '700' },
}));
