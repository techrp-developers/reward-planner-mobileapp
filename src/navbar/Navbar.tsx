import { useCampaignNavbar } from "../modules/ads/useCampaignNavbar";
import { useTranslation } from 'react-i18next';
import type { TranslationKey } from '../i18n/resources';
import BusBookingIcon from '../assets/sampleImages/Bus_Booking.svg';
import React from "react";
import {
  DeviceEventEmitter,
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Animated,
  Image as RNImage,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import LinearGradient from "react-native-linear-gradient";
import {
  useNavigation,
  useRoute,
  useNavigationState,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useQuery } from "@tanstack/react-query";

import { fetchUserInfo } from "../modules/common/auth/api/AuthAPI";
import { fetchWalletBalance } from "../modules/ecommerce/api/WalleteAPI";
import { getTrendingProducts } from "../modules/ecommerce/api/PromotionalApi";
import { getNotificationBadge } from "../modules/dashboard/notification/NotificationAPI";
import { useAuth } from "../modules/common/auth/context/AuthContext";
import { handleNavigateWithPrefetch } from "../modules/ecommerce/navigation/navigationPerformance";

import { CMS_IMAGE_ASPECT_RATIOS } from "../modules/common/cms/cmsImageLayout";
import Navbar_Background from "./Navbar_Background";
import { useNavbarBanners } from "./hooks/useNavbarBanners";
import { TAB_MODULE_MAP, TopTab, isTopTab } from "./navbarConstants";
import { useModuleIcons } from "./hooks/useModuleIcons";
import type { ApiModuleIcon } from "./api/ModuleIconsApi";
import { useNavbarLayout } from "./NavbarScrollContext";

import ModuleHeaderRow from "./ModuleHeaderRow";
import { useAppTheme } from "../theme/ThemeContext";
import { hitSlop, rs } from "../utils/responsive";

import type { RootStackParamList } from "@/navigation/types";

// --- Types & Constants ---
export type { TopTab } from "./navbarConstants";

type NavbarProps = {
  activeModule?: TopTab;
  onModuleChange?: (tab: TopTab) => void;
  topTabsVariant?: "default" | "health";
};

type NavStateLike = {
  index: number;
  routes: Array<{
    name: string;
    state?: NavStateLike;
    params?: { moduleName?: string; screen?: string };
  }>;
};

type NavbarUserSnapshot = {
  rewardPoints: number;
  displayName: string;
  locationLabel: string;
  ts: number;
};

const NAVBAR_USER_TTL_MS = 60_000;
let navbarUserCache: NavbarUserSnapshot | null = null;
let navbarUserInFlight: Promise<NavbarUserSnapshot> | null = null;

const PRODUCT_ROUTES = new Set(["Home", "Explore", "ProductScreen", "Cart"]);
const PRODUCT_MODULE_ROUTES = new Set(["ProductModule"]);

const SERVICE_ROUTES = new Set([
  "ServiceStack",
  "ServicesModule",
  "ServicesHome",
  "Government_Document_Screen",
  "PackScreen",
  "PackEnquiryForm",
  "BundleEnquiryForm",
  "SubmittedSuccessful",
]);

const PAYMENT_ROUTES = new Set([
  "BBPSHomeStack",
  "PaymentsModule",
  "BBPSHome",
  "BBPSCategory",
  "BBPSBillers",
]);

const getReadableTextColor = (backgroundColor: string): string => {
  const color = backgroundColor.trim();
  let r = 139;
  let g = 92;
  let b = 246;

  if (color.startsWith("#")) {
    const hex = color.slice(1);
    const normalized =
      hex.length === 3
        ? hex
            .split("")
            .map((char) => char + char)
            .join("")
        : hex.slice(0, 6);

    if (normalized.length === 6) {
      r = parseInt(normalized.slice(0, 2), 16);
      g = parseInt(normalized.slice(2, 4), 16);
      b = parseInt(normalized.slice(4, 6), 16);
    }
  } else {
    const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (match) {
      r = Number(match[1]);
      g = Number(match[2]);
      b = Number(match[3]);
    }
  }

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.66 ? "#1F2937" : "#FFFFFF";
};

const compactAddressLine = (user: any): string => {
  const address = user?.defaultAddress || {};
  const parts = [
    address?.address1,
    address?.address2,
    address?.city || user?.city,
    address?.state || user?.state,
    address?.zipcode || user?.pincode,
  ]
    .map((part) => String(part || "").trim())
    .filter(Boolean);

  return parts.join(", ");
};

// --- Helpers ---

/**
 * Detects which module (ProductModule, ServicesModule, PaymentsModule, DineOutModule)
 * is currently active in the ModuleStack by traversing the navigation state.
 * Most reliable source for activeTab since it's independent of nested route names.
 */
const getActiveModuleFromState = (state?: NavStateLike): TopTab | null => {
  if (!state?.routes?.length) return null;

  let currentState = state;
  while (currentState?.routes?.length) {
    const focused = currentState.routes[currentState.index] ?? currentState.routes[0];

    if (focused?.name === "ProductModule") return "Product";
    if (focused?.name === "ServicesModule") return "Services";
    if (focused?.name === "PaymentsModule") return "Payments";
    if (focused?.name === "DineOutModule") return "DineOut";
    if (focused?.name === "Dashboard") return "Product";

    // When navigate('Home', { screen: 'ServicesModule' }) fires, Home.state may be
    // undefined for the first render tick before ModuleStack processes the nested params.
    // Check params.screen as an immediate signal so the correct tab highlights without flash.
    const paramsScreen = focused?.params?.screen as string | undefined;
    if (paramsScreen === "ProductModule") return "Product";
    if (paramsScreen === "ServicesModule") return "Services";
    if (paramsScreen === "PaymentsModule") return "Payments";
    if (paramsScreen === "DineOutModule") return "DineOut";

    if (focused?.state) {
      currentState = focused.state;
    } else {
      break;
    }
  }

  return null;
};

const getDeepestFocusedRoute = (
  state?: NavStateLike
): { routeName: string; moduleName?: string } => {
  if (!state?.routes?.length) return { routeName: "Home" };
  const focused = state.routes[state.index] ?? state.routes[0];
  if (focused?.state) return getDeepestFocusedRoute(focused.state);
  return {
    routeName: focused?.name ?? "Home",
    moduleName: focused?.params?.moduleName,
  };
};

const getActiveTab = (
  routeName: string,
  moduleName?: string,
  moduleFromState?: TopTab | null
): TopTab => {
  // Priority 1: Module detected from navigation state (most reliable)
  // This correctly identifies the active module even for ambiguous route names like "Home"
  if (moduleFromState) return moduleFromState;

  // Priority 2: moduleName param (for explicit routing)
  if (isTopTab(moduleName)) return moduleName;

  // Priority 3: routeName-based detection (fallback for edge cases)
  if (PRODUCT_ROUTES.has(routeName) || PRODUCT_MODULE_ROUTES.has(routeName)) return "Product";
  if (SERVICE_ROUTES.has(routeName)) return "Services";
  if (PAYMENT_ROUTES.has(routeName)) return "Payments";
  if (routeName === "DineOutModule") return "DineOut";

  return "Product";
};

const TOP_TAB_BY_ROUTE_KEY: Record<string, TopTab> = {
  ProductModule: "Product",
  ServicesModule: "Services",
  PaymentsModule: "Payments",
  DineOutModule: "DineOut",
};

const MODULE_KEY_BY_TOP_TAB = Object.entries(TAB_MODULE_MAP).reduce(
  (acc, [tab, moduleKey]) => {
    acc[tab as TopTab] = moduleKey;
    return acc;
  },
  {} as Record<TopTab, string>
);

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);
// Keep the tab underline inside the measured row; press feedback still shrinks it.
const ACTIVE_TAB_SCALE = 1;
const PRESSED_SCALE_DELTA = 0.06;
const NAV_TABS_H_PADDING = rs(16);
const NAV_TAB_GAP = rs(10);
const SEARCH_PLACEHOLDERS = {
  product: ["searchProductsOffers", "searchBrandsCategories", "searchRewardsDeals"],
  service: ["searchPanAadhaar", "searchPassport", "searchInsuranceSip"],
  payment: ["searchMobile", "searchElectricity", "searchWaterDth"],
  dineout: ["searchBusRoutes", "searchBusTickets", "searchDestinations"],
} satisfies Record<string, TranslationKey<'dashboard'>[]>;

const STANDARD_MODULE_LABELS = new Map<string, `dashboard:${TranslationKey<'dashboard'>}` | `common:${TranslationKey<'common'>}`>([
  ['Product', 'dashboard:product'],
  ['Products', 'common:products'],
  ['Services', 'common:services'],
  ['Payments', 'common:payments'],
  ['Bus Booking', 'common:busBooking'],
]);

const PLACEHOLDER_FALLBACK_PRODUCTS = ["Collagen", "Vitamin C Serum", "Multivitamin", "Fish Oil", "Magnesium"];

function RotatingSearchPlaceholder({
  moduleKey,
  color,
}: {
  moduleKey: string;
  color: string;
}) {
  const { t } = useTranslation('dashboard');
  const isProduct = !(moduleKey in SEARCH_PLACEHOLDERS) || moduleKey === "product";

  // Real catalogue names for the product module (shared, cached query).
  const { data: catalogNames } = useQuery({
    queryKey: ["navbar", "placeholder-products"],
    enabled: isProduct,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const res: any = await getTrendingProducts();
      const raw =
        (Array.isArray(res?.products) && res.products) ||
        (Array.isArray(res?.data?.products) && res.data.products) ||
        (Array.isArray(res?.data) && res.data) ||
        [];
      return raw
        .map((item: any) => String(item?.product_name || item?.title || item?.name || "").trim())
        .filter(Boolean)
        .slice(0, 8) as string[];
    },
  });

  const phrases = React.useMemo(() => {
    if (isProduct) {
      const names = catalogNames && catalogNames.length > 0 ? catalogNames : PLACEHOLDER_FALLBACK_PRODUCTS;
      return names.map((name) => `Search for e.g. ${name}`);
    }
    const keys = SEARCH_PLACEHOLDERS[moduleKey as keyof typeof SEARCH_PLACEHOLDERS] ?? SEARCH_PLACEHOLDERS.product;
    return keys.map((key) => t(`dashboard:${key}`));
  }, [isProduct, catalogNames, moduleKey, t]);

  const [text, setText] = React.useState("");

  // Typing animation: type -> hold -> erase -> next phrase.
  React.useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let phraseIndex = 0;
    let charCount = 0;
    let deleting = false;

    const tick = () => {
      if (cancelled) return;
      const phrase = phrases[phraseIndex % phrases.length] ?? "";
      if (!deleting) {
        charCount += 1;
        setText(phrase.slice(0, charCount));
        if (charCount >= phrase.length) {
          deleting = true;
          timer = setTimeout(tick, 1600);
          return;
        }
        timer = setTimeout(tick, 70);
      } else {
        charCount -= 1;
        setText(phrase.slice(0, Math.max(charCount, 0)));
        if (charCount <= 0) {
          deleting = false;
          phraseIndex += 1;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 32);
      }
    };

    setText("");
    timer = setTimeout(tick, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phrases]);

  return (
    <Text style={[styles.searchPlaceholder, { color, opacity: 0.55 }]} numberOfLines={1}>
      {text}
      <Text style={{ opacity: 0.6 }}>|</Text>
    </Text>
  );
}

// Keep a local icon if the CMS image is missing or fails to load.
const MODULE_LINE_ICONS: Record<string, string> = {
  product: 'shopping-outline',
  ecommerce: 'shopping-outline',
  services: 'briefcase-outline',
  service: 'briefcase-outline',
  payments: 'credit-card-outline',
  payment: 'credit-card-outline',
  bbps: 'credit-card-outline',
  dineout: 'bus',
  bus: 'bus',
};

// --- Sub-component (icon-forward, no card background — dot indicator marks active) ---
const TopIconWithLabel = React.memo(
  ({
    active,
    onPress,
    iconUrl,
    fallbackIconUrl,
    moduleKey,
    label,
    activeTint,
    inactiveTint,
    gradientStart,
    gradientEnd,
    itemWidth,
    iconSize,
    gradientWrapSize,
    gradientInnerSize,
  }: {
    active: boolean;
    onPress: () => void;
    iconUrl: string | null;
    fallbackIconUrl: string | null;
    moduleKey: string;
    label: string;
    activeTint?: string;
    inactiveTint: string;
    gradientStart?: string | null;
    gradientEnd?: string | null;
    itemWidth: number;
    iconSize: number;
    gradientWrapSize: number;
    gradientInnerSize: number;
  }) => {
    const hasGradient = Boolean(gradientStart && gradientEnd);
    const tint = active ? activeTint ?? "#FFFFFF" : inactiveTint;
    const [imageUrl, setImageUrl] = React.useState(iconUrl);

    React.useEffect(() => {
      setImageUrl(iconUrl);
    }, [iconUrl]);

    // If the active icon fails, fall back to the normal icon once; if that
    // also fails, hide the icon instead of showing a broken image.
    const handleIconError = React.useCallback(() => {
      setImageUrl((current) =>
        current === iconUrl && fallbackIconUrl !== iconUrl ? fallbackIconUrl : null
      );
    }, [fallbackIconUrl, iconUrl]);

    // Base scale grows with a spring when the tab becomes active (visual
    // weight), and presses shrink from whatever the current base is —
    // never fighting an in-flight active/inactive transition.
    const scale = React.useRef(new Animated.Value(active ? ACTIVE_TAB_SCALE : 1)).current;
    const isPressedRef = React.useRef(false);

    React.useEffect(() => {
      if (isPressedRef.current) return;
      Animated.spring(scale, {
        toValue: active ? ACTIVE_TAB_SCALE : 1,
        useNativeDriver: true,
        speed: 16,
        bounciness: 8,
      }).start();
    }, [active, scale]);

    const handlePressIn = React.useCallback(() => {
      isPressedRef.current = true;
      Animated.spring(scale, {
        toValue: (active ? ACTIVE_TAB_SCALE : 1) - PRESSED_SCALE_DELTA,
        useNativeDriver: true,
        speed: 40,
        bounciness: 4,
      }).start();
    }, [active, scale]);

    const handlePressOut = React.useCallback(() => {
      isPressedRef.current = false;
      Animated.spring(scale, {
        toValue: active ? ACTIVE_TAB_SCALE : 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 8,
      }).start();
    }, [active, scale]);

    return (
      <AnimatedTouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.tabItem, { width: itemWidth, transform: [{ scale }] }]}
        hitSlop={hitSlop(8)}
      >
        {!imageUrl && MODULE_LINE_ICONS[moduleKey] ? (
          <View style={{ width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialCommunityIcons
              name={active ? MODULE_LINE_ICONS[moduleKey].replace('-outline', '') : MODULE_LINE_ICONS[moduleKey]}
              size={Math.min(iconSize, rs(active ? 33 : 30))}
              color={tint}
            />
          </View>
        ) : imageUrl ? (
          hasGradient ? (
            <LinearGradient
              colors={[gradientStart as string, gradientEnd as string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.moduleIconGradientWrap,
                {
                  width: gradientWrapSize,
                  height: gradientWrapSize,
                  borderRadius: Math.round(gradientWrapSize * 0.3),
                },
              ]}
            >
              <RNImage
                source={{ uri: imageUrl }}
                style={{ width: gradientInnerSize, height: gradientInnerSize }}
                resizeMode="contain"
                onError={() => {
                  handleIconError();
                }}
              />
            </LinearGradient>
          ) : (
            <RNImage
              source={{ uri: imageUrl }}
              style={{ width: iconSize, height: iconSize }}
              resizeMode="contain"
              onError={() => {
                handleIconError();
              }}
            />
          )
        ) : moduleKey === "dineout" ? <BusBookingIcon width={iconSize} height={iconSize} /> : null}

        <Text
          style={[
            styles.topTabLabel,
            active ? styles.topTabLabelActive : styles.topTabLabelInactive,
            { color: tint },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>

        {active ? (
          <View style={[styles.activeIndicator, { backgroundColor: tint }]} />
        ) : (
          <View style={styles.activeIndicatorSpacer} />
        )}
      </AnimatedTouchableOpacity>
    );
  }
);

export default function Navbar({ activeModule, onModuleChange }: NavbarProps) {
  const { t: translateUi } = useTranslation('common');
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<any>();
  const { isAuthenticated } = useAuth();
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { activeScroll, headerHeight, setHeaderHeight } = useNavbarLayout();
  // Move exactly as far as the spacer scrolled. The list viewport stays fixed.
  const translateY = activeScroll?.y.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [0, -headerHeight],
    extrapolate: "clamp",
  }) ?? 0;
  const headerOpacity = activeScroll?.y.interpolate({
    inputRange: [0, headerHeight * 0.8],
    outputRange: [1, 0],
    extrapolate: "clamp",
  }) ?? 1;
  const surfaceOpacity = activeScroll?.y.interpolate({
    inputRange: [headerHeight * 0.3, headerHeight],
    outputRange: [0, 1],
    extrapolate: "clamp",
  }) ?? 0;
  const onWhite = !isDark && activeScroll?.lightSurface;

  const [rewardPoints, setRewardPoints] = React.useState(0);
  const [customerName, setCustomerName] = React.useState("Guest");
  const [customerLocation, setCustomerLocation] = React.useState("Set delivery location");
  const rewardPointsLabel = React.useMemo(() => {
    const points = Number(rewardPoints || 0);
    if (points >= 100000) return `${Math.floor(points / 1000)}k`;
    if (points >= 10000) return `${(points / 1000).toFixed(1)}k`;
    return points.toLocaleString("en-IN");
  }, [rewardPoints]);

  // ✅ Get full navigation state once and derive both deepest route and active module
  const navigationState = useNavigationState((state) => state);

  const { deepestRoute, activeModuleTab } = React.useMemo(() => {
    return {
      deepestRoute: getDeepestFocusedRoute(navigationState as unknown as NavStateLike),
      activeModuleTab: getActiveModuleFromState(navigationState as unknown as NavStateLike),
    };
  }, [navigationState]);

  // Depend only on primitive moduleName, not route.params object
  const routeModuleName = route?.params?.moduleName;
  const moduleName = routeModuleName ?? deepestRoute.moduleName;

  const detectedActiveTab = React.useMemo<TopTab>(
    () =>
      getActiveTab(deepestRoute.routeName || route.name, moduleName, activeModuleTab),
    [deepestRoute.routeName, route.name, moduleName, activeModuleTab]
  );
  const activeTab = activeModule ?? detectedActiveTab;

  // Campaign-driven banner config per tab (falls back to the bundled static
  // images/colors in navbarConstants when the API has no data for a tab).
  const { banners: cmsBanners } = useNavbarBanners();
  const { t: adText } = useTranslation('ads');
  const placement = ({ Product: 'shopping', Services: 'services', Payments: 'recharge', DineOut: 'travel' } as const)[activeTab];
  const campaign = useCampaignNavbar(placement, ['Home', 'HomeTab', 'BookingHomeScreen'].includes(deepestRoute.routeName ?? ''));
  const banners = React.useMemo(() => campaign.banner
    ? { ...cmsBanners, [activeTab]: campaign.banner } : cmsBanners, [activeTab, cmsBanners, campaign.banner]);

  // API failure/empty response just yields an empty list — no hardcoded
  // Product/Services/Payments/etc. fallback, per the CMS-only requirement.
  const { modules } = useModuleIcons();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // Evenly size tab items so the module row fills the navbar width instead
  // of a fixed minWidth left-packing 4 icons into less than half the bar —
  // clamped so it doesn't blow up with 1-2 modules or shrink too far with many.
  const tabItemWidth = React.useMemo(() => {
    const count = Math.max(modules.length, 1);
    const raw = (screenWidth - NAV_TABS_H_PADDING * 2 - NAV_TAB_GAP * (count - 1)) / count;
    return Math.max(rs(64), Math.min(Math.floor(raw), rs(96)));
  }, [screenWidth, modules.length]);
  const moduleIconSize = Math.round(Math.min(tabItemWidth * 0.62, rs(52)));
  const moduleGradientWrapSize = moduleIconSize + rs(4);
  const moduleGradientInnerSize = Math.round(moduleIconSize * 0.68);
  const activeModuleKeyFromRoute = MODULE_KEY_BY_TOP_TAB[activeTab];
  const [selectedModuleKey, setSelectedModuleKey] = React.useState(activeModuleKeyFromRoute);
  const selectedModule = React.useMemo(
    () => modules.find((module) => module.module_key === selectedModuleKey),
    [modules, selectedModuleKey],
  );

  React.useEffect(() => {
    setSelectedModuleKey(activeModuleKeyFromRoute);
  }, [activeModuleKeyFromRoute]);


  const activeThemeColor = React.useMemo(
    () => {
      const bannerColor = banners[activeTab]?.bgColor;
      return selectedModule?.active_color ||
        (bannerColor && bannerColor !== "transparent" ? bannerColor : "#FFC83D");
    },
    [activeTab, banners, selectedModule?.active_color],
  );
  const navbarBorder = isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)";
  const activeBanner = banners[activeTab];
  const navbarIconColor = campaign.banner ? campaign.banner.textColor : isDark ? "#FFFFFF" : activeBanner?.textColor ||
    (activeBanner?.imageUrl ? "#FFFFFF" : activeBanner?.bgColor
      ? getReadableTextColor(activeBanner.bgColor)
      : "#111827");
  const searchSurface = isDark ? "#27272A" : "rgba(255,255,255,0.94)";
  const searchContentColor = isDark ? "#F4F4F5" : "#111827";
  const searchBorderColor = isDark ? "rgba(255,255,255,0.18)" : navbarBorder;
  const isNavigatingRef = React.useRef(false);

  const searchHeight = rs(44);
  const { data: notificationBadge } = useQuery({
    queryKey: ["notification", "badge"],
    queryFn: getNotificationBadge,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
  const hasUnreadNotifications = Boolean(notificationBadge?.success && notificationBadge.count > 0);

  const applyUserSnapshot = React.useCallback((snapshot: NavbarUserSnapshot) => {
    setRewardPoints((prev) =>
      prev === snapshot.rewardPoints ? prev : snapshot.rewardPoints
    );
    setCustomerName((prev) =>
      prev === snapshot.displayName ? prev : snapshot.displayName
    );
    setCustomerLocation((prev) =>
      prev === snapshot.locationLabel ? prev : snapshot.locationLabel
    );
  }, []);

  const navigateToScreen = React.useCallback(
    (screen: string, params?: any) => {
      handleNavigateWithPrefetch({
        navigate: () => {
          try {
            if (params) (navigation as any).navigate(screen, params);
            else (navigation as any).navigate(screen);
          } catch (error) {
            console.warn(`Navigation to ${screen} failed:`, error);
            const parentNav = (navigation as any).getParent?.();
            try {
              if (parentNav) {
                if (params) parentNav.navigate?.(screen, params);
                else parentNav.navigate?.(screen);
              }
            } catch (parentError) {
              console.error(
                `Parent navigation to ${screen} also failed:`,
                parentError
              );
            }
          }
        },
      });
    },
    [navigation]
  );

  const handleSearchPress = React.useCallback(() => {
    if (activeTab === "DineOut") {
      DeviceEventEmitter.emit("busBooking:openCitySearch");
    } else if (activeTab === "Services") {
      navigateToScreen("ServiceSearch");
    } else if (activeTab === "Payments") {
      (navigation as any).navigate("Home", {
        screen: "PaymentsModule",
        params: { screen: "Search" },
      });
    } else {
      navigateToScreen("SearchScreen");
    }
  }, [activeTab, navigateToScreen, navigation]);

  const handleAddressPress = React.useCallback(() => {
    navigateToScreen("AddressSelect", { manageOnly: true });
  }, [navigateToScreen]);

  const handleTab = React.useCallback(
    (tab: TopTab) => {
      if (tab === activeTab || isNavigatingRef.current) return;
      isNavigatingRef.current = true;

      const SCREEN: Record<TopTab, string> = {
        Product: "ProductModule",
        Services: "ServicesModule",
        Payments: "PaymentsModule",
        DineOut: "DineOutModule",
      };

      // navigate('Home', { screen }) works from both Dashboard (AppStack – mounts MainLayout
      // then navigates inside ModuleStack) and from within MainLayout (already on Home –
      // React Navigation detects the screen is focused and updates the nested state directly).
      // No handleNavigateWithPrefetch wrapper so the switch is instant (<1 frame).
      if (onModuleChange) {
        onModuleChange(tab);
      } else {
        (navigation as any).navigate("Home", {
          screen: SCREEN[tab],
          params: { moduleName: tab },
        });
      }

      requestAnimationFrame(() => {
        isNavigatingRef.current = false;
      });
    },
    [activeTab, navigation, onModuleChange]
  );

  const handleModulePress = React.useCallback(
    (module: ApiModuleIcon) => {
      if (module.module_key === selectedModuleKey || isNavigatingRef.current) return;

      setSelectedModuleKey(module.module_key);

      if (!module.route_key) return;

      const knownTab = TOP_TAB_BY_ROUTE_KEY[module.route_key];
      if (knownTab) {
        handleTab(knownTab);
        return;
      }

      try {
        (navigation as any).navigate("Home", {
          screen: module.route_key,
          params: { moduleName: module.module_key },
          moduleName: module.module_key,
        });
      } catch (error) {
        if (__DEV__) {
          console.warn("Navigation to CMS module failed:", {
            module_key: module.module_key,
            route_key: module.route_key,
            error,
          });
        }
      }
    },
    [handleTab, navigation, selectedModuleKey]
  );

  const loadNavbarUser = React.useCallback(async (forceRefresh = false) => {
    if (!isAuthenticated) {
      applyUserSnapshot({
        rewardPoints: 0,
        displayName: "Guest",
        locationLabel: "Set delivery location",
        ts: Date.now(),
      });
      return;
    }

    const now = Date.now();
    const hasFreshCache =
      !forceRefresh &&
      navbarUserCache &&
      now - navbarUserCache.ts < NAVBAR_USER_TTL_MS;

    if (hasFreshCache) {
      applyUserSnapshot(navbarUserCache as NavbarUserSnapshot);
      return;
    }

    if (navbarUserInFlight) {
      const snapshot = await navbarUserInFlight;
      applyUserSnapshot(snapshot);
      return;
    }

    navbarUserInFlight = (async () => {
      try {
        const [userInfo, walletBalance] = await Promise.all([
          fetchUserInfo(),
          fetchWalletBalance().catch((walletError) => {
            if (__DEV__) {
              console.warn("Failed to load navbar wallet balance:", walletError);
            }
            return null;
          }),
        ]);
        const user = userInfo?.user || null;
        const walletData = walletBalance?.data || null;
        const fetchedRewardPoints = Number(
          walletData?.balance ?? user?.rewardPoints ?? userInfo?.data?.rewardPoints ?? 0
        );
        const fetchedName = String(
          userInfo?.name || user?.name || user?.full_name || user?.username || "Guest"
        ).trim();
        const fetchedLocation = compactAddressLine(user);

        const snapshot: NavbarUserSnapshot = {
          rewardPoints: fetchedRewardPoints,
          displayName: fetchedName || "Guest",
          locationLabel: fetchedLocation || "Set delivery location",
          ts: Date.now(),
        };

        navbarUserCache = snapshot;
        return snapshot;
      } catch (error) {
        console.warn("Failed to load navbar user info:", error);
        return {
          rewardPoints: navbarUserCache?.rewardPoints || 0,
          displayName: navbarUserCache?.displayName || "Guest",
          locationLabel: navbarUserCache?.locationLabel || "Set delivery location",
          ts: Date.now(),
        } as NavbarUserSnapshot;
      } finally {
        navbarUserInFlight = null;
      }
    })();

    const snapshot = await navbarUserInFlight;
    applyUserSnapshot(snapshot);
  }, [applyUserSnapshot, isAuthenticated]);

  React.useEffect(() => {
    loadNavbarUser(false);
  }, [loadNavbarUser]);

  return (
    <Animated.View ref={campaign.measure} collapsable={false} style={{
      paddingTop: insets.top,
      minHeight: activeBanner?.imageUrl
        ? Math.min(screenWidth, screenHeight, rs(480)) / CMS_IMAGE_ASPECT_RATIOS.navbarBackground + insets.top
        : undefined,
      justifyContent: "space-between",
      transform: [{ translateY }],
    }}>
      <StatusBar
        barStyle={(campaign.banner ? campaign.banner.lightText : isDark || (!onWhite && activeBanner?.imageUrl)) ? "light-content" : "dark-content"}
        translucent
        backgroundColor="transparent"
      />

      {/* ✅ Campaign-driven banner, cross-fades smoothly between modules */}
      <Navbar_Background
        activeTab={activeTab}
        banners={banners}
        onLoad={campaign.onLoad}
        onError={campaign.onError}
        isDark={isDark}
      />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, {
          opacity: campaign.banner ? 0 : surfaceOpacity,
          backgroundColor: isDark ? "#09090B" : "#FFFFFF",
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: isDark ? "#27272A" : "#E5E7EB",
        }]}
      />

      {campaign.channel?.sponsored && <Text style={{ color: navbarIconColor, textAlign: 'center' }}>{adText('sponsored')}</Text>}
      <Animated.View
        onLayout={({ nativeEvent }) => {
          if (nativeEvent.layout.height > 0) setHeaderHeight(nativeEvent.layout.height);
        }}
        style={{ opacity: headerOpacity }}
      >
        <View style={styles.searchActionsRow}>
          <ModuleHeaderRow
            color={navbarIconColor}
            unread={hasUnreadNotifications}
            onAddress={handleAddressPress}
            addressLabel={`Reward Planners, ${translateUi("deliverTo")} ${customerName}, ${customerLocation}`}
            onHelp={() => navigateToScreen("HelpForm")}
            onWallet={() => navigateToScreen("WalletHistory")}
            walletLabel={`Wallet, ${rewardPointsLabel} points`}
            onNotifications={() => navigateToScreen("Notification")}
          />

          <View style={styles.searchRow}>
            <AnimatedTouchableOpacity
              activeOpacity={0.86}
              style={[
                styles.searchBar,
                { backgroundColor: searchSurface, borderColor: searchBorderColor, height: searchHeight },
              ]}
              onPress={handleSearchPress}
              hitSlop={hitSlop(6)}
            >
              <MaterialCommunityIcons name="magnify" size={20} color={searchContentColor} />
              <RotatingSearchPlaceholder moduleKey={selectedModuleKey} color={searchContentColor} />
            </AnimatedTouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* MODULE TABS */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.topIconsRow}
        >
          {modules.map((module) => {
            const active = module.module_key === selectedModuleKey;
            const labelKey = STANDARD_MODULE_LABELS.get(module.label);
            const iconUrl = active
              ? module.active_icon_url || module.icon_url
              : module.icon_url;

            return (
              <TopIconWithLabel
                key={module.module_key}
                active={active}
                onPress={() => handleModulePress(module)}
                iconUrl={iconUrl}
                fallbackIconUrl={module.icon_url}
                moduleKey={module.module_key}
                label={labelKey ? translateUi(labelKey) : module.label}
                activeTint={campaign.banner ? navbarIconColor : onWhite ? "#92400E" : module.active_color || activeThemeColor}
                inactiveTint={campaign.banner ? navbarIconColor : onWhite ? "#111827" : isDark || activeBanner?.imageUrl ? navbarIconColor : module.normal_color || navbarIconColor}
                gradientStart={module.gradient_start_color}
                gradientEnd={module.gradient_end_color}
                itemWidth={tabItemWidth}
                iconSize={moduleIconSize}
                gradientWrapSize={moduleGradientWrapSize}
                gradientInnerSize={moduleGradientInnerSize}
              />
            );
          })}
        </ScrollView>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  searchActionsRow: {
    paddingTop: rs(6),
    paddingBottom: rs(10),
    flexDirection: "column",
    alignItems: "stretch",
    paddingHorizontal: rs(14),
    gap: rs(6),
    overflow: "visible",
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: rs(10),
    minWidth: 0,
  },

  searchBar: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: rs(14),
    gap: rs(8),
  },

  searchPlaceholder: {
    flex: 1,
    minWidth: 0,
    fontSize: 11.5,
    fontWeight: "600",
    includeFontPadding: false,
  },

  // --- Module tabs: no box, icon-forward, bottom of navbar ---
  // Item width and icon sizes are computed at runtime (see tabItemWidth /
  // moduleIconSize in Navbar) so exactly `modules.length` tabs evenly fill
  // the bar instead of a fixed minWidth left-packing them into part of it.
  topIconsRow: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: "100%",
    paddingHorizontal: NAV_TABS_H_PADDING,
    paddingTop: 0,
    paddingBottom: 0,
    gap: NAV_TAB_GAP,
  },

  tabItem: {
    alignItems: "center",
    justifyContent: "center",
  },

  // Only used when a module has both gradient_start_color and
  // gradient_end_color from the CMS — keeps the same footprint as the plain
  // icon so layout never shifts, just shows a colored backdrop.
  moduleIconGradientWrap: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  topTabLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 0,
    marginTop: rs(2),
  },

  topTabLabelActive: {
    opacity: 1,
  },

  topTabLabelInactive: {
    opacity: 0.65,
  },

  activeIndicator: {
    width: rs(18),
    height: rs(3),
    borderRadius: 999,
    marginTop: rs(4),
  },

  activeIndicatorSpacer: {
    height: rs(3),
    marginTop: rs(4),
  },
});
