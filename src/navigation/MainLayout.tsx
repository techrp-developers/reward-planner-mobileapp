import React from "react";
import { View, StyleSheet } from "react-native";
import { useNavigation, useNavigationState, useRoute } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Navbar, { type TopTab } from "../navbar/Navbar";
import BottomTabs, { TAB_BAR_HEIGHT } from "../bottombar/BottomTabs";
import { BottomTabsInsetContext } from "../bottombar/BottomTabsInsetContext";
import { useKeyboardVisibility } from "../bottombar/hooks/useKeyboardVisibility";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCart } from "../modules/ecommerce/context/CartContext";
import { useServiceCartCount } from "../modules/services/hooks/useServiceCartCount";
import { NavbarScrollProvider, useNavbarLayout } from "../navbar/NavbarScrollContext";

export type ModuleStackParamList = {
  ProductModule: { moduleName?: string } | undefined;
  ServicesModule: { moduleName?: string } | undefined;
  PaymentsModule: { moduleName?: string } | undefined;
  DineOutModule: { moduleName?: string } | undefined;
};

const ModuleStack = createNativeStackNavigator<ModuleStackParamList>();

type RouteParamsLike = {
  screen?: string;
  params?: RouteParamsLike;
};

type RouteStateLike = {
  index: number;
  routes: Array<{
    name: string;
    state?: RouteStateLike;
    params?: RouteParamsLike;
  }>;
};

type AppMode = "Product" | "Services" | "Payments" | "DineOut";

const MODULE_MODE_BY_ROUTE: Record<keyof ModuleStackParamList, AppMode> = {
  ProductModule: "Product",
  ServicesModule: "Services",
  PaymentsModule: "Payments",
  DineOutModule: "DineOut",
};

const getRequestedMode = (params?: {
  screen?: string;
  moduleName?: string;
}): AppMode | null => {
  if (params?.screen && params.screen in MODULE_MODE_BY_ROUTE) {
    return MODULE_MODE_BY_ROUTE[params.screen as keyof ModuleStackParamList];
  }

  if (["Product", "Services", "Payments", "DineOut"].includes(params?.moduleName ?? "")) {
    return params?.moduleName as AppMode;
  }

  return null;
};

// A deep `navigate('Home', { screen: 'ProductModule', params: { screen: 'Category', ... } })`
// only populates `.state` on intermediate navigators once they've actually
// mounted — on the first render tick it's still undefined. Falling back to
// the target chain encoded in `.params` (screen/params.screen/...) mirrors
// Navbar's own module-detection fallback for the same gap, so the navbar
// hides immediately instead of flashing before the nested screen settles.
const getParamsRouteChain = (params?: RouteParamsLike): string[] => {
  const chain: string[] = [];
  let current = params;
  while (current?.screen) {
    chain.push(current.screen);
    current = current.params;
  }
  return chain;
};

const getActiveRouteChain = (state?: RouteStateLike): string[] => {
  if (!state?.routes?.length) return [];

  const focused = state.routes[state.index] ?? state.routes[0];
  const currentName = focused?.name ? [focused.name] : [];

  if (focused?.state) {
    return [...currentName, ...getActiveRouteChain(focused.state)];
  }

  return [...currentName, ...getParamsRouteChain(focused?.params)];
};

const shouldShowNavbar = (routeChain: string[]): boolean => {
  if (routeChain.length === 0) return true;

  const moduleRoute = routeChain.find((routeName) =>
    ["ProductModule", "ServicesModule", "PaymentsModule", "DineOutModule"].includes(routeName)
  );

  if (!moduleRoute) {
    return routeChain[0] === "Home";
  }

  const leafRoute = routeChain[routeChain.length - 1];

  if (moduleRoute === "ProductModule") {
    return ["ProductModule", "HomeTab", "Home", "Notes"].includes(leafRoute);
  }

  if (moduleRoute === "ServicesModule") {
    return ["ServicesModule", "Home"].includes(leafRoute);
  }

  if (moduleRoute === "PaymentsModule") {
    return ["PaymentsModule", "Home"].includes(leafRoute);
  }

  if (moduleRoute === "DineOutModule") {
    return ["DineOutModule"].includes(leafRoute);
  }

  return false;
};

const getActiveMode = (routeChain: string[]): AppMode => {
  if (routeChain.includes("ServicesModule")) return "Services";
  if (routeChain.includes("PaymentsModule")) return "Payments";
  if (routeChain.includes("DineOutModule")) return "DineOut";
  return "Product";
};

// MF owns its navigation and reserves the bottom edge for transaction actions.
const mfEducationRoutes = new Set([
  "MutualFundCalculators", "ArticleDetails", "CommonQuestions", "CommonQuestionsScreen", "FAQListing",
  "SIPCalculator", "GoalSIPCalculator", "SmartGoalCalculator", "InflationCalculator", "CostOfDelayCalculator",
  "LumpsumCalculator", "RetirementCalculator", "StepUpSIPCalculator", "SWPCalculator",
]);

const shouldShowBottomTabs = (activeMode: AppMode, routeChain: string[]): boolean => {
  if (activeMode === "DineOut") {
    return ["DineOutModule", "BookingHomeScreen", "BusListingScreen", "BusOrdersScreen", "Profile"].includes(routeChain[routeChain.length - 1]);
  }

  const leafRoute = routeChain[routeChain.length - 1];
  if (routeChain.includes("ServicesModule") && (leafRoute.startsWith("MF") || mfEducationRoutes.has(leafRoute))) return false;
  if (["TodoList", "OrderConfirmedScreen", "MyOrder", "WishList", "AddressSelect", "AddressDetails"].includes(leafRoute)) return false;
  if (
    (activeMode === "Product" &&
      (leafRoute === "Cart" || leafRoute === "OrderStepUI" || leafRoute === "ProductDescription" || leafRoute === "ItemReturnRequest")) ||
    (activeMode === "Services" &&
      (leafRoute === "CartScreen" ||
        leafRoute === "ServiceCheckoutScreen" ||
        leafRoute === "CleaningRestorationCategories" ||
        leafRoute === "CleaningRestorationComingSoon" ||
        leafRoute === "CleaningRestorationEnquiry" ||
        leafRoute === "CleaningRestorationConfirmation" ||
        leafRoute === "CleaningRestorationEnquiries" ||
        leafRoute === "CleaningRestorationEnquiryDetail" ||
        leafRoute === "CleaningRestorationPayment" ||
        leafRoute === "DocumentUpload"))
  ) {
    return false;
  }

  return true;
};

function MainLayout() {
  return (
    <NavbarScrollProvider>
      <MainLayoutContent />
    </NavbarScrollProvider>
  );
}

function MainLayoutContent() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const navigationState = useNavigationState((state) => state);
  const moduleNavigationRef = React.useRef<any>(null);
  const { activeScroll, headerHeight } = useNavbarLayout();

  const routeChain = React.useMemo(
    () => getActiveRouteChain(navigationState as unknown as RouteStateLike),
    [navigationState]
  );

  const routeChainMode = React.useMemo(() => getActiveMode(routeChain), [routeChain]);
  const requestedMode = React.useMemo(
    () => getRequestedMode(route.params),
    [route.params]
  );
  const [activeMode, setActiveMode] = React.useState<AppMode>(
    () => requestedMode ?? routeChainMode
  );

  React.useLayoutEffect(() => {
    if (requestedMode) setActiveMode(requestedMode);
  }, [requestedMode]);

  const moduleScreenListeners = React.useCallback(
    ({
      navigation: moduleNavigation,
      route: moduleRoute,
    }: {
      navigation: any;
      route: { name: keyof ModuleStackParamList };
    }) => {
      moduleNavigationRef.current = moduleNavigation;
      return {
        focus: () => setActiveMode(MODULE_MODE_BY_ROUTE[moduleRoute.name]),
      };
    },
    []
  );

  const handleModuleChange = React.useCallback((tab: TopTab) => {
    const targetByTab: Record<TopTab, keyof ModuleStackParamList> = {
      Product: "ProductModule",
      Services: "ServicesModule",
      Payments: "PaymentsModule",
      DineOut: "DineOutModule",
    };
    const target = targetByTab[tab];

    // Update chrome immediately, then switch the already-mounted child
    // navigator directly instead of round-tripping through AppStack/Home.
    setActiveMode(tab);
    if (moduleNavigationRef.current) {
      moduleNavigationRef.current.navigate(target, { moduleName: tab });
      return;
    }

    navigation.navigate("Home", {
      screen: target,
      params: { moduleName: tab },
      moduleName: tab,
    });
  }, [navigation]);
  const showNavbar = React.useMemo(() => shouldShowNavbar(routeChain), [routeChain]);
  // While typing in a Services form the tab bar (and its floating RP button)
  // gives its space to the form instead of riding on top of the keyboard.
  const keyboard = useKeyboardVisibility();
  const hideTabsForKeyboard = activeMode === "Services" && keyboard.visible;
  const showBottomTabs = React.useMemo(
    () => !hideTabsForKeyboard && shouldShowBottomTabs(activeMode, routeChain),
    [activeMode, hideTabsForKeyboard, routeChain]
  );
  // Matches the overlay height BottomTabs renders, so module screens can keep
  // their content clear of it.
  const insets = useSafeAreaInsets();
  const bottomTabsInset = showBottomTabs ? TAB_BAR_HEIGHT + Math.max(insets.bottom, 0) : 0;
  // Each module owns its own cart count — add a new entry here (and its
  // hook call above) when a future module (e.g. Health) gets its own cart.
  // Hooks are called unconditionally so this stays rules-of-hooks safe.
  const { totalQuantity: ecommerceCartCount } = useCart();
  const serviceCartCount = useServiceCartCount(activeMode === "Services");
  const moduleCartCounts: Record<AppMode, number> = {
    Product: ecommerceCartCount,
    Services: serviceCartCount,
    Payments: 0,
    DineOut: 0,
  };
  const cartCount = moduleCartCounts[activeMode];

  const activeTabKey = React.useMemo(() => {
    const leafRoute = routeChain[routeChain.length - 1];
    if (leafRoute === "Cart") return "Cart";
    if (leafRoute === "BusListingScreen") return "Search";
    if (leafRoute === "OrderHistory" || leafRoute === "BusOrdersScreen") return "History";
    if (leafRoute === "Profile") return "Profile";
    if (leafRoute === "Search" || leafRoute === "SearchScreen" || leafRoute === "ServiceSearch") return "Search";
    if (leafRoute === "TodoList") return "Notes";
    return "Home";
  }, [routeChain]);

  const navigateWithinModule = React.useCallback(
    (moduleRoute: keyof ModuleStackParamList, screen: string, params?: Record<string, unknown>) => {
      const target = params ? { screen, params } : { screen };
      if (moduleNavigationRef.current) {
        moduleNavigationRef.current.navigate(moduleRoute, target);
        return;
      }

      navigation.navigate("Home", {
        screen: moduleRoute,
        params: target,
      });
    },
    [navigation],
  );

  const handleBottomTabPress = React.useCallback(
    (tab: "Home" | "Search" | "Notes" | "Cart" | "History" | "Profile") => {
      if (activeMode === "DineOut") {
        if (tab === "History") navigateWithinModule("DineOutModule", "BusOrdersScreen");
        if (tab === "Profile") navigateWithinModule("DineOutModule", "Profile", { context: "bus" });
        if (tab === "Home" || tab === "Search") {
          navigateWithinModule("DineOutModule", "DineOutModule", {
            searchRequest: tab === "Search" ? Date.now() : undefined,
          });
        }
        return;
      }

      if (tab === "History") {
        if (activeMode === "Payments") {
          navigateWithinModule("PaymentsModule", "OrderHistory");
        }
        return;
      }

      if (tab === "Cart") {
        if (activeMode === "Services") {
          navigateWithinModule("ServicesModule", "CartScreen");
        } else if (activeMode === "Product") {
          navigateWithinModule("ProductModule", "Cart");
        } else {
          navigation.navigate("Cart");
        }
        return;
      }

      if (tab === "Profile") {
        if (activeMode === "Services") {
          navigateWithinModule("ServicesModule", "Profile");
        } else if (activeMode === "Payments") {
          navigateWithinModule("PaymentsModule", "Profile");
        } else if (activeMode === "Product") {
          navigateWithinModule("ProductModule", "Profile");
        } else {
          navigation.navigate("Profile");
        }
        return;
      }

      if (activeMode === "Payments") {
        if (tab === "Home") navigateWithinModule("PaymentsModule", "Home");
        if (tab === "Search") navigateWithinModule("PaymentsModule", "Search");
        return;
      }

      if (activeMode === "Services") {
        if (tab === "Home") navigateWithinModule("ServicesModule", "Home");
        if (tab === "Search") navigateWithinModule("ServicesModule", "ServiceSearch");
        return;
      }

      // Product (ecommerce) mode
      if (tab === "Home") {
        navigateWithinModule("ProductModule", "Home");
      }
      if (tab === "Search") {
        navigateWithinModule("ProductModule", "SearchScreen");
      }
      if (tab === "Notes") {
        navigateWithinModule("ProductModule", "TodoList");
      }
    },
    [activeMode, navigateWithinModule, navigation]
  );

  const handleCenterPress = React.useCallback(() => {
    navigation.navigate("Dashboard");
  }, [navigation]);


  return (
    <View style={styles.container}>
      <View pointerEvents="box-none" style={showNavbar ? [styles.navbarSlot, { marginBottom: activeScroll ? -headerHeight : 0 }] : styles.navbarSlotHidden}>
        <Navbar activeModule={activeMode} onModuleChange={handleModuleChange} />
      </View>
      <View style={styles.content}>
        <BottomTabsInsetContext.Provider value={bottomTabsInset}>
          <ModuleStack.Navigator
            initialRouteName="ProductModule"
            screenListeners={moduleScreenListeners}
            screenOptions={{
              headerShown: false,
              animation: "none",
              gestureEnabled: true,
              freezeOnBlur: true,
              contentStyle: { backgroundColor: "transparent" },
            }}
          >
            <ModuleStack.Screen
              name="ProductModule"
              getComponent={() => require("../modules/ecommerce/navigation/HomeStack").default}
              initialParams={{ moduleName: "Product" }}
            />
            <ModuleStack.Screen
              name="ServicesModule"
              getComponent={() => require("../modules/services/navigation/ServiceHomeStack").default}
              initialParams={{ moduleName: "Services" }}
            />
            <ModuleStack.Screen
              name="PaymentsModule"
              getComponent={() => require("../modules/bbps/navigation/BBPSHomeStack").default}
              initialParams={{ moduleName: "Payments" }}
            />
            <ModuleStack.Screen
              name="DineOutModule"
              getComponent={() => require("../modules/busbooking/navigation/BusBookingStack").default}
              initialParams={{ moduleName: "DineOut" }}
            />
          </ModuleStack.Navigator>
        </BottomTabsInsetContext.Provider>
      </View>
      {showBottomTabs ? (
        <BottomTabs
          activeMode={activeMode}
          activeTabKey={activeTabKey}
          cartCount={cartCount}
          onTabPress={handleBottomTabPress}
          onCenterPress={handleCenterPress}
        />) : null}
    </View>
  );
}

export default React.memo(MainLayout);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  navbarSlot: {
    zIndex: 1,
    display: "flex",
  },
  navbarSlotHidden: {
    display: "none",
  },
  content: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
