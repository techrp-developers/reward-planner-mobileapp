import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Linking, Text } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../../src/i18n';
import EmployeeAds from '../../src/modules/ads/EmployeeAds';
import { visibleFraction } from '../../src/modules/ads/useImpressions';

const mockGet = jest.fn();
const mockPost = jest.fn();
const mockNavigate = jest.fn();
let mockAuth: any;
let mockRect = { x: 0, y: 200, width: 340, height: 280 };
let mockFocusCallback: (() => void | (() => void)) | null = null;

jest.mock('../../src/modules/common/auth/api/axios', () => ({
  __esModule: true,
  default: { get: (...args: any[]) => mockGet(...args), post: (...args: any[]) => mockPost(...args) },
}));
jest.mock('../../src/modules/common/auth/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { background: '#FFF', text: '#111' } }),
}));
jest.mock('@react-navigation/native', () => {
  const ReactActual = require('react');
  return {
    useNavigation: () => ({ getParent: () => undefined, navigate: mockNavigate }),
    useFocusEffect: (cb: any) => { mockFocusCallback = cb; ReactActual.useEffect(() => cb(), [cb]); },
  };
});
jest.mock('react-native-video', () => ({ __esModule: true, default: 'Video', ViewType: { TEXTURE: 0 } }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

// The methods React Native's own Jest setup puts on every mocked View.
const nativeMethods = require('react-native/jest/MockNativeMethods').default;
const HOUR = 3600 * 1000;
const ad = (overrides: any = {}, creative: any = {}) => ({
  id: 7, ends: Date.now() + HOUR, saved: false, soldOut: false, claimed: null, redeemed: null, ...overrides,
  creative: {
    format: 'offer', title: 'Lunch deal', brand: 'Cafe', description: '', terms: '', button: '', url: '',
    media: 'public/mobile-ads/a.png', src: 'https://cdn.rewardplanners.com/public/mobile-ads/a.png',
    placements: ['home'], sponsored: false, campaignType: 'IN_HOUSE', coupon: true, cap: 0, ...creative,
  },
});
const productChannel = (overrides: any = {}) => ({
  ad_id: 9, kind: 'product', source_id: 5, placement: 'home', title: 'Headphones', src: '', brand: 'Sound',
  sponsored: true, festival: '', url: '', ends: Date.now() + HOUR, navigation: null,
  destination: { deep_link: 'rp://product/5', target_route: { path: ['App', 'ProductDetails'], params: { productId: 5 } } },
  ...overrides,
});

let tree: TestRenderer.ReactTestRenderer | undefined;
let client: QueryClient;
const flush = async (ms = 0) => { await act(async () => { await jest.advanceTimersByTimeAsync(ms); }); };
const ui = (props: any) => (
  <QueryClientProvider client={client}><EmployeeAds placement="home" {...props} /></QueryClientProvider>
);
const render = async (feed: any, props: any = {}) => {
  if (feed instanceof Error) mockGet.mockRejectedValue(feed);
  else mockGet.mockResolvedValue({ data: feed });
  await act(async () => {
    tree = TestRenderer.create(ui(props));
  });
  await flush(10);
};
const texts = () => tree!.root.findAllByType(Text).map(node => [node.props.children].flat().join(''));
const button = (label: string) => tree!.root.find(node =>
  typeof node.type !== 'string' && typeof node.props.onPress === 'function' &&
  (node.props.accessibilityLabel?.includes(label) || node.findAllByType(Text).some(t => t.props.children === label)));
const press = async (label: string) => { await act(async () => { button(label).props.onPress(); }); await flush(1); };
const failure = (status: number) => Object.assign(new Error('x'), { response: { status } });

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockAuth = { isAuthenticated: true, user: { user_id: 42 } };
  mockRect = { x: 0, y: 200, width: 340, height: 280 };
  mockPost.mockResolvedValue({ data: { success: true } });
  client = new QueryClient();
  nativeMethods.measureInWindow.mockImplementation((cb: any) => cb(mockRect.x, mockRect.y, mockRect.width, mockRect.height));
});
afterEach(async () => {
  await act(async () => { tree?.unmount(); });
  tree = undefined;
  client.clear();
  jest.useRealTimers();
});

test('requests only the placement and platform, never a company or token', async () => {
  await render({ ads: [ad()], channels: [], wallet: [] });
  const [url, config] = mockGet.mock.calls[0];
  expect(url).toBe('/v1/employee-offers');
  expect(config.params).toEqual({ placement: 'home', platform: 'ios' });
  expect(texts()).toEqual(expect.arrayContaining(['Lunch deal', 'Cafe', 'Claim offer']));
});

test.each([
  ['empty feed', { ads: [], channels: [] }],
  ['malformed feed', { ads: [null, { id: 'x' }], channels: 'nope' }],
  ['network failure', new Error('offline')],
  ['403', failure(403)],
  ['404', failure(404)],
])('renders nothing for %s', async (_name, feed) => {
  await render(feed);
  await flush(5000);
  expect(tree!.toJSON()).toBeNull();
});

test('does not request or show ads when signed out', async () => {
  mockAuth = { isAuthenticated: false, user: null };
  await render({ ads: [ad()], channels: [] });
  expect(mockGet).not.toHaveBeenCalled();
  expect(tree!.toJSON()).toBeNull();
});

test('a different employee never sees the previous feed', async () => {
  await render({ ads: [ad()], channels: [] });
  mockAuth = { isAuthenticated: true, user: { user_id: 43 } };
  mockGet.mockReturnValue(new Promise(() => undefined));
  await act(async () => { tree!.update(ui({ title: 'x' })); });
  expect(tree!.toJSON()).toBeNull();
});

test('polls each minute while focused and stops on blur', async () => {
  await render({ ads: [ad()], channels: [] });
  await flush(60_000);
  expect(mockGet).toHaveBeenCalledTimes(2);
  await act(async () => { (mockFocusCallback!() as () => void)(); });
  await flush(180_000);
  expect(mockGet).toHaveBeenCalledTimes(2);
});

test('a paused campaign disappears on refresh and an expired one immediately', async () => {
  await render({ ads: [ad(), ad({ id: 8, ends: Date.now() + 5000 }, { title: 'Ends soon' })], channels: [] });
  expect(texts()).toContain('Ends soon');
  await flush(5100);
  expect(texts()).not.toContain('Ends soon');
  mockGet.mockResolvedValue({ data: { ads: [], channels: [] } });
  await flush(60_000);
  expect(tree!.toJSON()).toBeNull();
});

test('keeps the last feed when a refresh fails on the network, hides it on 403', async () => {
  await render({ ads: [ad()], channels: [] });
  mockGet.mockRejectedValue(new Error('offline'));
  await flush(65_000);
  expect(texts()).toContain('Lunch deal');
  mockGet.mockRejectedValue(failure(403));
  await flush(65_000);
  expect(tree!.toJSON()).toBeNull();
});

describe('impressions', () => {
  const views = () => mockPost.mock.calls.filter(([url]) => url.endsWith('/view')).length;

  test('counts half of the card area as visible', () => {
    const screen = { x: 0, y: 0, width: 400, height: 800 };
    expect(visibleFraction({ x: 0, y: 700, width: 400, height: 200 }, screen)).toBe(0.5);
    expect(visibleFraction({ x: 400, y: 0, width: 400, height: 200 }, screen)).toBe(0);
  });

  test('sends nothing off-screen, then one view per appearance, 30 seconds apart', async () => {
    mockRect = { ...mockRect, y: 5000 };
    await render({ ads: [ad()], channels: [] });
    await flush(3000);
    expect(views()).toBe(0);
    mockRect = { ...mockRect, y: 200 };
    await flush(10_000);
    expect(mockPost).toHaveBeenCalledWith('/v1/employee-offers/7/view', undefined);
    expect(views()).toBe(1);
    mockRect = { ...mockRect, y: 5000 };
    await flush(1000);
    mockRect = { ...mockRect, y: 200 };
    await flush(5000);
    expect(views()).toBe(1);
    mockRect = { ...mockRect, y: 5000 };
    await flush(30_000);
    mockRect = { ...mockRect, y: 200 };
    await flush(2000);
    expect(views()).toBe(2);
  });

  test('ignores a card hidden behind a floating header', async () => {
    await render({ ads: [ad()], channels: [] }, { topInset: 450 });
    await flush(3000);
    expect(views()).toBe(0);
  });
});

test('claims once from the details, shows the code and refreshes the feed', async () => {
  await render({ ads: [ad()], channels: [] });
  await press('Lunch deal');
  expect(mockPost).toHaveBeenCalledWith('/v1/employee-offers/7/click', undefined);
  mockPost.mockResolvedValue({ data: { code: 'ABCDEF0123456789' } });
  const before = mockGet.mock.calls.length;
  const claim = tree!.root.findAll(node => typeof node.type !== 'string' && node.props.onPress && node.props.accessibilityState?.busy === false)[0];
  await act(async () => { claim.props.onPress(); claim.props.onPress(); });
  await flush(1);
  expect(mockPost.mock.calls.filter(([url]) => url.endsWith('/claim'))).toHaveLength(1);
  expect(texts()).toContain('ABCDEF0123456789');
  expect(mockGet.mock.calls.length).toBeGreaterThan(before);
});

test('a 409 claim reports sold out', async () => {
  await render({ ads: [ad()], channels: [] });
  await press('Lunch deal');
  mockPost.mockRejectedValue(failure(409));
  const claim = tree!.root.findAll(node => typeof node.type !== 'string' && node.props.onPress && node.props.accessibilityState?.busy === false)[0];
  await act(async () => { claim.props.onPress(); });
  await flush(1);
  expect(texts()).toEqual(expect.arrayContaining(['All coupons have been claimed.', 'Sold out']));
});

test('saves an offer', async () => {
  await render({ ads: [ad()], channels: [] });
  await press('Lunch deal');
  await press('Save offer');
  expect(mockPost).toHaveBeenCalledWith('/v1/employee-offers/7/save', undefined);
  expect(button('Remove from saved')).toBeTruthy();
});

test('a paid link ad is labelled, tracked once per tap and opened externally', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await render({ ads: [ad({}, { coupon: false, sponsored: true, url: 'https://brand.example/x' })], channels: [] });
  expect(texts()).toContain('Sponsored');
  await act(async () => { const b = button('Lunch deal'); b.props.onPress(); b.props.onPress(); });
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith('https://brand.example/x');
  expect(mockPost.mock.calls.filter(([url]) => url.endsWith('/click'))).toHaveLength(1);
  open.mockRestore();
});

test('linked content opens natively, reports its channel and is never repeated', async () => {
  await render({
    ads: [],
    channels: [
      productChannel(), productChannel({ ad_id: 10 }),
      productChannel({ kind: 'navbar' }), productChannel({ kind: 'splash' }),
      productChannel({ kind: 'poster', source_id: 3, title: 'Shown natively' }),
    ],
  }, { shownElsewhere: new Set(['poster:3']) });
  expect(texts().filter(value => value === 'Headphones')).toHaveLength(1);
  expect(texts()).not.toContain('Shown natively');
  await press('Headphones');
  expect(mockPost).toHaveBeenCalledWith('/v1/employee-offers/9/click', {
    kind: 'product', source_id: 5, placement: 'home', platform: 'ios',
  });
  expect(mockNavigate).toHaveBeenCalledWith('ProductDetails', { productId: 5 });
});

it('opens the targeted market in the authenticated Offers page and tracks the placement', async () => {
  await render({ ads: [ad({}, { format: 'banner', marketId: 7, coupon: false })] });
  await press('Lunch deal');
  expect(mockNavigate).toHaveBeenCalledWith('EmployeeOffers', { marketId: 7, placement: 'home' });
  expect(mockPost).toHaveBeenCalledWith('/v1/employee-offers/7/click', {
    kind: 'market_home', placement: 'home', source_id: 7,
  });
});
