import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import api from '../../common/auth/api/axios';
import { useAuth } from '../../common/auth/context/AuthContext';
import { normalizeLocalCmsImageUrl } from '../../../config/apiConfig';
import { useAppTheme } from '../../../theme/ThemeContext';
import { fs, rs } from '../../../utils/responsive';
import { useStepTracker } from '../../step_counter/component/StepCode/useStepTracker';
import {
  fetchDashboard,
  fetchTodaySummary,
} from '../../step_counter/api/DashboardAPI';
import { fitnessQueryKeys } from '../../step_counter/api/fitnessQueryKeys';
import { fetchWalletBalance } from '../../ecommerce/api/WalleteAPI';
import { useChatUnreadCount } from '../../chat/hooks/useChatUnreadCount';
import StatusTray from '../../status/components/StatusTray';
import GamesDrawer from '../../games/components/GamesDrawer';
import { getNotificationBadge } from '../notification/NotificationAPI';
import DashboardHeader from '../header/DashboardHeader';
import RadialTargetGauge from './RadialTargetGauge';
import FitnessMetricGrid from './FitnessMetricGrid';
import { moduleContentQueryOptions } from '../../common/cms/useModuleContent';
import { resolveSplashAction } from '../../common/cms/splash/splashNavigation';
import SlideToExplore from './SlideToExplore';
import DashboardCoachTour from './DashboardCoachTour';
import { useDashboardCoachTour } from './useDashboardCoachTour';
import HighlightsSection from '../birthday/HighlightsSection';
import EmployeeAds from '../../ads/EmployeeAds';
import { EMPLOYEE_OFFERS_QUERY_ROOT } from '../../ads/queryKeys';
import type { HighlightItem } from '../birthday/types';
import {
  computeDashboardFitnessMetrics,
  DEFAULT_GOAL_STEPS,
} from './fitnessMetrics';

// Highlights (birthdays, HR announcements). Empty until the backend feed is connected;
// the block hides itself while this list is empty.
const HIGHLIGHTS: HighlightItem[] = [];

const DASHBOARD_HEADER_CACHE_TTL_MS = 10 * 60 * 1000;
const STEP_REFRESH_INTERVAL_MS = 30 * 1000;

type DashboardHeaderCache = {
  userId: number | string | undefined;
  userName: string;
  userImage: string | null;
  companyLogo: string | null;
  stepGoal: number;
  userSteps: number;
  heartRate: number | null;
  fetchedAt: number;
};

let dashboardHeaderCache: DashboardHeaderCache | null = null;

function Dashbord() {
  const { isDark } = useAppTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const { isAuthenticated, user, firstLoginReward } = useAuth();
  const { totalSteps, steps, refreshSteps } = useStepTracker();
  const chatUnreadCount = useChatUnreadCount(isAuthenticated);

  const matchingCache =
    dashboardHeaderCache &&
    dashboardHeaderCache.userId === user?.user_id &&
    Date.now() - dashboardHeaderCache.fetchedAt < DASHBOARD_HEADER_CACHE_TTL_MS
      ? dashboardHeaderCache
      : null;

  const [headerUserName, setHeaderUserName] = useState<string>(
    () => matchingCache?.userName ?? user?.name ?? 'User',
  );
  const [headerUserImage, setHeaderUserImage] = useState<string | null>(
    () => matchingCache?.userImage ?? null,
  );
  const [headerCompanyLogo, setHeaderCompanyLogo] = useState<string | null>(
    () => matchingCache?.companyLogo ?? null,
  );
  const [stepGoal, setStepGoal] = useState<number>(() => {
    if (matchingCache?.stepGoal) return matchingCache.stepGoal;
    const initialGoal = Number((user as any)?.steps?.goal_steps);
    return Number.isFinite(initialGoal) && initialGoal > 0 ? initialGoal : DEFAULT_GOAL_STEPS;
  });
  const [userSteps, setUserSteps] = useState<number>(() => {
    if (matchingCache?.userSteps) return matchingCache.userSteps;
    const initialSteps = Number((user as any)?.steps?.steps);
    return Number.isFinite(initialSteps) && initialSteps > 0 ? Math.round(initialSteps) : 0;
  });
  const [heartRate, setHeartRate] = useState<number | null>(
    () => matchingCache?.heartRate ?? null,
  );
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSlidingExplore, setIsSlidingExplore] = useState(false);
  const [sliderResetKey, setSliderResetKey] = useState(0);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const { data: dashboardContent, refetch: refreshContent } = useQuery({
    ...moduleContentQueryOptions('mobile_dashboard'),
    enabled: isScreenFocused,
  });
  const slider = dashboardContent?.bottom_slider;
  const [overlaySize, setOverlaySize] = useState({ width: 0, height: 0 });

  const rootContainerRef = useRef<View | null>(null);
  const scrollViewRef = useRef<ScrollView | null>(null);
  const scrollOffsetRef = useRef(0);
  const profileRef = useRef<View | null>(null);
  const pointsPillRef = useRef<View | null>(null);
  const bellRef = useRef<View | null>(null);
  const statusTrayRef = useRef<View | null>(null);
  const gaugeRef = useRef<View | null>(null);
  const metricsGridRef = useRef<View | null>(null);
  const gamesHandleRef = useRef<View | null>(null);
  const chatButtonRef = useRef<View | null>(null);
  const slideToExploreRef = useRef<View | null>(null);

  const coachTargetRefs = useMemo(
    () => ({
      profile: profileRef,
      pointsPill: pointsPillRef,
      notifications: bellRef,
      statusTray: statusTrayRef,
      gauge: gaugeRef,
      metricsGrid: metricsGridRef,
      gamesHandle: gamesHandleRef,
      chatButton: chatButtonRef,
      slideToExplore: slideToExploreRef,
    }),
    [],
  );

  const coachTour = useDashboardCoachTour({
    enabled:
      isAuthenticated &&
      isScreenFocused &&
      typeof firstLoginReward !== 'number',
    isAuthenticated,
    userId: user?.user_id,
    rootRef: rootContainerRef,
    scrollViewRef,
    scrollOffsetRef,
    overlayWidth: overlaySize.width || windowWidth,
    overlayHeight: overlaySize.height || windowHeight,
    topSafeInset: insets.top,
    bottomSafeInset: insets.bottom,
    targetRefs: coachTargetRefs,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      dashboardHeaderCache = null;
      setHeaderUserName('User');
      setHeaderUserImage(null);
      setHeaderCompanyLogo(null);
      setStepGoal(DEFAULT_GOAL_STEPS);
      setUserSteps(0);
      setHeartRate(null);
      return;
    }

    if (dashboardHeaderCache && dashboardHeaderCache.userId !== user?.user_id) {
      dashboardHeaderCache = null;
      setHeaderUserName(user?.name ?? 'User');
      setHeaderUserImage(null);
      setHeaderCompanyLogo(null);
      setUserSteps(0);
      setHeartRate(null);
    }
  }, [isAuthenticated, user?.name, user?.user_id]);

  const { data: notificationBadge, refetch: refetchNotificationBadge } = useQuery({
    queryKey: ['notification', 'badge', user?.user_id],
    queryFn: getNotificationBadge,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const unreadNotifications = notificationBadge?.success
    ? Number(notificationBadge.count || 0)
    : 0;

  const { data: walletBalanceResponse, refetch: refetchWalletBalance } = useQuery({
    queryKey: ['dashboard', 'header-wallet-balance', user?.user_id],
    queryFn: fetchWalletBalance,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { data: todaySummaryResponse, refetch: refetchTodaySummary } = useQuery({
    queryKey: fitnessQueryKeys.todaySummary(),
    queryFn: fetchTodaySummary,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { data: dashboardOverviewResponse, refetch: refetchDashboardOverview } = useQuery({
    queryKey: fitnessQueryKeys.dashboard(),
    queryFn: fetchDashboard,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const rewardPoints = Number(walletBalanceResponse?.data?.balance ?? 0);

  const loadHeaderInfo = useCallback(async (force = false) => {
    if (!isAuthenticated) return;

    if (
      !force &&
      dashboardHeaderCache &&
      dashboardHeaderCache.userId === user?.user_id &&
      Date.now() - dashboardHeaderCache.fetchedAt < DASHBOARD_HEADER_CACHE_TTL_MS
    ) {
      setHeaderUserName(dashboardHeaderCache.userName);
      setHeaderUserImage(dashboardHeaderCache.userImage);
      setHeaderCompanyLogo(dashboardHeaderCache.companyLogo);
      setStepGoal(dashboardHeaderCache.stepGoal);
      setUserSteps(dashboardHeaderCache.userSteps);
      setHeartRate(dashboardHeaderCache.heartRate);
      return;
    }

    try {
      const userRes = await api.get<{ success: boolean; data: any }>('/v1/auth/user-info');
      if (!userRes.data?.success) return;

      const d = userRes.data.data ?? {};
      const nextUserName = String(d.name || user?.name || 'User').trim() || 'User';
      const nextUserImage = normalizeLocalCmsImageUrl(d.userImage);
      const nextCompanyLogo = normalizeLocalCmsImageUrl(d.company?.logo);
      const apiStepGoal = Number(d.steps?.goal_steps);
      const nextStepGoal =
        Number.isFinite(apiStepGoal) && apiStepGoal > 0 ? Math.round(apiStepGoal) : DEFAULT_GOAL_STEPS;
      const apiUserSteps = Number(d.steps?.steps);
      const nextUserSteps =
        Number.isFinite(apiUserSteps) && apiUserSteps > 0 ? Math.round(apiUserSteps) : 0;
      const rawHeartRate = Number(d.health?.heart_rate ?? d.heart_rate);
      const nextHeartRate =
        Number.isFinite(rawHeartRate) && rawHeartRate > 0 ? Math.round(rawHeartRate) : null;

      setHeaderUserName((prev) => (prev === nextUserName ? prev : nextUserName));
      setHeaderUserImage((prev) => (prev === nextUserImage ? prev : nextUserImage));
      setHeaderCompanyLogo((prev) => (prev === nextCompanyLogo ? prev : nextCompanyLogo));
      setStepGoal((prev) => (prev === nextStepGoal ? prev : nextStepGoal));
      setUserSteps((prev) => (prev === nextUserSteps ? prev : nextUserSteps));
      setHeartRate((prev) => (prev === nextHeartRate ? prev : nextHeartRate));

      dashboardHeaderCache = {
        userId: user?.user_id,
        userName: nextUserName,
        userImage: nextUserImage,
        companyLogo: nextCompanyLogo,
        stepGoal: nextStepGoal,
        userSteps: nextUserSteps,
        heartRate: nextHeartRate,
        fetchedAt: Date.now(),
      };
    } catch {
      // Keep cached/fallback user values when network is temporarily unavailable.
    }
  }, [isAuthenticated, user?.name, user?.user_id]);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      void refreshContent({ cancelRefetch: false });
      loadHeaderInfo();
      setSliderResetKey((k) => k + 1);
      setIsSlidingExplore(false);

      Promise.resolve(refreshSteps()).catch(() => {});
      if (isAuthenticated) {
        refetchTodaySummary();
        refetchDashboardOverview();
      }

      const pollTimer = setInterval(() => {
        Promise.resolve(refreshSteps()).catch(() => {});
      }, STEP_REFRESH_INTERVAL_MS);

      return () => {
        setIsScreenFocused(false);
        clearInterval(pollTimer);
      };
    }, [
      isAuthenticated,
      loadHeaderInfo,
      refreshContent,
      refetchDashboardOverview,
      refetchTodaySummary,
      refreshSteps,
    ]),
  );

  // Warm secondary module bundles shortly after first dashboard paint so
  // exploring modules stays responsive.
  useEffect(() => {
    const ecommerceWarmupTimer = setTimeout(() => {
      require('../../ecommerce/navigation/HomeStack');
      require('../../ecommerce/screens/homescreen');

      const { prefetchCategoriesSection } = require('../../ecommerce/components/home/categories_section');
      const { prefetchBestSellerSection } = require('../../ecommerce/components/Promotion/BestSeller');
      const { prefetchTopRatedSection } = require('../../ecommerce/components/Promotion/TopRated');

      Promise.allSettled([
        prefetchCategoriesSection(),
        prefetchBestSellerSection(),
        prefetchTopRatedSection(),
      ]).catch(() => {
        // Navigation remains available even if background warmup fails.
      });
    }, 350);

    const remainingModulesWarmupTimer = setTimeout(() => {
      require('../../services/navigation/ServiceHomeStack');
      require('../../services/component/screens/HomeScreen');
      require('../../bbps/navigation/BBPSHomeStack');
      require('../../bbps/screen/HomePage');
      Promise.allSettled([
        require('../../services/component/home/ServicesHome').prefetchServiceCategories(),
        require('../../bbps/component/home/ReachargeBill').prefetchBillCategories(),
      ]).catch(() => {
        // Ignore warmup failures.
      });
      require('../../step_counter/navigation/RewardHomeStack');
      require('../../step_counter/component/fitness/StepWelcome');
      require('../../ecommerce/constants/ComingSoon');
    }, 900);

    return () => {
      clearTimeout(ecommerceWarmupTimer);
      clearTimeout(remainingModulesWarmupTimer);
    };
  }, []);

  const todaySummary = todaySummaryResponse?.success
    ? todaySummaryResponse.data
    : undefined;
  const dashboardOverview = dashboardOverviewResponse?.success
    ? dashboardOverviewResponse.data
    : undefined;

  const {
    currentSteps,
    targetSteps,
    progressPercent,
    calories,
    goalCalories,
    activeMinutes,
    goalActiveMinutes,
  } = useMemo(
    () =>
      computeDashboardFitnessMetrics({
        liveSteps: steps || totalSteps,
        todaySummary,
        dashboardOverview,
        userInfoGoalSteps: stepGoal,
        userInfoSteps: userSteps,
      }),
    [dashboardOverview, stepGoal, steps, todaySummary, totalSteps, userSteps],
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        refreshSteps(),
        loadHeaderInfo(true),
        refreshContent(),
        isAuthenticated ? refetchTodaySummary() : Promise.resolve(),
        isAuthenticated ? refetchDashboardOverview() : Promise.resolve(),
        isAuthenticated ? refetchWalletBalance() : Promise.resolve(),
        isAuthenticated ? refetchNotificationBadge() : Promise.resolve(),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_OFFERS_QUERY_ROOT }),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [
    isAuthenticated,
    loadHeaderInfo,
    queryClient,
    refetchDashboardOverview,
    refetchNotificationBadge,
    refetchTodaySummary,
    refetchWalletBalance,
    refreshContent,
    refreshSteps,
  ]);

  const gaugeSize = useMemo(
    () => Math.max(rs(188), Math.min(rs(232), Math.round(windowHeight * 0.27))),
    [windowHeight],
  );

  const handleOpenProfile = useCallback(() => {
    navigation.navigate('Profile', { context: 'dashboard' });
  }, [navigation]);

  const handleOpenNotifications = useCallback(() => {
    navigation.navigate('Notification');
  }, [navigation]);

  const handleOpenWallet = useCallback(() => {
    navigation.navigate('WalletHistory');
  }, [navigation]);

  const handleOpenChat = useCallback(() => {
    navigation.navigate('Chat');
  }, [navigation]);

  const handleOpenStepTracker = useCallback(() => {
    navigation.navigate('RewardStack');
  }, [navigation]);

  const handleOpenHealth = useCallback(() => {
    navigation.navigate('HealthStack', { screen: 'Home' });
  }, [navigation]);

  const handleSlideToExplore = useCallback(() => {
    const action = slider && resolveSplashAction({
      ...slider,
      navigation: slider.navigation ?? null,
      link: slider.redirect_link,
    });
    if (action?.kind === 'route') {
      navigation.navigate(action.route, action.params);
    } else if (action?.kind === 'external') {
      Linking.openURL(action.url).catch(() => navigation.navigate('ExploreModule'));
    } else {
      navigation.navigate('ExploreModule');
    }
  }, [navigation, slider]);

  const rootBg = isDark ? '#000000' : '#FFFFFF';
  const chatCircleBg = '#FFFFFF';
  const chatCircleBorder = isDark ? '#FFFFFF' : '#E5E5E5';
  const sliderWidth = useMemo(
    () => Math.min(Math.max(rs(196), windowWidth - rs(118)), rs(260)),
    [windowWidth],
  );

  return (
    <View
      ref={rootContainerRef}
      collapsable={false}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setOverlaySize((prev) =>
            Math.abs(prev.width - width) > 1 || Math.abs(prev.height - height) > 1
              ? { width, height }
              : prev,
          );
        }
      }}
      style={[styles.root, { backgroundColor: rootBg }]}
    >
      <StatusBar
        barStyle={coachTour.visible || isDark ? 'light-content' : 'dark-content'}
        backgroundColor={coachTour.visible ? '#080C1A' : dashboardContent?.navbar_background?.image_url ? '#FFEFDE' : rootBg}
      />

      <DashboardHeader
        background={dashboardContent?.navbar_background}
        userName={headerUserName}
        userImageUri={headerUserImage}
        companyLogoUri={headerCompanyLogo}
        rewardPoints={rewardPoints}
        unreadNotifications={unreadNotifications}
        profileRef={profileRef}
        pointsPillRef={pointsPillRef}
        bellRef={bellRef}
        onProfilePress={handleOpenProfile}
        onPointsPress={handleOpenWallet}
        onNotificationPress={handleOpenNotifications}
      />

      <ScrollView
        ref={scrollViewRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 12) + rs(30) },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isSlidingExplore}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
        }}
        bounces
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#FFFFFF' : '#171717'}
            colors={['#171717']}
          />
        }
      >
        <View
          ref={statusTrayRef}
          collapsable={false}
          style={styles.topSection}
        >
          <StatusTray variant="minimal" />
        </View>

        <HighlightsSection items={HIGHLIGHTS} />

        {!coachTour.visible && <EmployeeAds placement="home" viewportRef={scrollViewRef} />}

        <View style={styles.gaugeSection}>
          <View ref={gaugeRef} collapsable={false}>
            <RadialTargetGauge
              percent={progressPercent}
              size={gaugeSize}
              onPress={handleOpenStepTracker}
            />
          </View>
        </View>

        <View
          ref={metricsGridRef}
          collapsable={false}
          style={styles.gridSection}
        >
          <FitnessMetricGrid
            steps={currentSteps}
            goalSteps={targetSteps}
            calories={calories}
            goalCalories={goalCalories}
            activeMinutes={activeMinutes}
            goalActiveMinutes={goalActiveMinutes}
            heartRate={heartRate}
            onStepsPress={handleOpenStepTracker}
            onCaloriesPress={handleOpenStepTracker}
            onActiveTimePress={handleOpenStepTracker}
            onHeartBeatPress={handleOpenHealth}
          />
        </View>

        <View style={styles.sliderSection}>
          <View style={styles.bottomActionRow}>
            <View
              ref={chatButtonRef}
              collapsable={false}
              style={styles.chatButtonWrap}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleOpenChat}
                accessibilityRole="button"
                accessibilityLabel={
                  chatUnreadCount > 0 ? `Chats, ${chatUnreadCount} unread` : 'Chats'
                }
              >
                <View
                  style={[
                    styles.chatCircle,
                    {
                      backgroundColor: chatCircleBg,
                      borderColor: chatCircleBorder,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="message-processing"
                    size={rs(27)}
                    color="#111111"
                  />
                  {chatUnreadCount > 0 && (
                    <View style={[styles.chatBadge, { borderColor: rootBg }]}>
                      <Text style={styles.chatBadgeText}>
                        {chatUnreadCount > 9 ? '9+' : chatUnreadCount}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.sliderSlot}>
              <View ref={slideToExploreRef} collapsable={false}>
                <SlideToExplore
                  imageUrl={slider?.image_url}
                  label={slider?.cta_text?.trim() || undefined}
                  textColor={slider?.text_color}
                  onComplete={handleSlideToExplore}
                  onSlidingChange={setIsSlidingExplore}
                  resetKey={sliderResetKey}
                  maxWidth={sliderWidth}
                />
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <GamesDrawer handleRef={gamesHandleRef} />

      <DashboardCoachTour
        visible={coachTour.visible}
        steps={coachTour.steps}
        stepIndex={coachTour.stepIndex}
        targetRect={coachTour.targetRect}
        containerWidth={overlaySize.width || windowWidth}
        containerHeight={overlaySize.height || windowHeight}
        onNext={coachTour.nextStep}
        onBack={coachTour.prevStep}
        onSkip={coachTour.skipTour}
        onDone={coachTour.doneTour}
      />
    </View>
  );
}

export default Dashbord;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingTop: rs(10),
  },
  topSection: {
    marginBottom: rs(6),
  },
  gaugeSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: rs(6),
    paddingBottom: rs(14),
  },
  gridSection: {
    marginTop: rs(12),
    paddingTop: rs(6),
    paddingBottom: rs(8),
  },
  sliderSection: {
    marginTop: 'auto',
    paddingTop: rs(18),
    paddingHorizontal: rs(16),
    paddingBottom: rs(8),
  },
  bottomActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
  },
  chatButtonWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chatCircle: {
    width: rs(52),
    height: rs(52),
    borderRadius: rs(26),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  chatBadge: {
    position: 'absolute',
    top: -rs(2),
    right: -rs(2),
    minWidth: rs(18),
    height: rs(18),
    borderRadius: rs(9),
    paddingHorizontal: rs(4),
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatBadgeText: {
    color: '#FFFFFF',
    fontSize: fs(9.5),
    fontWeight: '800',
  },
  sliderSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
