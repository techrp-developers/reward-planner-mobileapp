import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { FlatList, Platform, TouchableOpacity } from 'react-native';
import FastImage from '@d11/react-native-fast-image';
import Inbox from '../../src/modules/dashboard/notification/Notification';
import { getMyNotifications, markNotificationAsRead, reportNotificationOpened } from '../../src/modules/dashboard/notification/NotificationAPI';

// The first render transforms the whole inbox tree; on a cold Jest cache that
// alone can exceed the 5s default even though the test itself takes ~2s.
jest.setTimeout(30000);

const mockNavigate = jest.fn();
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }) }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-linear-gradient', () => require('react-native').View);
jest.mock('@d11/react-native-fast-image', () => Object.assign(() => null, {
  cacheControl: { web: 'web' },
  resizeMode: { contain: 'contain' },
}));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { card: '#fff', text: '#111', secondaryText: '#555' } }),
}));
jest.mock('../../src/query/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn() } }));
jest.mock('../../src/modules/ecommerce/components/ItemCardAddress/AddressHeader', () => () => null);
jest.mock('../../src/modules/common/notifications/chatNotificationTarget', () => ({ openConversationIfOwned: jest.fn() }));
jest.mock('../../src/modules/dashboard/notification/NotificationAPI', () => ({
  getMyNotifications: jest.fn(),
  getNotificationBadge: jest.fn(async () => ({ count: 1 })),
  getNotificationBadgeByCategory: jest.fn(async () => ({ success: true, count: 1, byCategory: { offers: 1, orders: 0, rewards: 0, activity: 0 } })),
  INBOX_TABS: ['all', 'offers', 'orders', 'rewards', 'activity'],
  markNotificationAsRead: jest.fn(async () => ({})),
  reportNotificationOpened: jest.fn(async () => ({})),
  NOTIFICATION_PAGE_SIZE: 20,
}));
jest.mock('../../src/config/apiConfig', () => ({ SERVER_URL: 'https://rewardplanners.com' }));

const artwork = 'https://cdn.rewardplanners.com/public/notifications/offers.jpg';
const item = {
  notification_id: 1,
  title: 'Weekend reward offers',
  message: 'Redeem your points.',
  metadata: JSON.stringify({ image_url: artwork, destination_type: 'product', destination_id: 24 }),
  module: 'ecommerce',
  type: 'promotion',
  priority: 'normal',
  is_read: 0,
  created_at: '2026-11-19T08:00:00',
};

describe('Android notification inbox', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const originalPlatform = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    (getMyNotifications as jest.Mock).mockResolvedValue({ success: true, data: [item] });
  });
  afterEach(async () => {
    await act(async () => tree?.unmount());
    Platform.OS = originalPlatform;
  });

  it('renders the persisted image, uses one card action and marks the row read', async () => {
    await act(async () => { tree = TestRenderer.create(<Inbox />); });
    const image = tree.root.findByType(FastImage);
    expect(image.props.source.uri).toBe(artwork);
    expect(image.props.resizeMode).toBe('contain');
    const card = tree.root.findAllByType(TouchableOpacity)
      .find(node => node.findAllByType(FastImage).length > 0)!;
    await act(async () => {
      card.props.onPress();
      card.props.onPress();
    });
    expect(markNotificationAsRead).toHaveBeenCalledWith(1);
    expect(markNotificationAsRead).toHaveBeenCalledTimes(1);
    expect(reportNotificationOpened).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ProductModule', params: { screen: 'ProductDescription', params: { productId: 24 } },
    });
    expect(tree.root.findByType(FlatList).props.data[0].is_read).toBe(1);
  });

  it('removes the image slot on load failure', async () => {
    await act(async () => { tree = TestRenderer.create(<Inbox />); });
    await act(async () => tree.root.findByType(FastImage).props.onError());
    expect(tree.root.findAllByType(FastImage)).toHaveLength(0);
    expect(tree.root.findByType(FlatList).props.data[0].title).toBe(item.title);
  });

  it('shows the tabs with per-tab unread counts and loads one tab with its own paging', async () => {
    const offer = { ...item, inbox_category: 'offers' };
    const order = { ...item, notification_id: 2, title: 'Payment received', module: 'ecommerce', type: 'order_paid', metadata: null, inbox_category: 'orders' };
    (getMyNotifications as jest.Mock).mockResolvedValue({ success: true, data: [order, offer] });
    await act(async () => { tree = TestRenderer.create(<Inbox />); });
    expect(getMyNotifications).toHaveBeenLastCalledWith({ category: 'all' });
    const tab = (name: string) => tree.root.findByProps({ testID: `notification-tab-${name}` });
    expect(['all', 'offers', 'orders', 'rewards', 'activity'].every(name => tab(name))).toBe(true);
    expect(tab('all').props.accessibilityState).toEqual({ selected: true });
    expect(tab('offers').props.accessibilityLabel).toBe('notifications:tabOffers, 1 notifications:unread');

    (getMyNotifications as jest.Mock).mockResolvedValue({ success: true, data: [offer] });
    await act(async () => tab('offers').props.onPress());
    expect(getMyNotifications).toHaveBeenLastCalledWith({ category: 'offers' });
    expect(tab('offers').props.accessibilityState).toEqual({ selected: true });
    expect(tree.root.findByType(FlatList).props.data.map((row: any) => row.notification_id)).toEqual([1]);

    // Paging stays inside the selected tab.
    (getMyNotifications as jest.Mock).mockResolvedValue({ success: true, data: Array.from({ length: 20 }, (_, i) => ({ ...offer, notification_id: 100 - i })) });
    await act(async () => tab('all').props.onPress());
    await act(async () => tab('offers').props.onPress());
    await act(async () => tree.root.findByType(FlatList).props.onEndReached());
    expect(getMyNotifications).toHaveBeenLastCalledWith({ beforeId: 81, category: 'offers' });
  });

  it('labels cards for screen readers and shows a CTA only when the card has a destination', async () => {
    Platform.OS = 'ios';
    const order = { ...item, notification_id: 2, title: 'Payment received', message: 'Order paid.', module: 'wallet', type: 'order_reward_earned', metadata: JSON.stringify({ destination_type: 'wallet' }), inbox_category: 'rewards' };
    const plain = { ...item, notification_id: 3, title: 'Password changed', message: 'Done.', module: 'common', type: 'password_changed', metadata: null, inbox_category: 'activity' };
    (getMyNotifications as jest.Mock).mockResolvedValue({ success: true, data: [order, plain] });
    await act(async () => { tree = TestRenderer.create(<Inbox />); });
    const cards = tree.root.findAll(node => node.type === TouchableOpacity && /Payment received|Password changed/.test(String(node.props.accessibilityLabel)));
    expect(cards.map(card => card.props.accessibilityLabel)).toEqual([
      expect.stringMatching(/^notifications:unread. Payment received. Order paid. /),
      expect.stringMatching(/^notifications:unread. Password changed. Done. /),
    ]);
    // Host nodes only: findAllByProps also matches the composite <Text> wrapper.
    const cta = (card: TestRenderer.ReactTestInstance) =>
      card.findAll(node => typeof node.type === 'string' && node.props.testID === 'notification-cta');
    expect(cta(cards[0])).toHaveLength(1);
    expect(cta(cards[1])).toHaveLength(0);
  });

  it('shows every row under a tab when an older backend sends no inbox_category', async () => {
    await act(async () => { tree = TestRenderer.create(<Inbox />); });
    (getMyNotifications as jest.Mock).mockResolvedValue({ success: true, data: [item] });
    await act(async () => tree.root.findByProps({ testID: 'notification-tab-rewards' }).props.onPress());
    expect(tree.root.findByType(FlatList).props.data).toHaveLength(1);
  });

  it('keeps an iOS row compact', async () => {
    Platform.OS = 'ios';
    await act(async () => { tree = TestRenderer.create(<Inbox />); });
    expect(tree.root.findAllByType(FastImage)).toHaveLength(0);
  });
});
