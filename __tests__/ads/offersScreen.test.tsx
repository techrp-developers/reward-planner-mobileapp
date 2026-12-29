import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { BackHandler, Linking, Text } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../../src/i18n';
import { OFFERS_WEB_URL } from '../../src/config/apiConfig';
import EmployeeOffersScreen from '../../src/modules/ads/EmployeeOffersScreen';

const mockGet = jest.fn();
const mockInject = jest.fn();
const mockNavigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true };
let mockToken: string | null;

jest.mock('../../src/modules/common/auth/api/axios', () => ({
  __esModule: true, default: { get: (...args: any[]) => mockGet(...args), post: jest.fn() },
}));
jest.mock('../../src/modules/common/auth/context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true, user: { user_id: 1 }, accessToken: mockToken }),
}));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { background: '#FFF', text: '#111' } }),
}));
jest.mock('@react-navigation/native', () => {
  const ReactActual = require('react');
  return { useNavigation: () => mockNavigation, useFocusEffect: (cb: any) => ReactActual.useEffect(() => cb(), [cb]) };
});
jest.mock('../../src/modules/common/utils/resolveWebView', () => {
  const ReactActual = require('react');
  const MockWebView = ReactActual.forwardRef((props: any, ref: any) => {
    ReactActual.useImperativeHandle(ref, () => ({ injectJavaScript: mockInject, goBack: jest.fn() }));
    return ReactActual.createElement('MockWebView', props);
  });
  return { resolveWebViewComponent: () => MockWebView };
});
jest.mock('react-native-video', () => ({ __esModule: true, default: 'Video', ViewType: {} }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

let client: QueryClient;
let tree: TestRenderer.ReactTestRenderer;
const ui = () => <QueryClientProvider client={client}><EmployeeOffersScreen /></QueryClientProvider>;
const flush = async (ms = 10) => { await act(async () => { await jest.advanceTimersByTimeAsync(ms); }); };
const web = () => tree.root.findAll(node => (node.type as any) === 'MockWebView')[0];
const texts = () => tree.root.findAllByType(Text).map(node => node.props.children);
const ready = async (url = OFFERS_WEB_URL) => {
  await act(async () => { web().props.onMessage({ nativeEvent: { data: 'rp:offers-ready', url } }); });
};
const render = async () => { await act(async () => { tree = TestRenderer.create(ui()); }); await flush(); };

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockToken = 'token-1';
  mockGet.mockResolvedValue({ data: { ads: [], channels: [], wallet: [] } });
  client = new QueryClient();
});
afterEach(async () => { await act(async () => { tree.unmount(); }); client.clear(); jest.useRealTimers(); });

test('sends the token only after the trusted page is ready, and again when it changes', async () => {
  await render();
  expect(web().props.source.uri).toBe(OFFERS_WEB_URL);
  expect(JSON.stringify(web().props.source)).not.toContain('token-1');
  expect(mockInject).not.toHaveBeenCalled();
  await ready('https://evil.example/crm/employee-offers');
  expect(mockInject).not.toHaveBeenCalled();
  await ready();
  expect(mockInject.mock.calls[0][0]).toContain('"token-1"');
  mockToken = 'token-2';
  await act(async () => { tree.update(ui()); });
  expect(mockInject.mock.calls[1][0]).toContain('"token-2"');
});

test('a page that never becomes ready is replaced by an error', async () => {
  await render();
  await flush(20_000);
  expect(web()).toBeUndefined();
  expect(texts()).toContain('Try again');
});

test.each([[401, 'Your session has expired. Please sign in again.'], [403, 'Offers are not available for your account.'],
  [404, 'Offers are not available right now. Please check back later.']])('explains a %s without loading the page', async (status, message) => {
  mockGet.mockRejectedValue(Object.assign(new Error('x'), { response: { status } }));
  await render();
  expect(web()).toBeUndefined();
  expect(texts()).toContain(message);
});

test('keeps the WebView on the Offers page', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await render();
  const allow = (url: string) => web().props.onShouldStartLoadWithRequest({ url });
  expect(allow(OFFERS_WEB_URL)).toBe(true);
  expect(allow('rp://product/5')).toBe(false);
  expect(mockNavigation.navigate).toHaveBeenCalledWith('Home', expect.objectContaining({ screen: 'ProductModule' }));
  expect(allow('https://brand.example/')).toBe(false);
  expect(open).toHaveBeenCalledWith('https://brand.example/');
  expect(allow('javascript:alert(1)')).toBe(false);
  expect(allow('intent://pay')).toBe(false);
  expect(open).toHaveBeenCalledTimes(1);
  open.mockRestore();
});

test('Android back leaves the screen', async () => {
  const add = jest.spyOn(BackHandler, 'addEventListener');
  await render();
  const handler = add.mock.calls.find(([name]) => name === 'hardwareBackPress')![1];
  expect(handler()).toBe(true);
  expect(mockNavigation.goBack).toHaveBeenCalled();
  add.mockRestore();
});
