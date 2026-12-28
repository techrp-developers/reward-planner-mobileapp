import React from 'react';
import { Linking, TouchableOpacity, TurboModuleRegistry } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

const mockApiGet = jest.fn();
const mockApiPost = jest.fn();
const mockGetAuthHeaders = jest.fn();

jest.mock('../src/modules/common/auth/api/axios', () => ({
  api: {
    get: (...args: any[]) => mockApiGet(...args),
    post: (...args: any[]) => mockApiPost(...args),
  },
}));

jest.mock('../src/modules/common/auth/api/AuthAPI', () => ({
  getAuthHeaders: () => mockGetAuthHeaders(),
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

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
          defaultConfigId: 48,
          isConfigured: true,
        },
      },
    });

    const cfg = await getLabWidgetConfig();
    expect(mockApiGet).toHaveBeenCalledWith('/v1/labstack/widget-config', {
      headers: { Authorization: 'Bearer user-jwt' },
    });
    expect(cfg.defaultConfigId).toBe(48);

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
});
