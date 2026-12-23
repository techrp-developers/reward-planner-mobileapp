import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Switch, Text } from 'react-native';

jest.setTimeout(30000);

let mockFocus: (() => void) | null = null;
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn() }),
  // Captured so a test can simulate the screen regaining focus.
  useFocusEffect: (callback: () => void) => {
    mockFocus = callback;
    require('react').useEffect(callback, [callback]);
  },
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }) }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
jest.mock('../../src/modules/ecommerce/components/ItemCardAddress/AddressHeader', () => () => null);
jest.mock('../../src/modules/common/notifications/NotificationPermissionPrompt', () => ({
  NotificationPermissionPrompt: () => null,
}));
jest.mock('../../src/modules/common/notifications/pushDebug', () => ({ showDebugTestNotification: jest.fn() }));
jest.mock('../../src/modules/common/notifications/pushRegistration', () => ({
  pushRegistrar: { getStatus: () => ({ state: 'registered' }) },
}));
jest.mock('../../src/modules/common/notifications/pushDisplay', () => ({
  getChannelStates: jest.fn(async () => []),
}));
jest.mock('../../src/modules/common/notifications/pushConfig', () => ({
  GENERAL_CHANNEL_ID: 'reward_planners_general',
  UPDATES_CHANNEL_ID: 'reward_planners_updates',
  KNOWN_CHANNEL_IDS: ['reward_planners_general'],
}));
jest.mock('../../src/modules/common/notifications/pushPermission', () => ({
  getNotificationPermissionState: jest.fn(),
  openNotificationSystemSettings: jest.fn(),
  requestNotificationPermission: jest.fn(),
}));
jest.mock('../../src/modules/services/api/api', () => ({ BASE_API_URL: 'http://localhost:5000/v1' }));
jest.mock('../../src/modules/common/auth/api/AuthAPI', () => ({
  getAuthHeaders: jest.fn().mockResolvedValue({}),
  clearAuthToken: jest.fn(),
}));
jest.mock('../../src/modules/common/auth/api/axios', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), post: jest.fn() },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../src/modules/common/auth/api/axios';
import NotificationSettings from '../../src/modules/dashboard/notification/NotificationSettings';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../../src/modules/dashboard/notification/NotificationAPI';
import { getNotificationPermissionState } from '../../src/modules/common/notifications/pushPermission';
import { writeLanguagePreference } from '../../src/i18n/languageStorage';

const get = api.get as jest.Mock;
const put = api.put as jest.Mock;
const prefs = (patch: Record<string, unknown> = {}) => ({
  data: {
    success: true,
    data: {
      language: 'en',
      marketing_enabled: true,
      engagement_enabled: true,
      quiet_hours_start: null,
      quiet_hours_end: null,
      stored: true,
      ...patch,
    },
  },
});
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
};

let tree: TestRenderer.ReactTestRenderer;
const render = async () => {
  await act(async () => { tree = TestRenderer.create(<NotificationSettings />); });
};
const switchFor = (label: string) =>
  tree.root.findAllByType(Switch).find(node => node.props.accessibilityLabel === label)!;
const marketing = () => switchFor('Offers & promotions');
const engagement = () => switchFor('Engagement notifications');
// Host nodes only: findAllByProps also matches the composite <Text> wrapper.
const byTestId = (id: string) => tree.root.findAll(node => typeof node.type === 'string' && node.props.testID === id);
const texts = () => tree.root.findAllByType(Text).map(node => [].concat(node.props.children).join(''));

beforeEach(() => {
  jest.clearAllMocks();
  (getNotificationPermissionState as jest.Mock).mockResolvedValue('granted');
});
afterEach(async () => {
  await act(async () => tree?.unmount());
});

describe('Notification Settings: Marketing and Engagement display', () => {
  it('shows the backend default-on effective state for a user with no saved preference', async () => {
    get.mockResolvedValue(prefs({ stored: false }));
    await render();
    expect(marketing().props.value).toBe(true);
    expect(engagement().props.value).toBe(true);
  });

  it('keeps a saved Marketing OFF as OFF', async () => {
    get.mockResolvedValue(prefs({ marketing_enabled: false }));
    await render();
    expect(marketing().props.value).toBe(false);
    expect(engagement().props.value).toBe(true);
  });

  it('keeps a saved Engagement OFF as OFF', async () => {
    get.mockResolvedValue(prefs({ engagement_enabled: false }));
    await render();
    expect(marketing().props.value).toBe(true);
    expect(engagement().props.value).toBe(false);
  });

  it('never invents consent from a missing or non-boolean value', async () => {
    get.mockResolvedValue(prefs({ marketing_enabled: undefined, engagement_enabled: 'true', stored: false }));
    await render();
    expect(marketing().props.value).toBe(false);
    expect(engagement().props.value).toBe(false);
  });

  it('marks a switch with no saved choice as not set, from the server state or from stored=false', async () => {
    get.mockResolvedValue(prefs({ stored: false, marketing_enabled: false, engagement_enabled: false, marketing_state: 'not_configured', engagement_state: 'not_configured' }));
    await render();
    expect(byTestId('consent-not-set-marketing_enabled')).toHaveLength(1);
    expect(byTestId('consent-not-set-engagement_enabled')).toHaveLength(1);
    expect(marketing().props.value).toBe(false);
    await act(async () => tree.unmount());

    // An older backend sends no *_state: stored=false still means "not set".
    get.mockResolvedValue(prefs({ stored: false }));
    await render();
    expect(byTestId('consent-not-set-marketing_enabled')).toHaveLength(1);
    await act(async () => tree.unmount());

    get.mockResolvedValue(prefs({ marketing_state: 'on', engagement_state: 'off', engagement_enabled: false }));
    await render();
    expect(byTestId('consent-not-set-marketing_enabled')).toHaveLength(0);
    expect(byTestId('consent-not-set-engagement_enabled')).toHaveLength(0);
    expect(byTestId('consent-disclosure')).toHaveLength(1);
  });

  it('labels the server default quiet hours as the default window', async () => {
    get.mockResolvedValue(prefs({ quiet_hours_start: '21:00', quiet_hours_end: '08:00', quiet_hours_default: true }));
    await render();
    expect(texts()).toContain('notifications:quietHoursDefault 21:00–08:00');
  });

  it('keeps OS notification permission separate from backend preferences', async () => {
    (getNotificationPermissionState as jest.Mock).mockResolvedValue('denied');
    get.mockResolvedValue(prefs());
    await render();
    expect(texts()).toContain('Notifications are off');
    expect(marketing().props.value).toBe(true);
    expect(engagement().props.value).toBe(true);
    expect(put).not.toHaveBeenCalled();
  });
});

describe('Notification Settings: saving', () => {
  it('saves Marketing and Engagement independently, sending only the changed field', async () => {
    get.mockResolvedValue(prefs());
    put.mockResolvedValue(prefs({ marketing_enabled: false }));
    await render();

    await act(async () => { await marketing().props.onValueChange(false); });
    expect(put).toHaveBeenCalledTimes(1);
    // Only the changed switch, plus the version of the consent wording shown (server audit).
    expect(put).toHaveBeenCalledWith('/v1/notification/preferences', {
      marketing_enabled: false,
      consent_disclosure_version: 'notif-consent-2026-12',
    });
    expect(marketing().props.value).toBe(false);
    expect(engagement().props.value).toBe(true);
  });

  it('reverts and shows an error when the backend rejects the save', async () => {
    get.mockResolvedValue(prefs());
    put.mockResolvedValue({ data: { success: false, message: 'Validation failed' } });
    await render();

    await act(async () => { await engagement().props.onValueChange(false); });
    expect(engagement().props.value).toBe(true);
    expect(texts()).toContain('Could not save your choice. Please try again.');
  });

  it('reverts when the save fails on the network', async () => {
    get.mockResolvedValue(prefs({ marketing_enabled: false }));
    put.mockRejectedValue(Object.assign(new Error('offline'), { response: undefined }));
    await render();

    await act(async () => { await marketing().props.onValueChange(true); });
    expect(marketing().props.value).toBe(false);
    expect(texts()).toContain('Could not save your choice. Please try again.');
  });

  it('ignores a reload response that predates a successful save', async () => {
    get.mockResolvedValueOnce(prefs());
    await render();

    const save = deferred<any>();
    const staleLoad = deferred<any>();
    put.mockReturnValueOnce(save.promise);
    get.mockReturnValueOnce(staleLoad.promise);

    let saving!: Promise<void>;
    await act(async () => { saving = marketing().props.onValueChange(false); });
    await act(async () => { mockFocus?.(); }); // screen refocused while saving
    await act(async () => { save.resolve(prefs({ marketing_enabled: false })); await saving; });
    await act(async () => { staleLoad.resolve(prefs({ marketing_enabled: true })); });

    expect(marketing().props.value).toBe(false);
  });

  it('ignores an older load that finishes after a newer one', async () => {
    const first = deferred<any>();
    get.mockReturnValueOnce(first.promise).mockResolvedValueOnce(prefs({ engagement_enabled: false }));
    await render();
    await act(async () => { mockFocus?.(); });
    await act(async () => { first.resolve(prefs({ engagement_enabled: true })); });

    expect(engagement().props.value).toBe(false);
  });
});

describe('notification preference API contract', () => {
  it('rejects a load the backend reports as unsuccessful instead of showing both OFF', async () => {
    get.mockResolvedValue({ data: { success: false, message: 'Unavailable' } });
    await expect(getNotificationPreferences()).rejects.toMatchObject({ rejected: true });
  });

  it('rejects a save the backend reports as unsuccessful', async () => {
    put.mockResolvedValue({ data: { success: false } });
    await expect(updateNotificationPreferences({ marketing_enabled: true })).rejects.toMatchObject({ rejected: true });
  });

  it('does not touch notification preferences when the app language changes', async () => {
    await writeLanguagePreference(3, 'hi');
    expect(await AsyncStorage.getItem('@rewardsplanners/app-language/v1/3')).toBe('hi');
    expect(put).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });
});
