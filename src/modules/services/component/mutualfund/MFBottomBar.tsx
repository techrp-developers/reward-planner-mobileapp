import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { useKeyboardVisibility } from '../../../../bottombar/hooks/useKeyboardVisibility';

const tabs = [
  { route: 'Home', label: 'Home', icon: 'home-outline' },
  { route: 'MutualFundCalculators', label: 'Planner', icon: 'calculator-variant-outline' },
  { route: 'MFInvestHome', label: 'Mutual Funds', icon: 'chart-pie' },
  { route: 'MFActivity', label: 'Activity', icon: 'history' },
] as const;
type Destination = (typeof tabs)[number]['route'];

export default function MFBottomBar({ active }: { active: Destination }) {
  const nav = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { isDark } = useServicesTheme();
  const { bottom } = useSafeAreaInsets();
  const { visible } = useKeyboardVisibility();
  if (visible) return null;
  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: bottom,
          backgroundColor: isDark ? '#17191A' : '#FFFFFF',
          borderColor: isDark ? '#2B2E30' : '#E1E4E8',
        },
      ]}
    >
      {tabs.map(tab => {
        const selected = tab.route === active;
        const color = selected ? (isDark ? '#6378FF' : '#4359E5') : isDark ? '#989DA1' : '#686F79';
        return (
          <TouchableOpacity
            key={tab.route}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.label}
            activeOpacity={0.7}
            onPress={() => nav.navigate(tab.route)}
            style={styles.item}
          >
            <Icon name={tab.icon} color={color} size={25} />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.label, { color, fontWeight: selected ? '700' : '500' }]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, flexShrink: 0 },
  item: {
    flex: 1,
    minHeight: 62,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 2,
  },
  label: { fontSize: 11, fontFamily: 'Manrope', textAlign: 'center' },
});
