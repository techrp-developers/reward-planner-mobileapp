import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DASHBOARD_COACH_STEPS,
  computeCoachLayout,
  getDashboardTourStorageKey,
  hasSeenDashboardTour,
  markDashboardTourSeen,
  requestDashboardTourReplay,
  resetDashboardTour,
} from '../src/modules/dashboard/dashboard/dashboardCoachSteps';
import DashboardCoachTour from '../src/modules/dashboard/dashboard/DashboardCoachTour';
import Dashbord from '../src/modules/dashboard/dashboard/dashbord';

jest.mock('../src/navigation/navigationRef', () => ({}));
const mockCmsGet = jest.fn().mockResolvedValue({
  data: { success: true, data: { content: { mobile_dashboard: {} } } },
});
jest.mock('../src/config/cmsApiClient', () => ({ cmsApi: { get: (...args: unknown[]) => mockCmsGet(...args) } }));

const mockNavigate = jest.fn();
const mockRefreshSteps = jest.fn(() => Promise.resolve());

jest.mock('@react-navigation/native', () => {
  const ReactActual = require('react');
  return {
    useNavigation: () => ({ navigate: mockNavigate }),
    useFocusEffect: (cb: () => void | (() => void)) => {
      ReactActual.useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 16, left: 0 }),
}));

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../src/modules/ads/EmployeeAds', () => 'EmployeeAds');
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-video', () => 'Video');
jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Circle: View,
    Defs: View,
    Ellipse: View,
    G: View,
    Line: View,
    LinearGradient: View,
    Path: View,
    Polygon: View,
    RadialGradient: View,
    Rect: View,
    Stop: View,
  };
});

jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: false,
    theme: { background: '#FFFFFF', text: '#111827' },
  }),
}));

jest.mock('../src/modules/common/auth/context/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    firstLoginReward: null,
    user: { user_id: 77, name: 'Priya Nair', steps: { steps: 2100, goal_steps: 5000 } },
  }),
}));

jest.mock('react-native-device-info', () => ({}));
jest.mock('react-native-health-connect', () => ({}));
jest.mock('../src/config/apiConfig', () => ({
  normalizeLocalCmsImageUrl: (url?: string | null) => url ?? null,
}));

jest.mock('../src/modules/common/auth/api/axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(() =>
      Promise.resolve({
        data: { success: true, data: { name: 'Priya Nair', steps: { steps: 2100, goal_steps: 5000 } } },
      }),
    ),
  },
}));

jest.mock('../src/modules/step_counter/component/StepCode/useStepTracker', () => ({
  useStepTracker: () => ({ steps: 2100, totalSteps: 2100, refreshSteps: mockRefreshSteps }),
}));

jest.mock('../src/modules/step_counter/api/DashboardAPI', () => ({
  fetchTodaySummary: jest.fn(() =>
    Promise.resolve({
      success: true,
      data: { steps: 2100, goal_steps: 5000, progress_percent: 42, calories: 84, active_minutes: 2 },
    }),
  ),
  fetchDashboard: jest.fn(() =>
    Promise.resolve({ success: true, data: { today_steps: 2100, goal_steps: 5000 } }),
  ),
}));

jest.mock('../src/modules/ecommerce/api/WalleteAPI', () => ({
  fetchWalletBalance: jest.fn(() => Promise.resolve({ data: { balance: 950 } })),
}));
jest.mock('../src/modules/chat/hooks/useChatUnreadCount', () => ({
  useChatUnreadCount: () => 2,
}));
jest.mock('../src/modules/dashboard/notification/NotificationAPI', () => ({
  getNotificationBadge: jest.fn(() => Promise.resolve({ success: true, count: 1 })),
}));

jest.mock('../src/modules/status/components/StatusTray', () => 'StatusTray');
jest.mock('../src/modules/games/components/GamesDrawer', () => 'GamesDrawer');
jest.mock('../src/modules/dashboard/header/DashboardHeader', () => 'DashboardHeader');
jest.mock('../src/modules/dashboard/dashboard/SlideToExplore', () => 'SlideToExplore');

jest.mock('../src/modules/ecommerce/navigation/HomeStack', () => ({}));
jest.mock('../src/modules/ecommerce/screens/homescreen', () => ({}));
jest.mock('../src/modules/ecommerce/components/home/categories_section', () => ({
  prefetchCategoriesSection: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/modules/ecommerce/components/Promotion/BestSeller', () => ({
  prefetchBestSellerSection: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/modules/ecommerce/components/Promotion/TopRated', () => ({
  prefetchTopRatedSection: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/modules/services/navigation/ServiceHomeStack', () => ({}));
jest.mock('../src/modules/services/component/screens/HomeScreen', () => ({}));
jest.mock('../src/modules/services/component/home/ServicesHome', () => ({
  prefetchServiceCategories: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/modules/bbps/navigation/BBPSHomeStack', () => ({}));
jest.mock('../src/modules/bbps/screen/HomePage', () => ({}));
jest.mock('../src/modules/bbps/component/home/ReachargeBill', () => ({
  prefetchBillCategories: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/modules/step_counter/navigation/RewardHomeStack', () => ({}));
jest.mock('../src/modules/step_counter/component/fitness/StepWelcome', () => ({}));
jest.mock('../src/modules/ecommerce/constants/ComingSoon', () => ({}));

function collectText(node: TestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  node.findAll(() => true).forEach((el) => {
    el.children.forEach((child) => {
      if (typeof child === 'string' || typeof child === 'number') {
        parts.push(String(child));
      }
    });
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

describe('computeCoachLayout', () => {
  it('places compact card below top points pill and points arrow upward cleanly', () => {
    const layout = computeCoachLayout({
      target: { x: 200, y: 40, width: 138, height: 40 },
      windowWidth: 390,
      windowHeight: 800,
      topInset: 24,
      bottomInset: 16,
      estimatedCardHeight: 128,
      shape: 'pill',
      spotlightPad: 5,
    });

    expect(layout.placement).toBe('below');
    expect(layout.charRect.height).toBeGreaterThan(layout.cloudRect.height);
    expect(layout.cloudRect.width).toBeLessThanOrEqual(148);
    expect(layout.spotlight).not.toBeNull();
    expect(layout.spotlight!.y).toBe(35);
    expect(layout.spotlight!.rx).toBe(layout.spotlight!.height / 2);
    expect(layout.arrow).not.toBeNull();
    expect(layout.arrow!.tipY).toBeLessThan(layout.arrow!.startY);
    expect(layout.arrow!.dirY).toBeLessThan(0);
    expect(layout.cardTop).toBeGreaterThan(layout.spotlight!.y + layout.spotlight!.height);
  });

  it('places card above bottom SlideToExplore and points arrow downward', () => {
    const layout = computeCoachLayout({
      target: { x: 98, y: 710, width: 256, height: 56 },
      windowWidth: 390,
      windowHeight: 800,
      topInset: 24,
      bottomInset: 16,
      estimatedCardHeight: 128,
      shape: 'pill',
      spotlightPad: 6,
    });

    expect(layout.placement).toBe('above');
    expect(layout.arrow).not.toBeNull();
    expect(layout.arrow!.tipY).toBeGreaterThan(layout.arrow!.startY);
    expect(layout.arrow!.dirY).toBeGreaterThan(0);
    expect(layout.cardTop + 128).toBeLessThan(layout.spotlight!.y);
  });

  it('uses circular spotlight radius for RadialTargetGauge and bell, and curves toward right-edge Games handle', () => {
    const gaugeLayout = computeCoachLayout({
      target: { x: 85, y: 200, width: 220, height: 220 },
      windowWidth: 390,
      windowHeight: 800,
      topInset: 24,
      bottomInset: 16,
      estimatedCardHeight: 128,
      shape: 'circle',
      spotlightPad: 6,
    });
    expect(gaugeLayout.spotlight!.rx).toBe(gaugeLayout.spotlight!.width / 2);

    const bellLayout = computeCoachLayout({
      target: { x: 338, y: 40, width: 38, height: 38 },
      windowWidth: 390,
      windowHeight: 800,
      topInset: 24,
      bottomInset: 16,
      estimatedCardHeight: 128,
      shape: 'circle',
      spotlightPad: 5,
    });
    expect(bellLayout.arrow).not.toBeNull();
    expect(bellLayout.arrow!.tipX).toBeCloseTo(357, 0);

    const gamesLayout = computeCoachLayout({
      target: { x: 346, y: 344, width: 44, height: 92 },
      windowWidth: 390,
      windowHeight: 800,
      topInset: 24,
      bottomInset: 16,
      estimatedCardHeight: 128,
      shape: 'rounded',
      spotlightPad: 5,
    });
    expect(gamesLayout.arrow).not.toBeNull();
    expect(gamesLayout.arrow!.tipX).toBeGreaterThan(gamesLayout.arrow!.startX);
  });

  it('falls back cleanly to centered card when target rect is unavailable', () => {
    const fallback = computeCoachLayout({
      target: null,
      windowWidth: 390,
      windowHeight: 800,
      topInset: 24,
      bottomInset: 16,
      estimatedCardHeight: 128,
      shape: 'rounded',
    });

    expect(fallback.placement).toBe('center');
    expect(fallback.spotlight).toBeNull();
    expect(fallback.arrow).toBeNull();
    expect(fallback.cardTop).toBeGreaterThan(200);
  });
});

describe('Dashboard coach tour persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('tracks tour completion per user in AsyncStorage', async () => {
    expect(getDashboardTourStorageKey(77)).toContain('77');
    expect(await hasSeenDashboardTour(77)).toBe(false);

    await markDashboardTourSeen(77);
    expect(await hasSeenDashboardTour(77)).toBe(true);
    expect(await hasSeenDashboardTour(88)).toBe(false);

    await resetDashboardTour(77);
    expect(await hasSeenDashboardTour(77)).toBe(false);
  });
});

describe('DashboardCoachTour UI', () => {
  it('renders all 6 button-free small character steps and advances on screen tap anywhere', () => {
    const { Image } = require('react-native');
    const onNext = jest.fn();
    const onBack = jest.fn();
    const onSkip = jest.fn();
    const onDone = jest.fn();

    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(
        <DashboardCoachTour
          visible
          steps={DASHBOARD_COACH_STEPS}
          stepIndex={0}
          targetRect={{ x: 14, y: 40, width: 140, height: 40 }}
          containerWidth={390}
          containerHeight={800}
          onNext={onNext}
          onBack={onBack}
          onSkip={onSkip}
          onDone={onDone}
        />,
      );
    });

    const stepIds = DASHBOARD_COACH_STEPS.map((s) => s.id);
    expect(stepIds).toEqual([
      'profile',
      'pointsPill',
      'gauge',
      'metricsGrid',
      'gamesHandle',
      'slideToExplore',
    ]);
    expect(stepIds).not.toContain('notifications');
    expect(stepIds).not.toContain('statusTray');
    expect(stepIds).not.toContain('chatButton');
    DASHBOARD_COACH_STEPS.forEach((step) => {
      expect(step.image).toBeTruthy();
      expect(step.voiceAudio).toBeTruthy();
      expect(step.voiceScript).toBeTruthy();
      expect(step.voiceScript!.toLowerCase().startsWith('tap')).toBe(true);
      expect(step.message.startsWith('Tap')).toBe(true);
      expect(step.message.split(' ').length).toBeLessThanOrEqual(4);
    });
    const renderedImages = tree.root.findAllByType(Image);
    expect(renderedImages.length).toBeGreaterThanOrEqual(1);
    expect(renderedImages[0].props.source).toBe(DASHBOARD_COACH_STEPS[0].image);
    const renderedVoicePlayers = tree.root.findAllByType('Video' as any);
    expect(renderedVoicePlayers).toHaveLength(1);
    expect(renderedVoicePlayers[0].props.paused).toBe(false);
    expect(renderedVoicePlayers[0].props.repeat).toBe(false);
    expect(renderedVoicePlayers[0].props.source.uri).toBe(
      DASHBOARD_COACH_STEPS[0].voiceAudio,
    );
    expect(collectText(tree.root)).toContain('Tap Your Profile');
    expect(
      tree.root.findAll(
        (n) => n.props?.fill === '#FFFFFF' && typeof n.props?.d === 'string',
      ),
    ).toHaveLength(0);

    expect(
      tree.root.findAll((n) =>
        ['Previous step', 'Next step', 'Skip tour', 'Finish dashboard guide'].includes(
          n.props?.accessibilityLabel,
        ),
      ),
    ).toHaveLength(0);

    const tapOverlay = tree.root.findByProps({
      accessibilityLabel: 'Tap Your Profile, tap anywhere for next step',
    });
    act(() => {
      tapOverlay.props.onPress();
    });
    expect(onNext).toHaveBeenCalledTimes(1);

    act(() => {
      tree.update(
        <DashboardCoachTour
          visible
          steps={DASHBOARD_COACH_STEPS}
          stepIndex={DASHBOARD_COACH_STEPS.length - 1}
          targetRect={{ x: 96, y: 710, width: 256, height: 56 }}
          containerWidth={390}
          containerHeight={800}
          onNext={onNext}
          onBack={onBack}
          onSkip={onSkip}
          onDone={onDone}
        />,
      );
    });

    expect(collectText(tree.root)).toContain('Tap to Explore Modules');
    const updatedVoicePlayers = tree.root.findAllByType('Video' as any);
    expect(updatedVoicePlayers).toHaveLength(1);
    expect(updatedVoicePlayers[0].props.source.uri).toBe(
      DASHBOARD_COACH_STEPS[DASHBOARD_COACH_STEPS.length - 1].voiceAudio,
    );
    const finishOverlay = tree.root.findByProps({
      accessibilityLabel: 'Tap to Explore Modules, tap anywhere to finish dashboard guide',
    });
    expect(finishOverlay.props.accessibilityHint).toBe(
      DASHBOARD_COACH_STEPS[DASHBOARD_COACH_STEPS.length - 1].voiceScript,
    );
    act(() => {
      finishOverlay.props.onPress();
    });
    expect(onDone).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });

  it('auto-launches for first-time dashboard open, advances through all steps on screen tap, and replays via requestDashboardTourReplay', async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <Dashbord />
        </QueryClientProvider>,
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      tree.root.findAll((n) => n.props?.accessibilityLabel === 'Start dashboard guide'),
    ).toHaveLength(0);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      jest.advanceTimersByTime(800);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(collectText(tree.root)).toContain('Tap Your Profile');

    for (let i = 0; i < DASHBOARD_COACH_STEPS.length; i += 1) {
      const currentStep = DASHBOARD_COACH_STEPS[i];
      const expectedLabel =
        i === DASHBOARD_COACH_STEPS.length - 1
          ? `${currentStep.message}, tap anywhere to finish dashboard guide`
          : `${currentStep.message}, tap anywhere for next step`;
      const tapTarget = tree.root.findByProps({
        accessibilityLabel: expectedLabel,
      });
      await act(async () => {
        tapTarget.props.onPress();
        await Promise.resolve();
      });
    }

    expect(await hasSeenDashboardTour(77)).toBe(true);
    expect(collectText(tree.root)).not.toContain('Tap Your Profile');

    await act(async () => {
      requestDashboardTourReplay();
      jest.advanceTimersByTime(400);
      await Promise.resolve();
    });

    expect(collectText(tree.root)).toContain('Tap Your Profile');

    await act(async () => {
      tree.unmount();
    });
    queryClient.clear();
    jest.useRealTimers();
  });
});
