import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

import ProfileIcon from "../assets/menu/profile.svg";
import HomeIcon from "../assets/menu/Home.svg";
import ExploreIcon from "../assets/menu/Explore.svg";
import HistoryIcon from "../assets/menu/History.svg";
import { useAppTheme } from "../theme/ThemeContext";
import RewardIcon from "../assets/menu/logo.png";
import type { resources } from '../i18n/resources';

const BagIcon = ({ width, color }: { width: number; height: number; color?: string }) => (
  <MaterialCommunityIcons name="shopping-outline" size={width + 2} color={color ?? "#000000"} />
);

const PersonIcon = ({ width, color }: { width: number; height: number; color?: string }) => (
  <MaterialCommunityIcons name="account-outline" size={width + 4} color={color ?? "#000000"} />
);

const HomeOutlineIcon = ({ width, color }: { width: number; height: number; color?: string }) => (
  <MaterialCommunityIcons name="home-outline" size={width + 4} color={color ?? "#000000"} />
);
const SearchOutlineIcon = ({ width, color }: { width: number; height: number; color?: string }) => (
  <MaterialCommunityIcons name="magnify" size={width + 4} color={color ?? "#000000"} />
);

const FLOATING_BOTTOM_GAP = 8;
const FLOATING_BAR_HEIGHT = 56;
const CENTER_BUTTON_SIZE = 50;
// Bar + gap + room for the centre button rising above the bar.
export const TAB_BAR_HEIGHT = FLOATING_BAR_HEIGHT + FLOATING_BOTTOM_GAP + 20;

const fitnessLabelRoom = (fontScale: number) => Math.ceil(24 * Math.max(0, fontScale - 1));
export const fitnessTabBarHeight = (fontScale: number) => TAB_BAR_HEIGHT + fitnessLabelRoom(fontScale);

type AppMode = "Product" | "Services" | "Payments" | "DineOut" | "Fitness";

export type TabKey = "Home" | "Notes" | "Cart" | "History" | "Profile" | "Search" | "Chat"
  | "RPMove" | "Achievements" | "CoinHistory" | "MyPlan";

type Props = {
  activeMode?: AppMode;
  onTabPress?: (tab: TabKey) => void;
  cartCount?: number;
  chatUnreadCount?: number;
  isDashboard?: boolean;
  activeTabKey?: TabKey;
  layoutMode?: "overlay" | "navigator";
  // Navigation for the center button is delegated to the parent so BottomTabs
  // works with the navigation scope of the parent that renders it.
  onCenterPress?: () => void;
};

type TabConfig = {
  key: TabKey;
  label: `common:${keyof (typeof resources)['en']['common']}` | `stepCounter:${string}`;
  Icon: React.ComponentType<{ width: number; height: number; color?: string }>;
};

type TabItemProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  Icon: React.ComponentType<{ width: number; height: number; color?: string }>;
  activeIconColor: string;
  activeLabelColor: string;
  inactiveColor: string;
  compactLabel?: boolean;
  badgeCount?: number;
  badgeBorderColor: string;
};

// Defined outside render — stable reference, no allocation per press.
const HIT_SLOP = { top: 10, bottom: 10, left: 6, right: 6 } as const;
const NOOP = () => {};

// Tab config is identical across modes — the parent's onTabPress handler
// (MainLayout / Dashbord) decides where each generic tab key actually
// navigates based on activeMode, so BottomTabs itself stays mode-agnostic.
const TABS: TabConfig[] = [
  { key: "Home", label: "common:home", Icon: HomeOutlineIcon },
  { key: "Search", label: "common:search", Icon: SearchOutlineIcon },
  { key: "Cart", label: "common:cart", Icon: BagIcon },
  { key: "Profile", label: "common:profile", Icon: PersonIcon },
];

const PAYMENT_TABS: TabConfig[] = [
  { key: "Home", label: "common:home", Icon: HomeOutlineIcon },
  { key: "Search", label: "common:search", Icon: SearchOutlineIcon },
  { key: "History", label: "common:history", Icon: HistoryIcon },
  { key: "Profile", label: "common:profile", Icon: PersonIcon },
];

const FITNESS_TABS: TabConfig[] = [
  { key: "RPMove", label: "stepCounter:tabs.rpMove", Icon: HomeIcon },
  { key: "Achievements", label: "stepCounter:tabs.achievements", Icon: ExploreIcon },
  { key: "CoinHistory", label: "stepCounter:tabs.coinHistory", Icon: HistoryIcon },
  { key: "MyPlan", label: "stepCounter:tabs.myPlan", Icon: ProfileIcon },
];

// On the Dashboard, the Cart slot is replaced with Explore — cart access
// already lives elsewhere on that screen, and Explore gives quick access
// to the to-do list from the bottom bar.
const DASHBOARD_TABS: TabConfig[] = [
  { key: "Home", label: "common:home", Icon: HomeOutlineIcon },
  { key: "Search", label: "common:search", Icon: SearchOutlineIcon },
  { key: "Notes", label: "common:notes", Icon: ExploreIcon },
  { key: "Profile", label: "common:profile", Icon: PersonIcon },
];

const INACTIVE_COLOR = "#9CA3AF";
const TAB_ICON_THEME: Record<AppMode, { activeIcon: string; activeLabel: string }> = {
  Product: {
    activeIcon: "#C58A16",
    activeLabel: "#111827",
  },
  Services: {
    activeIcon: "#2563EB",
    activeLabel: "#06111F",
  },
  Payments: {
    activeIcon: "#9333EA",
    activeLabel: "#120A24",
  },
  DineOut: {
    activeIcon: "#E91E63",
    activeLabel: "#1F0A13",
  },
  Fitness: { activeIcon: "#8052FF", activeLabel: "#311B75" },
};
const CENTER_BUTTON_THEME: Record<AppMode, { background: string; border: string; shadow: string }> = {
  Product: {
    background: "#C58A16",
    border: "#FFF4C2",
    shadow: "#C58A16",
  },
  Services: {
    background: "#2563EB",
    border: "#DBEAFE",
    shadow: "#2563EB",
  },
  Payments: {
    background: "#9333EA",
    border: "#F3E8FF",
    shadow: "#9333EA",
  },
  DineOut: {
    background: "#E91E63",
    border: "#FFE4F0",
    shadow: "#E91E63",
  },
  Fitness: { background: "#8052FF", border: "#EEE6FF", shadow: "#8052FF" },
};

// Icon "pop" when a tab becomes active — spring overshoots past ACTIVE_ICON_SCALE
// then settles, giving a bouncy feel without a background pill.
const ACTIVE_ICON_SCALE = 1.12;
const ICON_SPRING_CONFIG = { useNativeDriver: true, tension: 220, friction: 5 };

const TabItem = React.memo(({
  label,
  active,
  onPress,
  Icon,
  activeIconColor,
  activeLabelColor,
  inactiveColor,
  compactLabel,
  badgeCount,
  badgeBorderColor,
}: TabItemProps) => {
  const iconColor = active ? activeIconColor : inactiveColor;
  const iconScale = useRef(new Animated.Value(active ? ACTIVE_ICON_SCALE : 1)).current;

  useEffect(() => {
    Animated.spring(iconScale, {
      toValue: active ? ACTIVE_ICON_SCALE : 1,
      ...ICON_SPRING_CONFIG,
    }).start();
  }, [active, iconScale]);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={styles.item}
      hitSlop={HIT_SLOP}
      accessibilityRole="tab"
      accessibilityLabel={compactLabel ? label : undefined}
      accessibilityState={{ selected: active }}
    >
      <View>
        <Animated.View style={{ transform: [{ scale: iconScale }] }}>
          <Icon width={22} height={22} color={iconColor} />
        </Animated.View>
        {(badgeCount ?? 0) > 0 && (
          <View style={styles.tabBadge}>
            <Text style={styles.tabBadgeText}>{badgeCount! > 99 ? "99+" : badgeCount}</Text>
          </View>
        )}
      </View>
      <Text
        numberOfLines={compactLabel ? 1 : undefined}
        adjustsFontSizeToFit={compactLabel}
        style={[
          styles.label,
          compactLabel && styles.compactLabel,
          { color: active ? activeLabelColor : inactiveColor },
          active && styles.labelActive,
        ]}
      >
        {label}
      </Text>
      <View style={[styles.activeDot, { backgroundColor: activeIconColor, opacity: active ? 1 : 0 }]} />
    </TouchableOpacity>
  );
});

TabItem.displayName = "TabItem";

const CenterButton = React.memo(function CenterButton({
  onPress,
  isDark,
}: {
  onPress: () => void;
  isDark: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.fabWrap}
      hitSlop={HIT_SLOP}
    >
      <View
        style={[
          styles.centerDiamondButton,
          {
            backgroundColor: "#FFFFFF",
            borderColor: "#000000",
            shadowColor: "#000000",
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
  );
});

CenterButton.displayName = "CenterButton";

function BottomTabs({
  activeMode = "Product",
  onTabPress,
  isDashboard = false,
  activeTabKey,
  cartCount = 0,
  chatUnreadCount = 0,
  onCenterPress,
  layoutMode = "overlay",
}: Props) {
  const { t: translateUi } = useTranslation(['common', 'chat', 'stepCounter']);
  const { fontScale } = useWindowDimensions();
  const fitness = activeMode === "Fitness";
  const extraLabelRoom = fitness ? fitnessLabelRoom(fontScale) : 0;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { isDark, theme } = useAppTheme();
  const bottomInset = Math.max(insets.bottom, 0);

  // Ref guards the early-return check so handlePress never needs activeTab as a dep.
  // Without this, every tab press invalidates handlePress → pressHandlers → all TabItem memos.
  const activeTabRef = useRef<TabKey>("Home");
  const [activeTab, setActiveTab] = useState<TabKey>("Home");

  const handlePress = useCallback(
    (tab: TabKey) => {
      activeTabRef.current = tab;
      setActiveTab(tab);
      onTabPress?.(tab);
    },
    [onTabPress], // no activeTab dep — ref handles the guard
  );

  const tabs = isDashboard
    ? DASHBOARD_TABS
    : fitness ? FITNESS_TABS : activeMode === "Payments"
      ? PAYMENT_TABS
      : TABS;
  const tabTheme = TAB_ICON_THEME[activeMode] ?? TAB_ICON_THEME.Product;
  // Monochrome bar: black on light, white on dark. Active tab is full-strength + dot.
  const strongColor = "#000000";
  const inactiveColor = "#5B5B60";
  const barBackgroundColor = "#FFFFFF";
  const barBorderColor = "rgba(17,24,39,0.08)";
  const activeLabelColor = strongColor;
  const dashboardPillBackground = isDark ? "rgba(11,0,24,0.82)" : "rgba(255,255,255,0.82)";
  const dashboardPillBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(75,0,130,0.1)";
  const dashboardActiveColor = isDark ? "#FFFFFF" : "#18002E";
  const dashboardInactiveColor = isDark ? "#D8CBE5" : "#625A6B";
  const dashboardIndicatorBackground = isDark ? "rgba(106,0,255,0.45)" : "rgba(255,255,255,0.96)";

  const handleDashboardPress = useCallback((tab: "Notes" | "Home" | "Chat") => {
    activeTabRef.current = tab;
    setActiveTab(tab);
    if (tab === "Home") {
      onCenterPress?.();
      return;
    }
    onTabPress?.(tab);
  }, [onCenterPress, onTabPress]);

  // One stable handler per key — rebuilt only when handlePress (i.e. onTabPress) changes,
  // not on every tab press. Passing these as onPress keeps TabItem React.memo effective.
  const pressHandlers = useMemo<Record<TabKey, () => void>>(
    () => ({
      Home: () => handlePress("Home"),
      Notes: () => handlePress("Notes"),
      Chat: () => handlePress("Chat"),
      Search: () => handlePress("Search"),
      Cart: () => handlePress("Cart"),
      History: () => handlePress("History"),
      Profile: () => handlePress("Profile"),
      RPMove: () => handlePress("RPMove"),
      Achievements: () => handlePress("Achievements"),
      CoinHistory: () => handlePress("CoinHistory"),
      MyPlan: () => handlePress("MyPlan"),
    }),
    [handlePress],
  );

  // Keep local active tab state in sync with navigation-driven activeTabKey from parent.
  React.useEffect(() => {
    if (!isFocused || !activeTabKey) return;

    if (activeTabKey !== activeTabRef.current) {
      activeTabRef.current = activeTabKey;
      setActiveTab(activeTabKey);
    }

  }, [activeTabKey, isFocused]);

  if (isDashboard) {
    return (
      <View pointerEvents="box-none" style={[styles.dashboardWrap, { paddingBottom: bottomInset + 8 }]}>
        <View style={[styles.referenceBar, { backgroundColor: dashboardPillBackground, borderColor: dashboardPillBorder }]}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:todoList')} onPress={() => handleDashboardPress("Notes")} style={styles.referenceSide}>
            <MaterialCommunityIcons name="note-text-outline" size={26} color={activeTab === "Notes" ? dashboardActiveColor : dashboardInactiveColor} />
            <Text style={[styles.referenceLabel, { color: dashboardInactiveColor }]}>{translateUi('common:todoList')}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:dashboard')} onPress={() => handleDashboardPress("Home")} style={[styles.referenceLogoRing, { backgroundColor: dashboardIndicatorBackground }]}>
            <Image source={RewardIcon} resizeMode="contain" style={styles.referenceLogo} />
          </TouchableOpacity>
         
<TouchableOpacity
  accessibilityRole="button"
  accessibilityLabel={chatUnreadCount > 0 ? translateUi('chat:unread', { count: chatUnreadCount }) : translateUi('common:chat')}
  onPress={() => handleDashboardPress("Chat")}
  style={styles.referenceSide}
>
  <View>
    <MaterialCommunityIcons
      name="chat-outline"
      size={26}
      color={
        activeTab === "Chat"
          ? dashboardActiveColor
          : dashboardInactiveColor
      }
    />
    {chatUnreadCount > 0 && (
      <View style={[styles.badge, styles.chatBadge, isDark ? { borderColor: theme.card } : styles.chatBadgeLight]}>
        <Text style={styles.badgeText}>{chatUnreadCount > 9 ? "9+" : chatUnreadCount}</Text>
      </View>
    )}
  </View>
  <Text style={[styles.referenceLabel, { color: dashboardInactiveColor }]}>
    {translateUi('common:chat')}
  </Text>
</TouchableOpacity>

        </View>
      </View>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        layoutMode === "navigator" ? styles.navigatorWrap : styles.wrap,
        {
          height: TAB_BAR_HEIGHT + extraLabelRoom + bottomInset,
          backgroundColor: "transparent",
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          fitness && styles.fitnessBar,
          {
            height: FLOATING_BAR_HEIGHT + extraLabelRoom + bottomInset,
            paddingBottom: bottomInset,
            bottom: 0,
            backgroundColor: barBackgroundColor,
            borderColor: barBorderColor,
            shadowColor: isDark ? "#000000" : "#000000",
          },
        ]}
      >
        {/* LEFT SIDE */}
        {tabs.slice(0, 2).map((tab) => (
          <TabItem
            key={tab.key}
            label={translateUi(tab.label)}
            active={activeTab === tab.key}
            onPress={pressHandlers[tab.key]}
            Icon={tab.Icon}
            activeIconColor={strongColor}
            activeLabelColor={activeLabelColor}
            inactiveColor={inactiveColor}
            compactLabel={fitness}
            badgeBorderColor={barBackgroundColor}
          />
        ))}

        <View style={styles.centerSpacer} />

        {/* RIGHT SIDE */}
        {tabs.slice(2).map((tab) => (
          <TabItem
            key={tab.key}
            label={translateUi(tab.label)}
            active={activeTab === tab.key}
            onPress={pressHandlers[tab.key]}
            Icon={tab.Icon}
            activeIconColor={strongColor}
            activeLabelColor={activeLabelColor}
            inactiveColor={inactiveColor}
            compactLabel={fitness}
            badgeCount={tab.key === "Cart" ? cartCount : undefined}
            badgeBorderColor={barBackgroundColor}
          />
        ))}

        {/* CENTER BUTTON — onCenterPress is supplied by the parent so this
            component works within the parent's navigation scope. */}
        <CenterButton
          isDark={isDark}
          onPress={onCenterPress ?? NOOP}
        />
      </View>
    </View>
  );
}

export default React.memo(BottomTabs);

const styles = StyleSheet.create({
  referenceBar: { width: "88%", height: 56, borderRadius: 28, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-around", shadowColor: "#111827", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 10 },
  referenceSide: { flex: 1, height: 52, alignItems: "center", justifyContent: "center" },
  referenceLabel: { fontSize: 10.5, fontWeight: "600", marginTop: 2, textAlign: 'center' },
  referenceLogoRing: { width: 58, height: 58, borderRadius: 29, borderWidth: 3, borderColor: "#A1A1AA", marginTop: -20, alignItems: "center", justifyContent: "center", shadowColor: "#52525B", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 6 },
  referenceLogo: { width: 32, height: 32 },
  dashboardWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  navigatorWrap: {
    width: "100%",
    backgroundColor: "transparent",
    alignItems: "center",
  },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 14,
    borderRadius: 0,
    borderTopWidth: 1,
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  fitnessBar: {
    paddingHorizontal: 8,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 3,
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    minHeight: 48,
  },
  label: {
    marginTop: 2,
    fontSize: 10.5,
    color: INACTIVE_COLOR,
    fontWeight: "600",
    textAlign: "center",
  },
  labelActive: {
    fontWeight: "700",
  },
  compactLabel: {
    alignSelf: "stretch",
    fontSize: 9.5,
  },
  centerSpacer: {
    width: 58,
  },
  fabWrap: {
    position: "absolute",
    alignSelf: "center",
    top: -18,
    width: CENTER_BUTTON_SIZE + 8,
    height: CENTER_BUTTON_SIZE + 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "transparent",
  },
  centerGlow: {
    position: "absolute",
    width: CENTER_BUTTON_SIZE + 8,
    height: CENTER_BUTTON_SIZE + 8,
    borderRadius: (CENTER_BUTTON_SIZE + 8) / 2,
    opacity: 0.18,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 12,
    elevation: 6,
  },
  centerDiamondButton: {
    width: CENTER_BUTTON_SIZE,
    height: CENTER_BUTTON_SIZE,
    borderRadius: CENTER_BUTTON_SIZE / 2,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
  },
  centerLogoPlate: {
    width: CENTER_BUTTON_SIZE - 10,
    height: CENTER_BUTTON_SIZE - 10,
    borderRadius: (CENTER_BUTTON_SIZE - 10) / 2,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.84)",
    overflow: "hidden",
  },
  centerLogo: {
    width: CENTER_BUTTON_SIZE - 18,
    height: CENTER_BUTTON_SIZE - 18,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#EF4444",
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  tabBadge: {
    position: "absolute",
    top: -6,
    right: -10,
    backgroundColor: "#000000",
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  tabBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  chatBadge: {
    paddingHorizontal: 4,
  },
  chatBadgeLight: {
    borderColor: "#FFFFFF",
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
});
