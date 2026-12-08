import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NavigatorScreenParams } from "@react-navigation/native";

import { useAuth } from "../modules/common/auth/context/AuthContext";
import { checkAppVersion } from "../modules/common/versionupdate/checkAppVersion";
import { AppUpdateModal } from "../modules/common/versionupdate/AppUpdateModal";
import { RewardModal } from "../modules/common/reward/RewardModal";
import { shouldOfferPermissionPrompt } from "../modules/common/notifications/pushPermission";
import { NotificationPermissionPrompt } from "../modules/common/notifications/NotificationPermissionPrompt";

// import Dashbord from "../modules/dashboard/dashboard";
import { StepTrackerProvider } from "../modules/step_counter/context/StepTrackerContext";

import MainLayout from "./MainLayout";
import SplashScreen from "../modules/common/auth/screens/SplashScreen";
import { LaunchPresentationProvider, useLaunchPresentation } from "../modules/common/cms/splash/launchPresentation";
import TermsGateScreen from "../modules/common/auth/screens/TermsGateScreen";
import LoginScreen from "../modules/common/auth/screens/LoginScreen";
import BiometricLockScreen from "../modules/common/auth/screens/BiometricLockScreen";
import OTPScreen from "../modules/common/auth/screens/OTPScreen";
import type { AuthStackParamList } from "../modules/common/auth/navigation/types";
import Dashbord from "../modules/dashboard/dashboard/dashbord";
import { useLanguagePreference } from "../i18n/LanguageContext";
import { AppLanguageScreen, FirstLanguageScreen } from "../i18n/LanguageScreens";
import { logFitnessAndroid, readPendingFitnessSetup } from "../modules/step_counter/utils/pendingFitnessSetup";
export type { AuthStackParamList };

export type AppStackParamList = {
  Dashboard: undefined;
  Home: undefined;
  Checkout: undefined;
  ProductDetails: { productId: number | string };
  Cart: undefined;
  Orders: undefined;
  MyOrder: undefined;
  WishList: undefined;
  PrivacyPolicy: undefined;
  AddressSelect: { fromCart?: boolean; manageOnly?: boolean } | undefined;
  AddAddressMap: { fromCart?: boolean; manageOnly?: boolean } | undefined;
  AddressDetails: undefined | { mode?: 'add' | 'edit'; addressId?: number; manageOnly?: boolean; initialData?: any };
  Profile: { context?: 'dashboard' } | undefined;
  AppLanguage: undefined;
  InssuranceStack: undefined;
  ServiceStack: undefined;
  RewardStack: { moduleName?: string; resumeSetup?: boolean } | undefined;
  BBPSHomeStack: undefined;
  Search: undefined;
  GlobalSearchScreen: undefined;
  TrackOrders: undefined;
  Notification: undefined;
  NotificationSettings: undefined;
  ServiceSearch: undefined;
  WalletHistory: undefined;
  HelpForm: { context?: 'dashboard' | 'ecommerce' | 'services' | 'bbps' | 'step_counter'; subject?: import('../modules/ecommerce/api/SupportApi').SupportSubject } | undefined;
  MyTickets: undefined;
  StepCount: undefined;
  TermsAndConditions: undefined;
  OrderConfirmedScreen: { order_id?: number } | undefined;
  ExploreModule: undefined;
  AIAssistant: undefined;
  TodoList: undefined;
  Chat: undefined;
  Quiz: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  App: NavigatorScreenParams<AppStackParamList> | undefined;
  TermsGate: undefined;
  PreferredLanguage: undefined;
  BiometricGate: undefined;

};

// ─── Navigators ───────────────────────────────────────────────────────────────

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();

const defaultScreenOptions = {
  headerShown: false,
  animation: "slide_from_right" as const,
  gestureEnabled: true,
  freezeOnBlur: true,
};

// ─── Auth Navigator ───────────────────────────────────────────────────────────

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={defaultScreenOptions}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="LoginOTP" component={OTPScreen} />
    </AuthStack.Navigator>
  );
}

// ─── App Navigator ────────────────────────────────────────────────────────────

function AppNavigator() {
  return (
    <StepTrackerProvider>
    <AppStack.Navigator
      id="AppStack"
      screenOptions={{
        ...defaultScreenOptions,
        contentStyle: { backgroundColor: "transparent" },
      }}
    >

      <AppStack.Screen name="Dashboard" component={Dashbord} />
      <AppStack.Screen name="AppLanguage" component={AppLanguageScreen} />
      <AppStack.Screen
        name="Quiz"
        getComponent={() => require("../modules/games/screens/QuizScreen").default}
      />
      <AppStack.Screen
        name="Home"
        component={MainLayout}
        options={{ animation: "none" }}
      />

      <AppStack.Screen
        name="Checkout"
        getComponent={() =>
          require("../modules/ecommerce/components/checkout/OrderStepUI").default
        }
      />
      <AppStack.Screen
        name="ProductDetails"
        getComponent={() =>
          require("../modules/ecommerce/screens/product_description_screen").default
        }
      />
      <AppStack.Screen
        name="Cart"
        getComponent={() =>
          require("../modules/ecommerce/screens/cartScreen").default
        }
      />
      <AppStack.Screen
        name="Orders"
        getComponent={() =>
          require("../modules/ecommerce/components/order/MyOrder").default
        }
      />
      <AppStack.Screen
        name="Profile"
        getComponent={() =>
          require("../modules/ecommerce/profile/ProfileScreen").default
        }
      />
      <AppStack.Screen
        name="InssuranceStack"
        getComponent={() =>
          require("../modules/inssurance/navigation/InssuranceStack").default
        }
      />
      <AppStack.Screen
        name="Search"
        getComponent={() =>
          require("../modules/ecommerce/screens/SearchScreen").default
        }
      />
      <AppStack.Screen
        name="ServiceSearch"
        getComponent={() =>
          require("../modules/services/component/screens/ServiceSearchScreen").default
        }
      />
      <AppStack.Screen
        name="WalletHistory"
        getComponent={() =>
          require("../modules/ecommerce/components/home/Wallet_History").default
        }
        options={{
          animation: "fade",
          presentation: "transparentModal",
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
      <AppStack.Screen
        name="ServiceStack"
        getComponent={() => require("../modules/services/navigation/ServiceHomeStack").default}
      />
      <AppStack.Screen
        name="RewardStack"
        getComponent={() => require("../modules/step_counter/navigation/RewardHomeStack").default}
      />
      <AppStack.Screen
        name="BBPSHomeStack"
        getComponent={() => require("../modules/bbps/navigation/BBPSHomeStack").default}
      />
      <AppStack.Screen
        name="HelpForm"
        getComponent={() =>
          require("../modules/ecommerce/constants/Support/HelpForm").default
        }
        initialParams={{ context: "dashboard" }}
      />
      <AppStack.Screen
        name="MyTickets"
        getComponent={() =>
          require("../modules/ecommerce/constants/Support/MyTickets").default
        }
      />
      <AppStack.Screen
        name="TermsAndConditions"
        getComponent={() =>
          require("../modules/ecommerce/profile/TermsandCondition").default
        }
      />
      <AppStack.Screen
        name="OrderConfirmedScreen"
        getComponent={() =>
          require("../modules/ecommerce/screens/OrderConfirmedScreen").default
        }
      />

      <AppStack.Screen
        name="ExploreModule"
        getComponent={() =>
          require("../modules/dashboard/explore/ExploreModule").default
        }
      />

      <AppStack.Screen
        name="AIAssistant"
        getComponent={() =>
          require("../modules/dashboard/aiassist/AIAssistantScreen").default
        }
      />

      <AppStack.Screen
        name="TodoList"
        getComponent={() =>
          require("../modules/ecommerce/profile/TodoList").default
        }
        options={{ animation: "slide_from_left" }}
      />
      <AppStack.Screen
        name="Chat"
        getComponent={() => require("../modules/chat/navigation/ChatStack").default}
        options={{ animation: "slide_from_right" }}
      />
      <AppStack.Screen
        name="MyOrder"
        getComponent={() =>
          require("../modules/ecommerce/components/order/MyOrder").default
        }
      />
      <AppStack.Screen
        name="WishList"
        getComponent={() =>
          require("../modules/ecommerce/screens/WishlistScreen").default
        }
      />
      <AppStack.Screen
        name="PrivacyPolicy"
        getComponent={() =>
          require("../modules/ecommerce/profile/PrivacyPolicy").default
        }
      />
      <AppStack.Screen
        name="AddressSelect"
        getComponent={() =>
          require("../modules/ecommerce/components/ItemCardAddress/AddressSelectScreen").default
        }
      />
      <AppStack.Screen
        name="AddAddressMap"
        getComponent={() =>
          require("../modules/ecommerce/components/ItemCardAddress/AddAddressMapScreen").default
        }
      />
      <AppStack.Screen
        name="AddressDetails"
        getComponent={() =>
          require("../modules/ecommerce/components/ItemCardAddress/NewAddressForm").default
        }
      />
      <AppStack.Screen
        name="GlobalSearchScreen"
        getComponent={() =>
          require("../modules/dashboard/dashboard/GlobalSearchScreen").default
        }
      />
      <AppStack.Screen
        name="TrackOrders"
        getComponent={() =>
          require("../modules/dashboard/globalorder/TrackOrderScreen").default
        }
      />
      <AppStack.Screen
        name="Notification"
        getComponent={() =>
          require("../modules/dashboard/notification/Notification").default
        }
      />
      <AppStack.Screen
        name="NotificationSettings"
        getComponent={() =>
          require("../modules/dashboard/notification/NotificationSettings").default
        }
      />


    </AppStack.Navigator>
    </StepTrackerProvider>
  );
}

// ─── Root Navigator ───────────────────────────────────────────────────────────
//
//  Routing logic:
//
//  isInitializing = true
//    └─ Splash  (session hydration in progress)
//
//  isAuthenticated = false
//    └─ Auth  (login / register flow)
//
//  isAuthenticated = true, termsAccepted = null
//    └─ Splash  (terms status API call in progress, triggered by login/restore)
//
//  isAuthenticated = true, termsAccepted = false
//    └─ TermsGate  (first-time acceptance; back gesture + hardware back locked)
//
//  isAuthenticated = true, termsAccepted = true
//    └─ Splash  (launch promotion resolving/visible, bounded; see launchPresentation)
//    └─ App  (normal app flow)

type VersionModalState = {
  visible: boolean;
  forceUpdate: boolean;
  maintenance: boolean;
  updateUrl: string;
};

const MODAL_HIDDEN: VersionModalState = {
  visible: false,
  forceUpdate: false,
  maintenance: false,
  updateUrl: "",
};

// // Temporary local-development switch. This skips the startup login screen and
// // opens the app in guest mode without pretending that an auth token exists.
// const BYPASS_LOGIN_SCREEN = true;

export default function RootNavigator() {
  const { user, accessToken, isAuthenticated, isInitializing, termsAccepted, firstLoginReward, markFirstLoginRewardShown } = useAuth();
  const { preferenceReady, needsLanguageChoice } = useLanguagePreference();
  const [versionModal, setVersionModal] = useState<VersionModalState>(MODAL_HIDDEN);
  const [biometricCleared, setBiometricCleared] = useState(false);
  const restoreAccount = Platform.OS === "android" && isAuthenticated && preferenceReady && !needsLanguageChoice && termsAccepted === true
    ? user?.user_id ?? null : null;
  const [fitnessRestore, setFitnessRestore] = useState<{ account: number; pending: boolean }>();
  const checkingFitnessRestore = restoreAccount !== null && fitnessRestore?.account !== restoreAccount;
  const resumeFitness = restoreAccount !== null && fitnessRestore?.account === restoreAccount && fitnessRestore.pending;

  useEffect(() => {
    if (restoreAccount === null) {
      setFitnessRestore(undefined);
      return;
    }
    let active = true;
    readPendingFitnessSetup(restoreAccount)
      .catch(() => {
        logFitnessAndroid('PENDING_SETUP_READ_FAILED');
        return false;
      })
      .then(pending => {
        if (!active) return;
        if (pending) logFitnessAndroid('PENDING_SETUP_RESTORED');
        setFitnessRestore({ account: restoreAccount, pending });
      });
    return () => { active = false; };
  }, [restoreAccount]);

  useEffect(() => {
    let mounted = true;

    const checkVersion = async () => {
      const result = await checkAppVersion();

      if (!mounted || !result.success) return;

      if (result.maintenance || result.updateAvailable) {
        setVersionModal({
          visible: true,
          maintenance: result.maintenance,
          forceUpdate: result.forceUpdate,
          updateUrl: result.updateUrl,
        });
      }
    };

    checkVersion();

    return () => {
      mounted = false;
    };
  }, []);

  // Show Splash while: (a) session is hydrating, OR (b) authenticated but
  // terms status API call hasn't resolved yet (termsAccepted is still null).
  const isCheckingTerms = isAuthenticated && termsAccepted === null;
  // const isCheckingTerms =
  //   !BYPASS_LOGIN_SCREEN && isAuthenticated && termsAccepted === null;
  const showSplash = isInitializing || isCheckingTerms || !preferenceReady || checkingFitnessRestore;
  const canEnterApp = isAuthenticated && termsAccepted === true && !needsLanguageChoice;
  // const showMainApp = isAuthenticated || BYPASS_LOGIN_SCREEN;

  // CMS launch promotion: when the user is about to enter the app, the Splash
  // route is held while the campaign resolves and is shown inside it, so the
  // dashboard never mounts underneath it. Login and terms are never delayed.
  const launch = useLaunchPresentation({
    isInitializing,
    hasSession: Boolean(accessToken),
    destination: showSplash || (isAuthenticated && termsAccepted && needsLanguageChoice)
      ? "pending"
      : canEnterApp ? "app" : "other",
    userId: user?.user_id ?? null,
    interrupted: versionModal.visible || resumeFitness,
  });
  const showLaunch = showSplash || launch.holding;

  // Only surface the first-login reward popup once the user has actually
  // reached the authenticated app (past Splash/TermsGate/biometric lock),
  // so it doesn't stack on top of those gates.
  const showRewardModal =
    !showLaunch && biometricCleared && canEnterApp && firstLoginReward !== null;

  // Explain notifications only once the user is inside the app, never over
  // Splash/Terms/biometric gates, the first-login reward or an update notice.
  const canPromptForNotifications =
    !showLaunch && biometricCleared && canEnterApp &&
    firstLoginReward === null && !versionModal.visible;
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  useEffect(() => {
    if (!canPromptForNotifications) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      shouldOfferPermissionPrompt()
        .then(offer => { if (!cancelled && offer) setShowPermissionPrompt(true); })
        .catch(() => undefined);
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [canPromptForNotifications]);

  const navigator = showLaunch ? (
    <RootStack.Navigator screenOptions={defaultScreenOptions}>
      <RootStack.Screen name="Splash" component={SplashScreen} />
    </RootStack.Navigator>
  ) : (
    <RootStack.Navigator screenOptions={defaultScreenOptions}>
      {/* {showMainApp ? (
        BYPASS_LOGIN_SCREEN || termsAccepted ? ( */}
         {isAuthenticated ? (
        termsAccepted ? needsLanguageChoice ? (
          <RootStack.Screen
            name="PreferredLanguage"
            component={FirstLanguageScreen}
            options={{ gestureEnabled: false }}
          />
        ) : (
          // ── Normal app — terms already accepted ─────────────────
          <RootStack.Screen
            name="App"
            component={AppNavigator}
            initialParams={resumeFitness ? { screen: 'RewardStack', params: { resumeSetup: true }, initial: false } : undefined}
          />
        ) : (
          // ── Terms gate — must accept before entering app ─────────
          // gestureEnabled: false prevents swipe-back.
          // BackHandler in TermsGateScreen prevents hardware back.
          <RootStack.Screen
            name="TermsGate"
            component={TermsGateScreen}
            options={{
              gestureEnabled: false,
              animation: "fade",
            }}
          />
        )
      ) : (
        // ── Auth flow ─────────────────────────────────────────────
        <RootStack.Screen
          name="Auth"
          component={AuthNavigator}
        />
      )}
    </RootStack.Navigator>
  );

  return (
    <>
      <LaunchPresentationProvider value={launch}>{navigator}</LaunchPresentationProvider>
      <BiometricLockScreen
        // The biometric gate protects an existing authenticated session. Showing
        // it over the logged-out auth stack can leave users on its dark modal
        // while the native biometric availability check is still pending.
        visible={!showLaunch && isAuthenticated && !biometricCleared}
        onSuccess={() => setBiometricCleared(true)}
        onUseFallback={() => setBiometricCleared(true)}
      />
      <AppUpdateModal
        visible={versionModal.visible}
        forceUpdate={versionModal.forceUpdate}
        maintenance={versionModal.maintenance}
        updateUrl={versionModal.updateUrl}
        onLater={() => setVersionModal(MODAL_HIDDEN)}
      />
      <RewardModal
        visible={showRewardModal}
        points={firstLoginReward ?? 0}
        onClose={markFirstLoginRewardShown}
      />
      <NotificationPermissionPrompt
        visible={showPermissionPrompt && canPromptForNotifications}
        onDone={() => setShowPermissionPrompt(false)}
      />
    </>
  );
}
