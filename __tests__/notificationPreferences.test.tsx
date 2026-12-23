import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { Switch, TouchableOpacity } from 'react-native';
import NotificationSettings from '../src/modules/dashboard/notification/NotificationSettings';
import api from '../src/modules/common/auth/api/axios';

jest.mock('../src/modules/common/auth/api/axios', () => ({
  __esModule: true, default: { get: jest.fn(), put: jest.fn() },
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn() }),
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }) }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
jest.mock('../src/modules/ecommerce/components/ItemCardAddress/AddressHeader', () => () => null);
jest.mock('../src/modules/common/notifications/NotificationPermissionPrompt', () => ({
  NotificationPermissionPrompt: () => null,
}));
jest.mock('../src/modules/common/notifications/pushDebug', () => ({ showDebugTestNotification: jest.fn() }));
jest.mock('../src/modules/common/notifications/pushRegistration', () => ({
  pushRegistrar: { getStatus: () => ({ state: 'registered' }) },
}));
jest.mock('../src/modules/common/notifications/pushDisplay', () => ({
  getChannelStates: jest.fn(async () => []),
}));
jest.mock('../src/modules/common/notifications/pushConfig', () => ({
  GENERAL_CHANNEL_ID: 'reward_planners_general',
  UPDATES_CHANNEL_ID: 'reward_planners_updates',
  KNOWN_CHANNEL_IDS: ['reward_planners_general'],
}));
jest.mock('../src/modules/common/notifications/pushPermission', () => ({
  getNotificationPermissionState: jest.fn(async () => 'granted'),
  openNotificationSystemSettings: jest.fn(),
  requestNotificationPermission: jest.fn(),
}));

const defaults = { language: 'en', marketing_enabled: false, engagement_enabled: false,
  quiet_hours_start: null, quiet_hours_end: null, stored: false };
let tree: ReactTestRenderer;
const response = (data: object) => ({ data: { success: true, data } });
const toggle = (label: string) => tree.root.findAllByType(Switch).find(n => n.props.accessibilityLabel === label)!;

beforeEach(() => {
  jest.clearAllMocks();
  (api.get as jest.Mock).mockResolvedValue(response(defaults));
});
afterEach(async () => {
  if (tree) await act(async () => tree.unmount());
  jest.restoreAllMocks();
});

test('loads without writing consent, and saves only the explicitly changed flag', async () => {
  await act(async () => { tree = create(<NotificationSettings />); });
  expect(api.get).toHaveBeenCalledWith('/v1/notification/preferences');
  expect(api.put).not.toHaveBeenCalled();
  expect(toggle('Offers & promotions').props.value).toBe(false);
  (api.put as jest.Mock).mockResolvedValue(response({ ...defaults, marketing_enabled: true, stored: true }));
  await act(async () => { await toggle('Offers & promotions').props.onValueChange(true); });
  expect(api.put).toHaveBeenLastCalledWith('/v1/notification/preferences', { marketing_enabled: true, consent_disclosure_version: 'notif-consent-2026-12' });
  expect(toggle('Offers & promotions').props.value).toBe(true);
  (api.put as jest.Mock).mockResolvedValue(response({ ...defaults, stored: true }));
  await act(async () => { await toggle('Offers & promotions').props.onValueChange(false); });
  expect(api.put).toHaveBeenLastCalledWith('/v1/notification/preferences', { marketing_enabled: false, consent_disclosure_version: 'notif-consent-2026-12' });
});

test('a failed save keeps consent off and reports the failure', async () => {
  await act(async () => { tree = create(<NotificationSettings />); });
  (api.put as jest.Mock).mockRejectedValue({ response: { status: 503 } });
  await act(async () => { await toggle('Offers & promotions').props.onValueChange(true); });
  expect(toggle('Offers & promotions').props.value).toBe(false);
  expect(JSON.stringify(tree.toJSON())).toContain('Could not save your choice. Please try again.');
});

test('quiet hours update both fields without granting consent', async () => {
  await act(async () => { tree = create(<NotificationSettings />); });
  (api.put as jest.Mock).mockResolvedValue(response({ ...defaults, quiet_hours_start: '22:00', quiet_hours_end: '07:00' }));
  await act(async () => { await tree.root.findAllByType(TouchableOpacity).find(n => n.props.accessibilityRole === 'radio' && n.props.children.props.children.startsWith('10 PM'))!.props.onPress(); });
  expect(api.put).toHaveBeenLastCalledWith('/v1/notification/preferences', { quiet_hours_start: '22:00', quiet_hours_end: '07:00' });
});

test('unavailable storage shows retry instead of editable default consent', async () => {
  (api.get as jest.Mock).mockRejectedValue({ response: { status: 503 } });
  await act(async () => { tree = create(<NotificationSettings />); });
  expect(tree.root.findAllByType(Switch)).toHaveLength(0);
  expect(JSON.stringify(tree.toJSON())).toContain('common:tryAgainSentence');
  expect(api.put).not.toHaveBeenCalled();
});
