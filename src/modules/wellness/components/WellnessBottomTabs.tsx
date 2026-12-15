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
import Svg, { Path } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import HomeIcon from '../../../assets/menu/Home.svg';
import { useWellnessTheme } from '../constants/wellnessTheme';
import type { WellnessTabKey } from '../navigation/types';

const RewardIcon = require('../../../assets/menu/logo.png');

const FLOATING_BOTTOM_GAP = 10;
const FLOATING_BAR_HEIGHT = 64;
const CENTER_BUTTON_SIZE = 58;
export const WELLNESS_TAB_BAR_HEIGHT =
  FLOATING_BAR_HEIGHT + FLOATING_BOTTOM_GAP + 24;

const TAB_BLACK = '#000000';
const CENTER_THEME = {
  background: '#1F2937',
  border: '#E5E7EB',
  shadow: '#111827',
};

const ACTIVE_ICON_SCALE = 1.16;
const ICON_SPRING_CONFIG = { useNativeDriver: true, tension: 220, friction: 5 };
const HIT_SLOP = { top: 10, bottom: 10, left: 6, right: 6 } as const;

function ExploreTabIcon({
  width,
  height,
  color = TAB_BLACK,
}: {
  width: number;
  height: number;
  color?: string;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 22 22" fill="none">
      <Path
        d="M11 0C4.93459 0 0 4.93459 0 11C0 17.0654 4.93451 22 10.9999 22C17.0653 22 21.9999 17.0654 21.9999 11C22 4.93459 17.0654 0 11 0ZM11 20.7566C5.62019 20.7566 1.24339 16.3799 1.24339 11C1.24339 5.62019 5.62019 1.24339 11 1.24339C16.3798 1.24339 20.7566 5.62019 20.7566 11C20.7566 16.3799 16.3798 20.7566 11 20.7566Z"
        fill={color}
      />
      <Path
        d="M15.3923 5.90723C15.2909 5.90723 15.1876 5.92778 15.0854 5.96824L9.03479 8.36325C8.74682 8.47723 8.47684 8.74729 8.36286 9.03517L5.96785 15.0857C5.8697 15.3338 5.8915 15.5911 6.02761 15.7914C6.1561 15.9804 6.37286 16.0933 6.60745 16.0933C6.70891 16.0933 6.81219 16.0728 6.9144 16.0323L12.9643 13.6375C13.2524 13.5239 13.5228 13.2537 13.6369 12.9654L16.0319 6.91478C16.1301 6.66669 16.1083 6.40947 15.9721 6.20912C15.8437 6.02004 15.6269 5.90723 15.3923 5.90723ZM12.4906 12.4832C12.4883 12.4857 12.4855 12.4885 12.483 12.4908L7.56112 14.4391L9.50926 9.51753C9.51175 9.51487 9.51449 9.51214 9.51714 9.50965L14.4388 7.56151L12.4906 12.4832Z"
        fill={color}
      />
    </Svg>
  );
}

interface WellnessBottomTabsProps {
  activeTab: WellnessTabKey;
  onSelectTab: (tab: WellnessTabKey) => void;
  onCenterPress?: () => void;
}

type TabConfig = {
  key: WellnessTabKey;
  label: string;
  SvgIcon?: React.ComponentType<{
    width: number;
    height: number;
    color?: string;
  }>;
  vectorIcon?: string;
};

const LEFT_TABS: TabConfig[] = [
  { key: 'Home', label: 'Home', SvgIcon: HomeIcon },
  { key: 'Explore', label: 'Explore', SvgIcon: ExploreTabIcon },
];

const RIGHT_TABS: TabConfig[] = [
  { key: 'Sessions', label: 'Sessions', vectorIcon: 'calendar-check-outline' },
  { key: 'Help', label: 'Help', vectorIcon: 'lifebuoy' },
];

const WellnessTabItem = React.memo(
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
    const dotStyle = active
      ? { backgroundColor: activeIconColor }
      : styles.activeDotHidden;

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={tab.label}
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
        <View style={[styles.activeDot, dotStyle]} />
      </TouchableOpacity>
    );
  },
);

WellnessTabItem.displayName = 'WellnessTabItem';

export function WellnessBottomTabs({
  activeTab,
  onSelectTab,
  onCenterPress,
}: WellnessBottomTabsProps) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const bottomInset = Math.max(insets.bottom, 0);

  const activeIconColor = w.isDark ? w.tabActive : TAB_BLACK;
  const activeLabelColor = w.tabActive;
  const inactiveColor = w.tabInactive;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { height: WELLNESS_TAB_BAR_HEIGHT + bottomInset },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            height: FLOATING_BAR_HEIGHT,
            bottom: bottomInset + FLOATING_BOTTOM_GAP,
            backgroundColor: w.tabBg,
            borderColor: w.tabBorder,
          },
        ]}
      >
        <View style={styles.sideGroup}>
          {LEFT_TABS.map(tab => (
            <WellnessTabItem
              key={tab.key}
              tab={tab}
              active={activeTab === tab.key}
              onPress={() => onSelectTab(tab.key)}
              activeIconColor={activeIconColor}
              activeLabelColor={activeLabelColor}
              inactiveColor={inactiveColor}
            />
          ))}
        </View>

        <View style={styles.centerSpacer} />

        <View style={styles.sideGroup}>
          {RIGHT_TABS.map(tab => (
            <WellnessTabItem
              key={tab.key}
              tab={tab}
              active={activeTab === tab.key}
              onPress={() => onSelectTab(tab.key)}
              activeIconColor={activeIconColor}
              activeLabelColor={activeLabelColor}
              inactiveColor={inactiveColor}
            />
          ))}
        </View>
      </View>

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
    backgroundColor: 'transparent',
  },
  bar: {
    position: 'absolute',
    left: 22,
    right: 22,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderRadius: 32,
    borderWidth: 1,
    elevation: 14,
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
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
    fontWeight: '600',
  },
  labelActive: {
    fontWeight: '700',
  },
  activeDot: {
    marginTop: 2.5,
    width: 18,
    height: 3,
    borderRadius: 2,
  },
  activeDotHidden: {
    backgroundColor: 'transparent',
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
    opacity: 0.2,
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
