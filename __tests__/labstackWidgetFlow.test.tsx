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
  createLabWidgetToken,
  getLabWidgetConfig,
  LabApiError,
} from '../src/modules/lab/api/labApi';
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
});
