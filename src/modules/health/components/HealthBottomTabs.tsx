import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import HomeIcon from '../../../assets/menu/Home.svg';
import ProfileIcon from '../../../assets/menu/profile.svg';
import { useAppTheme } from '../../../theme/ThemeContext';

const RewardIcon = require('../../../assets/menu/logo.png');

const FLOATING_BOTTOM_GAP = 10;
const FLOATING_BAR_HEIGHT = 64;
const CENTER_BUTTON_SIZE = 58;
export const HEALTH_TAB_BAR_HEIGHT =
  FLOATING_BAR_HEIGHT + FLOATING_BOTTOM_GAP + 24;

// Match Services mode theme from src/bottombar/BottomTabs.tsx
const INACTIVE_COLOR = '#9CA3AF';
const SERVICES_ACTIVE_ICON = '#2563EB';
const SERVICES_ACTIVE_LABEL = '#06111F';
const CENTER_THEME = {
  background: '#2563EB',
  border: '#DBEAFE',
  shadow: '#2563EB',
};

const ACTIVE_ICON_SCALE = 1.22;
const ICON_SPRING_CONFIG = { useNativeDriver: true, tension: 220, friction: 5 };
const HIT_SLOP = { top: 10, bottom: 10, left: 6, right: 6 } as const;

export type HealthTabKey = 'Home' | 'Appointments' | 'Reports' | 'Profile';

type Props = {
  activeTabKey: HealthTabKey;
  onTabPress: (tab: HealthTabKey) => void;
  onCenterPress?: () => void;
};

type TabConfig = {
  key: HealthTabKey;
  label: string;
  SvgIcon?: React.ComponentType<{ width: number; height: number; color?: string }>;
  vectorIcon?: string;
};

const LEFT_TABS: TabConfig[] = [
  { key: 'Home', label: 'Home', SvgIcon: HomeIcon },
  {
    key: 'Appointments',
    label: 'Appointments',
    vectorIcon: 'calendar-check-outline',
  },
];

const RIGHT_TABS: TabConfig[] = [
  { key: 'Reports', label: 'Reports', vectorIcon: 'file-document-outline' },
  { key: 'Profile', label: 'Profile', SvgIcon: ProfileIcon },
];

const HealthTabItem = React.memo(
  ({
    tab,
    active,
    onPress,
    activeIconColor,
    activeLabelColor,
    inactiveColor,
  }: {
    tab: TabConfig;
    active: boolean;
    onPress: () => void;
    activeIconColor: string;
    activeLabelColor: string;
    inactiveColor: string;
  }) => {
    const iconColor = active ? activeIconColor : inactiveColor;
    const iconScale = useRef(
      new Animated.Value(active ? ACTIVE_ICON_SCALE : 1),
    ).current;

    useEffect(() => {
      Animated.spring(iconScale, {
        toValue: active ? ACTIVE_ICON_SCALE : 1,
        ...ICON_SPRING_CONFIG,
      }).start();
    }, [active, iconScale]);

    const SvgIcon = tab.SvgIcon;

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        style={styles.item}
        hitSlop={HIT_SLOP}
      >
        <View>
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>
            {SvgIcon ? (
              <SvgIcon width={24} height={24} color={iconColor} />
            ) : (
              <MaterialCommunityIcons
                name={tab.vectorIcon!}
                size={23}
                color={iconColor}
              />
            )}
          </Animated.View>
        </View>
        <Text
          style={[
            styles.label,
            { color: inactiveColor },
            active && styles.labelActive,
            active && { color: activeLabelColor },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
        >
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  },
);

HealthTabItem.displayName = 'HealthTabItem';

export default function HealthBottomTabs({
  activeTabKey,
  onTabPress,
  onCenterPress,
}: Props) {
  const insets = useSafeAreaInsets();
  const { isDark, theme } = useAppTheme();
  const bottomInset = Math.max(insets.bottom, 0);

  const inactiveColor = isDark ? theme.secondaryText : INACTIVE_COLOR;
  const barBackgroundColor = isDark ? theme.card : 'rgba(255,255,255,0.78)';
  const barBorderColor = isDark ? theme.border : 'rgba(17,24,39,0.08)';
  const activeLabelColor = isDark ? SERVICES_ACTIVE_ICON : SERVICES_ACTIVE_LABEL;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          height: HEALTH_TAB_BAR_HEIGHT + bottomInset,
          backgroundColor: 'transparent',
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            height: FLOATING_BAR_HEIGHT,
            bottom: bottomInset + FLOATING_BOTTOM_GAP,
            backgroundColor: barBackgroundColor,
            borderColor: barBorderColor,
            shadowColor: '#000000',
          },
        ]}
      >
        <View style={styles.sideGroup}>
          {LEFT_TABS.map(tab => (
            <HealthTabItem
              key={tab.key}
              tab={tab}
              active={activeTabKey === tab.key}
              onPress={() => onTabPress(tab.key)}
              activeIconColor={SERVICES_ACTIVE_ICON}
              activeLabelColor={activeLabelColor}
              inactiveColor={inactiveColor}
            />
          ))}
        </View>

        <View style={styles.centerSpacer} />

        <View style={styles.sideGroup}>
          {RIGHT_TABS.map(tab => (
            <HealthTabItem
              key={tab.key}
              tab={tab}
              active={activeTabKey === tab.key}
              onPress={() => onTabPress(tab.key)}
              activeIconColor={SERVICES_ACTIVE_ICON}
              activeLabelColor={activeLabelColor}
              inactiveColor={inactiveColor}
            />
          ))}
        </View>
      </View>

      {/* Floating Center Button centered directly inside wrap */}
      <TouchableOpacity
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel="Dashboard"
        onPress={onCenterPress}
        style={styles.fabWrap}
        hitSlop={HIT_SLOP}
      >
        <View
          style={[
            styles.centerGlow,
            {
              backgroundColor: CENTER_THEME.background,
              shadowColor: CENTER_THEME.shadow,
            },
          ]}
        />
        <View
          style={[
            styles.centerDiamondButton,
            {
              backgroundColor: CENTER_THEME.background,
              borderColor: CENTER_THEME.border,
              shadowColor: CENTER_THEME.shadow,
            },
          ]}
        >
          <View style={styles.centerLogoPlate}>
            <Image
              source={RewardIcon}
              style={styles.centerLogo}
              resizeMode="contain"
            />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  bar: {
    position: 'absolute',
    left: 24,
    right: 24,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderRadius: 32,
    borderWidth: 1,
    elevation: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
  },
  sideGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: 56,
  },
  label: {
    marginTop: 3,
    fontSize: 10.5,
    color: INACTIVE_COLOR,
    fontWeight: '600',
  },
  labelActive: {
    fontWeight: '700',
  },
  centerSpacer: {
    width: 66,
  },
  fabWrap: {
    position: 'absolute',
    top: 1,
    width: CENTER_BUTTON_SIZE + 8,
    height: CENTER_BUTTON_SIZE + 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: 'transparent',
    zIndex: 20,
    elevation: 20,
  },
  centerGlow: {
    position: 'absolute',
    width: CENTER_BUTTON_SIZE + 10,
    height: CENTER_BUTTON_SIZE + 10,
    borderRadius: (CENTER_BUTTON_SIZE + 10) / 2,
    opacity: 0.18,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 8,
  },
  centerDiamondButton: {
    width: CENTER_BUTTON_SIZE,
    height: CENTER_BUTTON_SIZE,
    borderRadius: CENTER_BUTTON_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 15,
    elevation: 16,
  },
  centerLogoPlate: {
    width: CENTER_BUTTON_SIZE - 12,
    height: CENTER_BUTTON_SIZE - 12,
    borderRadius: (CENTER_BUTTON_SIZE - 12) / 2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.84)',
    overflow: 'hidden',
  },
  centerLogo: {
    width: CENTER_BUTTON_SIZE - 22,
    height: CENTER_BUTTON_SIZE - 22,
  },
});
