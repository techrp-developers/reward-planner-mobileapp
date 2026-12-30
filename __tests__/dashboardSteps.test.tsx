import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Dashbord from '../src/modules/dashboard/dashboard/dashbord';
import {
  computeDashboardFitnessMetrics,
  DEFAULT_GOAL_STEPS,
} from '../src/modules/dashboard/dashboard/fitnessMetrics';

jest.mock('../src/navigation/navigationRef', () => ({}));
const mockCmsGet = jest.fn().mockResolvedValue({
  data: { success: true, data: { content: { mobile_dashboard: {} } } },
});
jest.mock('../src/config/cmsApiClient', () => ({ cmsApi: { get: (...args: unknown[]) => mockCmsGet(...args) } }));

const mockNavigate = jest.fn();
const mockRefreshSteps = jest.fn(() => Promise.resolve());
const mockFetchTodaySummary = jest.fn();
const mockFetchDashboard = jest.fn();
const mockApiGet = jest.fn();

let mockTrackerState = {
  steps: 0,
  totalSteps: 0,
  refreshSteps: mockRefreshSteps,
};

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
  return { __esModule: true, default: View, Circle: View, Line: View };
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
    user: { user_id: 42, name: 'Aarav Sharma', steps: { steps: 1200, goal_steps: 6000 } },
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
    get: (url: string) => mockApiGet(url),
  },
}));

jest.mock('../src/modules/step_counter/component/StepCode/useStepTracker', () => ({
  useStepTracker: () => mockTrackerState,
}));

jest.mock('../src/modules/step_counter/api/DashboardAPI', () => ({
  fetchTodaySummary: () => mockFetchTodaySummary(),
  fetchDashboard: () => mockFetchDashboard(),
}));

jest.mock('../src/modules/ecommerce/api/WalleteAPI', () => ({
  fetchWalletBalance: jest.fn(() => Promise.resolve({ data: { balance: 1300 } })),
}));

jest.mock('../src/modules/chat/hooks/useChatUnreadCount', () => ({
  useChatUnreadCount: () => 0,
}));

jest.mock('../src/modules/dashboard/notification/NotificationAPI', () => ({
  getNotificationBadge: jest.fn(() => Promise.resolve({ success: true, count: 0 })),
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
  node.findAll(() => true).forEach(el => {
    el.children.forEach(c => {
      if (typeof c === 'string' || typeof c === 'number') parts.push(String(c));
    });
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

describe('computeDashboardFitnessMetrics', () => {
  it('prefers higher live Health Connect steps over stale server steps and computes calories and active time', () => {
    const metrics = computeDashboardFitnessMetrics({
      liveSteps: 3420,
      todaySummary: {
        steps: 2100,
        goal_steps: 6000,
        progress_percent: 35,
        distance_km: 1.68,
        calories: 84,
        active_minutes: 2,
      },
      dashboardOverview: { today_steps: 2100, goal_steps: 6000 },
      userInfoGoalSteps: 5000,
      userInfoSteps: 2100,
    });

    expect(metrics).toEqual({
      currentSteps: 3420,
      targetSteps: 6000,
      progressPercent: 57,
      calories: Math.round(3420 * 0.04),
      goalCalories: 240,
      activeMinutes: 3,
      goalActiveMinutes: 6,
    });
  });

  it('falls back seamlessly to backend today-summary when Health Connect returns 0', () => {
    const metrics = computeDashboardFitnessMetrics({
      liveSteps: 0,
      todaySummary: {
        steps: 4500,
        goal_steps: 9000,
        progress_percent: 50,
        distance_km: 3.6,
        calories: 185,
        active_minutes: 4,
      },
    });

    expect(metrics).toEqual({
      currentSteps: 4500,
      targetSteps: 9000,
      progressPercent: 50,
      calories: 185,
      goalCalories: 360,
      activeMinutes: 4,
      goalActiveMinutes: 9,
    });
  });

  it('uses safe defaults when neither Health Connect nor backend has data yet', () => {
    const metrics = computeDashboardFitnessMetrics({ liveSteps: 0 });
    expect(metrics.currentSteps).toBe(0);
    expect(metrics.targetSteps).toBe(DEFAULT_GOAL_STEPS);
    expect(metrics.progressPercent).toBe(0);
    expect(metrics.calories).toBe(0);
    expect(metrics.activeMinutes).toBe(0);
  });
});

describe('Dashbord dynamic step counter integration', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockTrackerState = { steps: 0, totalSteps: 0, refreshSteps: mockRefreshSteps };
    mockApiGet.mockResolvedValue({
      data: {
        success: true,
        data: {
          name: 'Aarav Sharma',
          steps: { steps: 3250, goal_steps: 8000, progress_percent: 41 },
        },
      },
    });
    mockFetchTodaySummary.mockResolvedValue({
      success: true,
      data: {
        steps: 3250,
        goal_steps: 8000,
        progress_percent: 41,
        distance_km: 2.6,
        calories: 130,
        active_minutes: 3,
      },
    });
    mockFetchDashboard.mockResolvedValue({
      success: true,
      data: { today_steps: 3250, goal_steps: 8000 },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('loads dashboard artwork and routes the slider, then restores Explore on refresh', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mockCmsGet.mockResolvedValueOnce({
      data: { success: true, data: { content: { mobile_dashboard: {
        navbar_background: { type: 'image', title: 'Happy Diwali', imageUrl: 'header.png', textColor: '#222222' },
        bottom_slider: { type: 'image', imageUrl: 'slider.webp', ctaText: 'View offers',
          navigation: { destination: 'product_details', targetId: 25 } },
        promotional_banner: { type: 'image', images: [{ imageId: 3, imageUrl: 'offer.png' }] },
      } } } },
    });
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<QueryClientProvider client={queryClient}><Dashbord /></QueryClientProvider>);
    });
    await act(async () => { jest.advanceTimersByTime(1); });
    expect(mockCmsGet).toHaveBeenCalledWith('/v1/cms/mobile-content', { params: { module: 'mobile_dashboard' } });
    expect(tree.root.findByType('DashboardHeader' as any).props.background).toMatchObject({
      title: 'Happy Diwali', image_url: 'header.png', text_color: '#222222',
    });
    expect(queryClient.getQueryData(['cms', 'resolved', 'mobile_dashboard'])).toMatchObject({
      promotional_banner: { images: [{ image_id: 3, image_url: 'offer.png' }] },
    });
    const slider = () => tree.root.findByType('SlideToExplore' as any).props;
    expect(slider()).toMatchObject({ label: 'View offers', imageUrl: 'slider.webp' });
    slider().onComplete();
    expect(mockNavigate).toHaveBeenCalledWith('ProductDetails', { productId: 25 });
    await act(async () => { await tree.root.findByType(require('react-native').ScrollView).props.refreshControl.props.onRefresh(); });
    await act(async () => { jest.advanceTimersByTime(1); });
    expect(slider().imageUrl).toBeUndefined();
    slider().onComplete();
    expect(mockNavigate).toHaveBeenLastCalledWith('ExploreModule');
    act(() => tree.unmount());
    queryClient.clear();
  });

  it('refreshes live steps on focus, renders backend summary when HC is 0, and preserves GamesDrawer', async () => {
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

    expect(mockRefreshSteps).toHaveBeenCalled();
    expect(mockFetchTodaySummary).toHaveBeenCalled();

    const text = collectText(tree.root);
    expect(text).toContain('3250');
    expect(text).toContain('/8000');
    expect(text).toContain('130');
    expect(tree.root.findAll(n => n.type === ('GamesDrawer' as any))).toHaveLength(1);

    await act(async () => {
      tree.unmount();
    });
    queryClient.clear();
  });

  it('prefers higher live Health Connect steps over lower backend summary on Dashbord', async () => {
    mockTrackerState = { steps: 5400, totalSteps: 5400, refreshSteps: mockRefreshSteps };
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

    const text = collectText(tree.root);
    expect(text).toContain('5400');
    expect(text).toContain('/8000');
    expect(text).toContain(String(Math.round(5400 * 0.04)));

    await act(async () => {
      tree.unmount();
    });
    queryClient.clear();
  });
});
