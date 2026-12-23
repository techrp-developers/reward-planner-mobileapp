import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../../theme/ThemeContext';
import { fs, rs } from '../../../utils/responsive';

export interface FitnessMetricGridProps {
  steps: number;
  goalSteps: number;
  calories: number;
  goalCalories: number;
  activeMinutes: number;
  goalActiveMinutes: number;
  heartRate?: number | null;
  onStepsPress?: () => void;
  onCaloriesPress?: () => void;
  onActiveTimePress?: () => void;
  onHeartBeatPress?: () => void;
}

type CardConfig = {
  key: string;
  title: string;
  value: string;
  unitSuffix: string;
  icon: string;
  iconColor: string;
  backgroundColor: string;
  lightText?: boolean;
  onPress?: () => void;
};

function MetricCard({ item }: { item: CardConfig }) {
  const titleColor = item.lightText ? '#FFFFFF' : '#262626';
  const valueColor = item.lightText ? '#FFFFFF' : '#171717';
  const suffixColor = item.lightText ? '#FFFFFF' : '#404040';

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={item.onPress}
      disabled={!item.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}: ${item.value} ${item.unitSuffix}`}
      style={styles.cardTouch}
    >
      <View style={[styles.card, { backgroundColor: item.backgroundColor }]}>
        <View style={styles.topRow}>
          <Text style={[styles.cardTitle, { color: titleColor }]} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={styles.iconBadge}>
            <MaterialCommunityIcons
              name={item.icon}
              size={rs(18)}
              color={item.iconColor}
            />
          </View>
        </View>

        <View style={styles.valueRow}>
          <Text style={[styles.valueText, { color: valueColor }]} numberOfLines={1}>
            {item.value}
          </Text>
          <Text adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.unitText, { color: suffixColor }]} numberOfLines={1}>
            {item.unitSuffix}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function FitnessMetricGrid({
  steps,
  goalSteps,
  calories,
  goalCalories,
  activeMinutes,
  goalActiveMinutes,
  heartRate,
  onStepsPress,
  onCaloriesPress,
  onActiveTimePress,
  onHeartBeatPress,
}: FitnessMetricGridProps) {
  const { isDark } = useAppTheme();

  const cards: CardConfig[] = [
    {
      key: 'steps',
      title: 'Daily Steps',
      value: String(Math.max(0, Math.round(steps))),
      unitSuffix: `/${Math.max(1, Math.round(goalSteps))}`,
      icon: 'shoe-print',
      iconColor: '#16A34A',
      backgroundColor: isDark ? '#04783A' : '#8CEBBA',
      lightText: isDark,
      onPress: onStepsPress,
    },
    {
      key: 'calories',
      title: 'Calories',
      value: String(Math.max(0, Math.round(calories))),
      unitSuffix: `/${Math.max(1, Math.round(goalCalories))}kcal`,
      icon: 'fire',
      iconColor: '#EA580C',
      backgroundColor: '#FDC495',
      lightText: false,
      onPress: onCaloriesPress,
    },
    {
      key: 'activeTime',
      title: 'Active time',
      value: String(Math.max(0, Math.round(activeMinutes))),
      unitSuffix: `/${Math.max(1, Math.round(goalActiveMinutes))} min`,
      icon: 'clock-outline',
      iconColor: '#6D28D9',
      backgroundColor: '#E8C0FD',
      lightText: false,
      onPress: onActiveTimePress,
    },
    {
      key: 'heartBeat',
      title: 'Heart beat',
      value: heartRate !== null && heartRate !== undefined && Number.isFinite(heartRate)
        ? String(Math.round(heartRate))
        : '--',
      unitSuffix: ' BPM',
      icon: 'heart-pulse',
      iconColor: '#6D28D9',
      backgroundColor: '#7652D6',
      lightText: true,
      onPress: onHeartBeatPress,
    },
  ];

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <MetricCard item={cards[0]} />
        <MetricCard item={cards[1]} />
      </View>
      <View style={styles.row}>
        <MetricCard item={cards[2]} />
        <MetricCard item={cards[3]} />
      </View>
    </View>
  );
}

export default React.memo(FitnessMetricGrid);

const styles = StyleSheet.create({
  grid: {
    paddingHorizontal: rs(16),
    gap: rs(12),
  },
  row: {
    flexDirection: 'row',
    gap: rs(12),
  },
  cardTouch: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    borderRadius: rs(16),
    paddingHorizontal: rs(14),
    paddingVertical: rs(13),
    minHeight: rs(98),
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  cardTitle: {
    flex: 1,
    fontSize: fs(13),
    fontWeight: '600',
  },
  iconBadge: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: rs(12),
    gap: rs(3),
  },
  valueText: {
    fontSize: fs(17),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  unitText: {
    fontSize: fs(13),
    fontWeight: '500',
    flexShrink: 1,
  },
});
