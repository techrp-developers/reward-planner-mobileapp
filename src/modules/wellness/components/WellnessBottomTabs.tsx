import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../constants/wellnessTheme';
import type { WellnessTabKey } from '../navigation/types';

export const WELLNESS_TAB_BAR_HEIGHT = 60;

interface WellnessBottomTabsProps {
  activeTab: WellnessTabKey;
  onSelectTab: (tab: WellnessTabKey) => void;
  onDashboardPress: () => void;
}

const tabs = [
  { key: 'Home', icon: 'home-outline', active: 'home' },
  { key: 'Explore', icon: 'compass-outline', active: 'compass' },
  { key: 'Sessions', icon: 'calendar-check-outline', active: 'calendar-check' },
  { key: 'Help', icon: 'help-circle-outline', active: 'help-circle' },
] as const;

export function WellnessBottomTabs({ activeTab, onSelectTab, onDashboardPress }: WellnessBottomTabsProps) {
  const w = useWellnessTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, {
      paddingBottom: Math.max(8, bottom),
      backgroundColor: w.tabBg,
      borderTopColor: w.tabBorder,
    }]}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Dashboard" onPress={onDashboardPress} style={styles.item}>
        <View style={[styles.shortcut, { backgroundColor: w.tabActive }]}>
          <MaterialCommunityIcons name="view-dashboard-outline" size={23} color={w.tabBg} />
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.dashboard, { color: w.tabActive }]}>Dashboard</Text>
      </TouchableOpacity>
      <View style={[styles.divider, { backgroundColor: w.tabBorder }]} />
      {tabs.map(tab => {
        const selected = activeTab === tab.key;
        const color = selected ? w.tabActive : w.tabInactive;
        return (
          <TouchableOpacity
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.key}
            accessibilityState={{ selected }}
            onPress={() => onSelectTab(tab.key)}
            style={styles.item}
          >
            <MaterialCommunityIcons name={selected ? tab.active : tab.icon} size={selected ? 25 : 23} color={color} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color }, selected && styles.selected]}>
              {tab.key}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', borderTopWidth: 1,
    paddingHorizontal: 6, paddingTop: 3,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: WELLNESS_TAB_BAR_HEIGHT - 4 },
  shortcut: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  divider: { width: 1, height: 28, marginHorizontal: 3 },
  dashboard: { fontSize: 9, fontWeight: '600', marginTop: 2 },
  label: { fontSize: 10.5, fontWeight: '500', marginTop: 3 },
  selected: { fontWeight: '700' },
});
