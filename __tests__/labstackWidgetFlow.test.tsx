import React from 'react';
import { Image, Linking, StyleSheet, Text, TextInput, TouchableOpacity, TurboModuleRegistry } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

const mockApiGet = jest.fn();
const mockApiPost = jest.fn();
const mockGetAuthHeaders = jest.fn();
const mockGetNotificationBadge = jest.fn();

jest.mock('../src/modules/common/auth/api/axios', () => {
  const mockClient = {
    get: (...args: any[]) => mockApiGet(...args),
    post: (...args: any[]) => mockApiPost(...args),
  };
  return {
    __esModule: true,
    default: mockClient,
    api: mockClient,
  };
});

jest.mock('../src/modules/common/auth/api/AuthAPI', () => ({
  getAuthHeaders: () => mockGetAuthHeaders(),
}));

jest.mock('../src/modules/dashboard/notification/NotificationAPI', () => ({
  getNotificationBadge: () => mockGetNotificationBadge(),
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Svg: View,
    Path: View,
    Circle: View,
    Line: View,
    Rect: View,
  };
});

const mockHealthNav = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  canGoBack: jest.fn(() => true),
};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockHealthNav,
}));

jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: false,
    theme: {
      background: '#FFFFFF',
      card: '#F9FAFB',
      text: '#111827',
      secondaryText: '#6B7280',
      border: '#E5E7EB',
      primary: '#2563EB',
    },
  }),
}));

const mockWebViewRender = jest.fn((props: any) => {
  const ReactLocal = require('react');
  return ReactLocal.createElement('MockRNCWebView', props);
});

jest.mock('react-native-webview', () => ({
  WebView: (props: any) => mockWebViewRender(props),
}));

import {
  clearLabWidgetSessionCache,
  createLabWidgetToken,
  getLabWidgetConfig,
  LabApiError,
  prefetchLabWidgetSession,
} from '../src/modules/lab/api/labApi';
import { setActiveAuthUserId } from '../src/modules/common/auth/utils/activeUserId';
import LabWidgetScreen from '../src/modules/lab/screens/LabWidgetScreen';
import HealthHomeScreen from '../src/modules/lab/screens/HealthHomeScreen';
import { fs } from '../src/utils/responsive';

const EXPLORE_HEALTH_ICONS = {
  labs: require('../src/modules/dashboard/explore/assets/health_labs.png'),
  wellness: require('../src/modules/dashboard/explore/assets/health_wellness.png'),
  gym: require('../src/modules/dashboard/explore/assets/health_gym.png'),
  consultancy: require('../src/modules/dashboard/explore/assets/health_consultancy.png'),
};

function collectText(node: TestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  node.findAll(() => true).forEach(el => {
    el.children.forEach(child => {
      if (typeof child === 'string' || typeof child === 'number') {
        parts.push(String(child));
      }
    });
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('Standalone Lab module API and direct Widget preview integration', () => {
  const originalTurboGet = TurboModuleRegistry.get.bind(TurboModuleRegistry);

  beforeEach(() => {
    jest.clearAllMocks();
    clearLabWidgetSessionCache();
    setActiveAuthUserId(null);
    mockGetAuthHeaders.mockResolvedValue({ Authorization: 'Bearer user-jwt' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls backend /v1/labstack/widget-config and /v1/labstack/widget-token with Bearer auth', async () => {
    mockApiGet.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          baseUrl: 'https://widget.labstack.in',
          embedScriptUrl: 'https://widget.labstack.in/embed.js',
          consoleBaseUrl: 'https://integration.labstack.in',
          defaultConfigId: 39,
          gymConfigId: 48,
          isConfigured: true,
          isGymConfigured: true,
        },
      },
    });

    const cfg = await getLabWidgetConfig();
    expect(mockApiGet).toHaveBeenCalledWith('/v1/labstack/widget-config', {
      headers: { Authorization: 'Bearer user-jwt' },
    });
    expect(cfg.defaultConfigId).toBe(39);
    expect(cfg.gymConfigId).toBe(48);
    expect(cfg.isGymConfigured).toBe(true);

    mockApiPost.mockResolvedValueOnce({
      data: {
        success: true,
        ok: true,
        token: 'tok-123',
        launchUrl: 'https://widget.labstack.in/launch/tok-123',
        baseUrl: 'https://widget.labstack.in',
        embedScriptUrl: 'https://widget.labstack.in/embed.js',
        expiresAt: 1797156033000,
        summary: { configId: 48, flags: [], singleUse: false, member: 'pre-verified' },
        warnings: [],
        member: { uniqueId: 'RP_USER_37', mode: 'member' },
      },
    });

    const session = await createLabWidgetToken({ flags: ['mobile'] });
    expect(mockApiPost).toHaveBeenCalledWith(
      '/v1/labstack/widget-token',
      { flags: ['mobile'] },
      { headers: { Authorization: 'Bearer user-jwt' } },
    );
    expect(session.launchUrl).toBe('https://widget.labstack.in/launch/tok-123');

    mockGetAuthHeaders.mockResolvedValueOnce({});
    await expect(createLabWidgetToken()).rejects.toBeInstanceOf(LabApiError);
  });

  it('LabWidgetScreen renders full-screen LabStack widget directly without extra health screens', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockImplementation(name =>
      name === 'RNCWebViewModule' ? ({} as any) : originalTurboGet(name),
    );

    mockApiPost.mockResolvedValueOnce({
      data: {
        success: true,
        ok: true,
        token: 'jwe-tok-1',
        launchUrl: 'https://widget.labstack.in/launch/jwe-tok-1',
        baseUrl: 'https://widget.labstack.in',
        embedScriptUrl: 'https://widget.labstack.in/embed.js',
        expiresAt: 1797156033000,
        summary: { configId: 48, flags: [], singleUse: false, member: 'pre-verified' },
        warnings: [],
        member: { uniqueId: 'RP_USER_37', mode: 'member' },
      },
    });

    const navigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      canGoBack: jest.fn(() => true),
      getParent: jest.fn(),
    } as any;

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <LabWidgetScreen
          navigation={navigation}
          route={{ key: 'LabWidget-1', name: 'LabWidget', params: { title: 'Labs' } }}
        />,
      );
      await flushPromises();
    });

    const text = collectText(tree.root);
    expect(text).toContain('Labs');
    expect(text).not.toContain('Catalog');

    expect(mockWebViewRender).toHaveBeenCalledTimes(1);
    const webViewProps = mockWebViewRender.mock.calls[0][0];
    expect(webViewProps.source).toEqual({
      uri: 'https://widget.labstack.in/launch/jwe-tok-1',
    });
    expect(webViewProps.javaScriptEnabled).toBe(true);
    expect(webViewProps.domStorageEnabled).toBe(true);
    expect(webViewProps.thirdPartyCookiesEnabled).toBe(true);
    expect(webViewProps.sharedCookiesEnabled).toBe(true);

    const closeBtn = tree.root.find(
      n => n.type === TouchableOpacity && n.props.accessibilityLabel === 'Close lab widget',
    );
    act(() => {
      closeBtn.props.onPress();
    });
    expect(navigation.goBack).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });

  it('LabWidgetScreen handles API errors with Retry and Go Back cleanly', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockImplementation(name =>
      name === 'RNCWebViewModule' ? ({} as any) : originalTurboGet(name),
    );

    mockApiPost.mockRejectedValueOnce({
      response: { status: 503, data: { message: 'LabStack temporarily unavailable' } },
    });

    const navigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      canGoBack: jest.fn(() => true),
    } as any;

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <LabWidgetScreen
          navigation={navigation}
          route={{ key: 'LabWidget-err', name: 'LabWidget', params: undefined }}
        />,
      );
      await flushPromises();
    });

    expect(collectText(tree.root)).toContain('LabStack temporarily unavailable');

    mockApiPost.mockResolvedValueOnce({
      data: {
        success: true,
        ok: true,
        token: 'jwe-tok-retry',
        launchUrl: 'https://widget.labstack.in/launch/jwe-tok-retry',
        baseUrl: 'https://widget.labstack.in',
        embedScriptUrl: 'https://widget.labstack.in/embed.js',
        expiresAt: null,
        summary: null,
        warnings: [],
        member: { uniqueId: 'RP_USER_37', mode: 'member' },
      },
    });

    const retryBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn).includes('Retry'),
    );
    await act(async () => {
      retryBtn!.props.onPress();
      await flushPromises();
    });

    expect(mockWebViewRender).toHaveBeenCalledTimes(1);
    expect(mockWebViewRender.mock.calls[0][0].source).toEqual({
      uri: 'https://widget.labstack.in/launch/jwe-tok-retry',
    });

    act(() => {
      tree.unmount();
    });
  });

  it('LabWidgetScreen safely falls back to external browser if native RNCWebViewModule is not yet rebuilt', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockImplementation(name =>
      name === 'RNCWebViewModule' ? null : originalTurboGet(name),
    );
    const linkingSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as any);

    mockApiPost.mockResolvedValueOnce({
      data: {
        success: true,
        ok: true,
        token: 'jwe-tok-2',
        launchUrl: 'https://widget.labstack.in/launch/jwe-tok-2',
        baseUrl: 'https://widget.labstack.in',
        embedScriptUrl: 'https://widget.labstack.in/embed.js',
        expiresAt: null,
        summary: { configId: 48, flags: [], singleUse: false, member: 'none' },
        warnings: [],
        member: { uniqueId: 'RP_USER_37', mode: 'otp' },
      },
    });

    const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true } as any;

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <LabWidgetScreen
          navigation={navigation}
          route={{ key: 'LabWidget-2', name: 'LabWidget', params: undefined }}
        />,
      );
      await flushPromises();
    });

    const openBrowserBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn).includes('Open in Browser'),
    );
    expect(openBrowserBtn).toBeDefined();

    await act(async () => {
      openBrowserBtn!.props.onPress();
      await flushPromises();
    });
    expect(linkingSpy).toHaveBeenCalledWith('https://widget.labstack.in/launch/jwe-tok-2');

    act(() => {
      tree.unmount();
    });
  });

  it('caches reusable sessions, deduplicates prefetch, resets on auth switch, and prevents stuck SPA spinners', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockImplementation(name =>
      name === 'RNCWebViewModule' ? ({} as any) : originalTurboGet(name),
    );

    const sessionPayload = {
      data: {
        success: true,
        ok: true,
        token: 'jwe-tok-cached',
        launchUrl: 'https://widget.labstack.in/launch/jwe-tok-cached',
        baseUrl: 'https://widget.labstack.in',
        embedScriptUrl: 'https://widget.labstack.in/embed.js',
        expiresAt: Date.now() + 60 * 60 * 1000,
        summary: { configId: 39, flags: [], singleUse: false, member: 'pre-verified' },
        warnings: [],
        member: { uniqueId: 'RP_USER_37', mode: 'member' },
      },
    };

    mockApiPost.mockResolvedValue(sessionPayload);

    // Concurrent prefetch + createLabWidgetToken shares a single network POST
    await Promise.all([
      prefetchLabWidgetSession(),
      createLabWidgetToken(),
    ]);
    expect(mockApiPost).toHaveBeenCalledTimes(1);

    // Subsequent open returns cached session with 0 network calls
    const cached = await createLabWidgetToken();
    expect(cached.token).toBe('jwe-tok-cached');
    expect(mockApiPost).toHaveBeenCalledTimes(1);

    // Switching active user drops prior user's cached session
    setActiveAuthUserId(99);
    await createLabWidgetToken();
    expect(mockApiPost).toHaveBeenCalledTimes(2);

    // forceRefresh bypasses cache
    await createLabWidgetToken({}, { forceRefresh: true });
    expect(mockApiPost).toHaveBeenCalledTimes(3);

    // Verify LabWidgetScreen clears skeleton on LAB_WIDGET_READY and ignores same-origin SPA replaceState
    const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true } as any;
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <LabWidgetScreen
          navigation={navigation}
          route={{ key: 'LabWidget-spa', name: 'LabWidget', params: { title: 'Labs' } }}
        />,
      );
      await flushPromises();
    });

    const webViewProps = mockWebViewRender.mock.calls[0][0];
    expect(collectText(tree.root)).toContain('Loading tests, labs & packages...');
    expect(webViewProps.cacheEnabled).toBe(true);
    expect(webViewProps.cacheMode).toBe('LOAD_DEFAULT');
    expect(webViewProps.mixedContentMode).toBe('compatibility');
    expect(webViewProps.setSupportMultipleWindows).toBe(false);

    act(() => {
      webViewProps.onLoadEnd();
      webViewProps.onMessage({
        nativeEvent: { data: JSON.stringify({ type: 'LAB_WIDGET_READY', href: 'https://widget.labstack.in/launch' }) },
      });
    });
    expect(collectText(tree.root)).not.toContain('Loading tests, labs & packages...');

    // Simulating Android RNCWebViewClient.doUpdateVisitedHistory -> onLoadStart('/launch')
    act(() => {
      webViewProps.onLoadStart({ nativeEvent: { url: 'https://widget.labstack.in/launch' } });
    });
    // Corner spinner must NOT appear on same-origin SPA transitions after load
    const cornerSpinners = tree.root.findAll(
      n => n.props?.color === '#0F766E' && n.props?.size === 'small',
    );
    expect(cornerSpinners.length).toBe(0);

    act(() => {
      tree.unmount();
    });
  });

  it('LabWidgetScreen launches Gym widget with widgetType="gym" and isolates cache from Labs', async () => {
    jest.spyOn(TurboModuleRegistry, 'get').mockImplementation(name =>
      name === 'RNCWebViewModule' ? ({} as any) : originalTurboGet(name),
    );

    mockApiPost.mockImplementation(async (_url: string, payload: any) => ({
      data: {
        success: true,
        ok: true,
        token: payload?.widgetType === 'gym' ? 'jwe-gym-48' : 'jwe-lab-39',
        launchUrl:
          payload?.widgetType === 'gym'
            ? 'https://widget.labstack.in/launch/jwe-gym-48'
            : 'https://widget.labstack.in/launch/jwe-lab-39',
        baseUrl: 'https://widget.labstack.in',
        embedScriptUrl: 'https://widget.labstack.in/embed.js',
        expiresAt: Date.now() + 60 * 60 * 1000,
        summary: {
          configId: payload?.widgetType === 'gym' ? 48 : 39,
          flags: [],
          singleUse: false,
          member: 'pre-verified',
        },
        warnings: [],
        member: { uniqueId: 'RP_USER_37', mode: 'member' },
      },
    }));

    const labSession = await createLabWidgetToken();
    const gymSession = await createLabWidgetToken({ widgetType: 'gym' });
    expect(labSession.summary?.configId).toBe(39);
    expect(gymSession.summary?.configId).toBe(48);
    expect(mockApiPost).toHaveBeenCalledTimes(2);

    const navigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      canGoBack: jest.fn(() => true),
    } as any;

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <LabWidgetScreen
          navigation={navigation}
          route={{
            key: 'LabWidget-gym',
            name: 'LabWidget',
            params: { title: 'Gym', widgetType: 'gym' },
          }}
        />,
      );
      await flushPromises();
    });

    expect(mockApiPost).toHaveBeenCalledTimes(2);
    expect(collectText(tree.root)).toContain('Gym');
    expect(collectText(tree.root)).toContain('Loading gyms, plans & passes...');
    expect(mockWebViewRender).toHaveBeenCalledTimes(1);
    expect(mockWebViewRender.mock.calls[0][0].source).toEqual({
      uri: 'https://widget.labstack.in/launch/jwe-gym-48',
    });

    act(() => {
      tree.unmount();
    });
  });

  it('HealthHomeScreen renders fallback UI, local search, and wires full module navigations', async () => {
    jest.clearAllMocks();
    mockGetAuthHeaders.mockResolvedValue({});
    mockGetNotificationBadge.mockResolvedValue({ success: true, count: 0 });
    mockHealthNav.canGoBack.mockReturnValue(true);

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<HealthHomeScreen />);
      await flushPromises();
    });

    const text = collectText(tree.root);
    // Exact Navbar-style header tabs + brand
    expect(text).toContain('Reward Planners');
    expect(text).toContain('Services');
    expect(text).toContain('Products');
    expect(text).toContain('Bus Booking');
    // No unread badge dot when unauthenticated / count is 0
    expect(
      tree.root.findAll(n => n.props?.testID === 'health-bell-dot').length,
    ).toBe(0);
    // Cards carousel appears directly below header, followed by Categories strip
    expect(
      tree.root.findAll(n => n.props?.testID === 'health-banner-section').length,
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAll(n => n.props?.testID === 'health-categories-strip').length,
    ).toBeGreaterThan(0);
    expect(text.indexOf('Step counter · Today')).toBeGreaterThan(-1);
    expect(text.indexOf('Labs')).toBeGreaterThan(text.indexOf('Step counter · Today'));
    expect(text.indexOf('Health Services')).toBeGreaterThan(text.indexOf('Consultancy'));

    // Health sub-options below cards without colored tile backgrounds
    expect(text).toContain('Labs');
    expect(text).toContain('Wellness');
    expect(text).toContain('Gym');
    expect(text).toContain('Consultancy');
    expect(text).toContain('Step counter · Today');
    expect(text).toContain('of goal');
    expect(text).toContain('Goal 8,000');
    expect(text).toContain('Start walk');
    expect(text).toContain('Weekly report');
    const stepCard = tree.root.find(n => n.props?.testID === 'step-hero-card');
    expect(stepCard.props.style?.[0]?.backgroundColor).toBe('#FFFFFF');
    expect(text).toContain('Health Services');
    expect(text).toContain('Talk to an expert');
    expect(text).toContain('Priya Sharma');
    expect(text).toContain('Your Health at a Glance');
    expect(text).toContain('My Appointments');
    expect(text).toContain('Gym near you');
    expect(text).toContain('PulseFit Gym & Studio');

    // Matches standard app typography across Explore, Services & Products
    const labsOptionLabel = tree.root
      .find(n => n.props?.testID === 'health-option-labs')
      .findAllByType(Text)
      .find(t => collectText(t) === 'Labs');
    const labsLabelStyle = StyleSheet.flatten(labsOptionLabel?.props.style);
    expect(labsLabelStyle?.fontSize).toBe(fs(12.5));
    expect(labsLabelStyle?.fontWeight).toBe('600');
    const healthServicesHeading = tree.root
      .findAllByType(Text)
      .find(t => collectText(t) === 'Health Services');
    const headingStyle = StyleSheet.flatten(healthServicesHeading?.props.style);
    expect(headingStyle?.fontSize).toBe(fs(17));
    expect(headingStyle?.fontWeight).toBe('700');

    // Services & Products bottom tab bar renders
    expect(text).toContain('Dashboard');
    expect(text).toContain('Home');
    expect(text).toContain('Search');
    expect(text).toContain('Cart');
    expect(text).toContain('Profile');

    // Health sub-options are NOT pre-selected on initial render (including Labs)
    const labsOptionInitial = tree.root.find(
      n => n.props?.testID === 'health-option-labs',
    );
    const wellnessOption = tree.root.find(
      n => n.props?.testID === 'health-option-wellness',
    );
    const gymOption = tree.root.find(
      n => n.props?.testID === 'health-option-gym',
    );
    const consultancyOption = tree.root.find(
      n => n.props?.testID === 'health-option-consultancy',
    );
    expect(labsOptionInitial.props.accessibilityState?.selected).toBe(false);
    expect(wellnessOption.props.accessibilityState?.selected).toBe(false);
    expect(wellnessOption.props.style?.backgroundColor).toBe('transparent');

    // Category options reuse the exact App Home Screen icon assets
    expect(labsOptionInitial.findByType(Image).props.source).toEqual(
      EXPLORE_HEALTH_ICONS.labs,
    );
    expect(wellnessOption.findByType(Image).props.source).toEqual(
      EXPLORE_HEALTH_ICONS.wellness,
    );
    expect(gymOption.findByType(Image).props.source).toEqual(
      EXPLORE_HEALTH_ICONS.gym,
    );
    expect(consultancyOption.findByType(Image).props.source).toEqual(
      EXPLORE_HEALTH_ICONS.consultancy,
    );

    // Gym & Consultancy 3D options select cleanly and navigate to their modules
    act(() => {
      gymOption.props.onPress();
    });
    expect(
      tree.root.find(n => n.props?.testID === 'health-option-gym')
        .props.accessibilityState?.selected,
    ).toBe(true);
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('LabWidget', {
      title: 'Gym',
      widgetType: 'gym',
    });

    act(() => {
      consultancyOption.props.onPress();
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'WellnessExplore',
    });

    // Talk to an expert section has complete gray background
    const talkToExpertSection = tree.root.find(
      n => n.props?.testID === 'talk-to-expert-section',
    );
    expect(talkToExpertSection.props.style?.backgroundColor).toBe('#E5E7EB');

    // Local category filter & search work cleanly (chips use transparent bg)
    const physioChip = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Physio',
    );
    expect(physioChip!.props.style?.backgroundColor).toBe('transparent');
    act(() => {
      physioChip!.props.onPress();
    });
    expect(collectText(tree.root)).toContain('Neha Menon');
    expect(collectText(tree.root)).not.toContain('Priya Sharma');

    const searchInput = tree.root.findByType(TextInput);
    act(() => {
      searchInput.props.onChangeText('Vikram');
    });
    expect(collectText(tree.root)).toContain('Vikram Joshi');

    // Search bottom tab focuses in-screen search without navigating away
    mockHealthNav.navigate.mockClear();
    const searchBottomTab = tree.root.find(
      n => n.props?.testID === 'health-bottom-tab-search',
    );
    act(() => {
      searchBottomTab.props.onPress();
    });
    expect(
      tree.root.find(n => n.props?.testID === 'health-bottom-tab-search')
        .props.accessibilityState?.selected,
    ).toBe(true);
    expect(mockHealthNav.navigate).not.toHaveBeenCalled();

    // Verify all step, offer, expert, glance, gym, header, and dock navigations
    const startWalkBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Start walk',
    );
    const weeklyReportBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Weekly report',
    );
    const bookCheckupBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Book Checkup',
    );
    const claimFreeDemoBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Claim Free Demo',
    );
    const activatePassBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Activate Pass',
    );
    const seeAllBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'See All',
    );
    const viewAllBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'View All',
    );
    const bookBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Book',
    );
    const appointmentsGlance = tree.root.find(
      n => n.props?.testID === 'glance-card-appointments',
    );
    const recordsGlance = tree.root.find(
      n => n.props?.testID === 'glance-card-records',
    );
    const streakGlance = tree.root.find(
      n => n.props?.testID === 'glance-card-streak',
    );
    const walletGlance = tree.root.find(
      n => n.props?.testID === 'glance-card-credit',
    );
    const gymCheckInBtn = tree.root.find(
      n => n.props?.testID === 'gym-checkin-btn',
    );
    const dashboardBottomBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Dashboard',
    );
    const cartBottomTab = tree.root.find(
      n => n.props?.testID === 'health-bottom-tab-cart',
    );
    const profileBottomTab = tree.root.find(
      n => n.props?.testID === 'health-bottom-tab-profile',
    );
    const servicesHeaderTab = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Services',
    );
    const productsHeaderTab = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Products',
    );
    const busHeaderTab = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Bus Booking',
    );
    const helpHeaderBtn = tree.root.find(
      n => n.type === TouchableOpacity && n.props.accessibilityLabel === 'Help',
    );
    const walletHeaderBtn = tree.root.find(
      n => n.type === TouchableOpacity && n.props.accessibilityLabel === 'Wallet',
    );
    const notifHeaderBtn = tree.root.find(
      n => n.type === TouchableOpacity && n.props.accessibilityLabel === 'Notification',
    );

    act(() => {
      startWalkBtn!.props.onPress();
      weeklyReportBtn!.props.onPress();
      bookCheckupBtn!.props.onPress();
      claimFreeDemoBtn!.props.onPress();
      activatePassBtn!.props.onPress();
      seeAllBtn!.props.onPress();
      viewAllBtn!.props.onPress();
      bookBtn!.props.onPress();
      appointmentsGlance.props.onPress();
      recordsGlance.props.onPress();
      streakGlance.props.onPress();
      walletGlance.props.onPress();
      gymCheckInBtn.props.onPress();
      dashboardBottomBtn!.props.onPress();
      cartBottomTab.props.onPress();
      profileBottomTab.props.onPress();
      servicesHeaderTab!.props.onPress();
      productsHeaderTab!.props.onPress();
      busHeaderTab!.props.onPress();
      helpHeaderBtn.props.onPress();
      walletHeaderBtn.props.onPress();
      notifHeaderBtn.props.onPress();
      labsOptionInitial.props.onPress();
      wellnessOption.props.onPress();
    });

    expect(mockHealthNav.navigate).toHaveBeenCalledWith('RewardStack', {
      screen: 'StepsTrackerScreen',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('RewardStack', {
      screen: 'PlanProcess',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('LabWidget', {
      title: 'Labs',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('LabWidget', {
      title: 'Gym',
      widgetType: 'gym',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'WellnessHome',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'WellnessExplore',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'BookSession',
      params: { concernTag: 'Physio' },
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'MySessions',
      params: { initialTab: 'Upcoming' },
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Dashboard');
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Cart');
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Profile', {
      context: 'dashboard',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Home', {
      screen: 'ServicesModule',
      params: { moduleName: 'Services' },
      moduleName: 'Services',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Home', {
      screen: 'ProductModule',
      params: { moduleName: 'Product' },
      moduleName: 'Product',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Home', {
      screen: 'DineOutModule',
      params: { moduleName: 'DineOut' },
      moduleName: 'DineOut',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('HelpForm', {
      context: 'dashboard',
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WalletHistory');
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('Notification');

    act(() => {
      tree.unmount();
    });
  });

  it('HealthHomeScreen fetches dynamic user telemetry, wellness offers, bookings & experts', async () => {
    jest.clearAllMocks();
    mockGetAuthHeaders.mockResolvedValue({ Authorization: 'Bearer live-tok' });
    mockGetNotificationBadge.mockResolvedValue({ success: true, count: 4 });
    mockApiGet.mockImplementation(async (url: string) => {
      if (url.includes('today-summary')) {
        return {
          data: {
            success: true,
            data: {
              steps: 6420,
              goal_steps: 10000,
              progress_percent: 64,
              distance_km: 4.8,
              calories: 257,
              active_minutes: 56,
            },
          },
        };
      }
      if (url.includes('fitness-streak')) {
        return {
          data: {
            success: true,
            data: { current_streak: 14, longest_streak: 21 },
          },
        };
      }
      if (url.includes('wallet')) {
        return {
          data: {
            success: true,
            data: {
              balance: 1614,
              expiring_coins: 120,
              expiry_date: '2027-01-31',
            },
          },
        };
      }
      if (url === '/v1/wellness/home') {
        return {
          data: {
            success: true,
            data: {
              quotes: [],
              topics: [],
              moods: [],
              helplines: [],
              freeIntroEligible: false,
              isFirstTimeUser: false,
              services: [
                {
                  id: 'well-1on1',
                  kind: 'single',
                  title: '1-on-1 Therapy',
                  shortTitle: '1-on-1 Therapy',
                  description: 'Live session',
                  price: 399,
                  onlinePrice: 399,
                  durationMinutes: 45,
                  sessionsCount: 1,
                  modes: ['video'],
                  modeTags: ['Video'],
                  tags: ['mind'],
                  counsellorIds: ['meera-1'],
                },
              ],
              counsellors: [
                {
                  id: 'meera-1',
                  name: 'Dr. Meera Iyer',
                  initials: 'MI',
                  qualification: 'M.Phil Clinical Psych',
                  experienceYears: 11,
                  languages: ['English', 'Hindi'],
                  partnerName: 'MindCare',
                  modes: ['video'],
                  specialties: ['Stress & Burnout'],
                  timeSlots: ['Today, 5:15 PM'],
                  accentColor: '#00838F',
                },
              ],
            },
          },
        };
      }
      if (url === '/v1/wellness/bookings') {
        return {
          data: {
            success: true,
            data: {
              upcoming: [
                {
                  id: 'bk-1',
                  serviceId: 'well-1on1',
                  serviceTitle: '1-on-1 Therapy',
                  shortTitle: '1-on-1 Therapy',
                  durationMinutes: 45,
                  sessionsCount: 1,
                  counsellorId: 'meera-1',
                  counsellorName: 'Dr. Meera Iyer',
                  counsellorInitials: 'MI',
                  partnerName: 'MindCare',
                  mode: 'video',
                  dateLabel: 'Today',
                  dayShort: 'Thu',
                  isoDate: '2026-12-31',
                  timeSlot: '5:15 PM',
                  daysFromNow: 0,
                  hoursUntilSession: 3,
                  sessionFee: 399,
                  pointsUsed: 0,
                  amountPaid: 399,
                  paymentMethodLabel: 'UPI',
                  status: 'upcoming',
                  createdAt: '2026-12-30',
                },
              ],
              past: [
                {
                  id: 'bk-0',
                  serviceId: 'well-1on1',
                  serviceTitle: 'Free 15m Demo',
                  shortTitle: 'Free Demo',
                  durationMinutes: 15,
                  sessionsCount: 1,
                  counsellorId: 'meera-1',
                  counsellorName: 'Dr. Meera Iyer',
                  counsellorInitials: 'MI',
                  partnerName: 'MindCare',
                  mode: 'video',
                  dateLabel: 'Dec 20',
                  dayShort: 'Sun',
                  isoDate: '2026-12-20',
                  timeSlot: '11:00 AM',
                  daysFromNow: -11,
                  hoursUntilSession: 0,
                  sessionFee: 0,
                  pointsUsed: 0,
                  amountPaid: 0,
                  paymentMethodLabel: 'Free',
                  status: 'completed',
                  createdAt: '2026-12-19',
                },
              ],
              refunds: [],
              freeIntroEligible: false,
            },
          },
        };
      }
      if (url === '/v1/labstack/widget-config') {
        return {
          data: {
            success: true,
            data: {
              baseUrl: 'https://widget.labstack.in',
              embedScriptUrl: 'https://widget.labstack.in/embed.js',
              consoleBaseUrl: 'https://console.labstack.in',
              defaultConfigId: 47,
              gymConfigId: 48,
              isConfigured: true,
              isGymConfigured: true,
            },
          },
        };
      }
      return { data: { success: false } };
    });

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<HealthHomeScreen />);
      await flushPromises();
    });

    const text = collectText(tree.root);
    // Unread notification red dot shows when badge count > 0
    expect(
      tree.root.findAll(n => n.props?.testID === 'health-bell-dot').length,
    ).toBeGreaterThan(0);
    // Live step counter metrics
    expect(text).toContain('6,420');
    expect(text).toContain('Goal 10,000');
    expect(text).toContain('64%');
    expect(text).toContain('257 kcal');
    expect(text).toContain('4.8 km');
    expect(text).toContain('56 active min');
    // Dynamic wellness offer & counsellor list (free demo already used -> paid session)
    expect(text).toContain('Book Session');
    expect(text).toContain('From ₹399');
    expect(text).toContain('Dr. Meera Iyer');
    expect(text).toContain('Stress & Burnout');
    expect(text).toContain('11 yrs exp');
    expect(text).toContain('₹399 session');
    // Dynamic Health at a Glance
    expect(text).toContain('Today, 5:15 PM');
    expect(text).toContain('1 Upcoming');
    expect(text).toContain('1 Past Session');
    expect(text).toContain('14 Days');
    expect(text).toContain('Best streak: 21 days');
    expect(text).toContain('1,614 Pts');
    expect(text).toContain('120 pts expiring soon');

    // Booking an API counsellor & offer CTA routes with real serviceId
    const liveBookBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Book',
    );
    const paidOfferBtn = tree.root.findAllByType(TouchableOpacity).find(btn =>
      collectText(btn) === 'Book Session',
    );
    act(() => {
      liveBookBtn!.props.onPress();
      paidOfferBtn!.props.onPress();
    });
    expect(mockHealthNav.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'BookSession',
      params: { serviceId: 'well-1on1' },
    });

    act(() => {
      tree.unmount();
    });
  });
});
