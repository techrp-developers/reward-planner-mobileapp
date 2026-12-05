import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import axios from 'axios';
import api from '../src/modules/common/auth/api/axios';
import { AuthProvider, useAuth } from '../src/modules/common/auth/context/AuthContext';
import { clearAuthToken } from '../src/modules/common/auth/api/AuthAPI';
import { secureDeleteItem } from '../src/modules/common/auth/services/secureStorage';

jest.mock('axios', () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock('react-native-device-info', () => ({ __esModule: true, default: {} }));
jest.mock('../src/modules/common/auth/api/axios', () => ({
  __esModule: true, default: { get: jest.fn() },
  API_BASE_URL: 'https://example.test', setSessionHandlers: jest.fn(),
}));
jest.mock('../src/modules/common/auth/api/AuthAPI', () => ({
  clearAuthToken: jest.fn(), persistAuthToken: jest.fn(),
}));
jest.mock('../src/modules/common/auth/services/secureStorage', () => ({
  secureGetItem: jest.fn(async () => 'saved-refresh-token'),
  secureSetItem: jest.fn(), secureDeleteItem: jest.fn(),
}));
jest.mock('../src/modules/common/auth/utils/jwtUtils', () => ({ isTokenExpiringSoon: () => false }));
jest.mock('../src/modules/ecommerce/api/TermsConditionAPI', () => ({
  fetchTermsStatus: jest.fn(async () => ({ terms_accepted: true })),
}));
jest.mock('../src/modules/chat/services/chatSocket', () => ({
  chatSocket: { connect: jest.fn(), disconnect: jest.fn() },
}));

let auth: ReturnType<typeof useAuth>;
let tree: ReactTestRenderer;
function Probe() { auth = useAuth(); return null; }

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  (axios.post as jest.Mock).mockResolvedValue({
    data: { accessToken: 'access-token', refreshToken: 'rotated-refresh-token' },
  });
});
afterEach(async () => {
  if (tree) await act(async () => tree.unmount());
  jest.useRealTimers();
});

test('restores the saved login after maintenance outlasts the normal retry limit', async () => {
  (api.get as jest.Mock).mockRejectedValue({ response: { status: 503, data: { maintenance: true } } });
  await act(async () => { tree = create(<AuthProvider><Probe /></AuthProvider>); });
  for (let attempt = 0; attempt < 6; attempt++) {
    await act(async () => { await jest.advanceTimersByTimeAsync(5000); });
  }
  expect(auth.isInitializing).toBe(true);
  expect(clearAuthToken).not.toHaveBeenCalled();
  expect(secureDeleteItem).not.toHaveBeenCalled();

  (api.get as jest.Mock).mockResolvedValue({ data: { success: true, data: { user_id: 42, name: 'User' } } });
  await act(async () => { await jest.advanceTimersByTimeAsync(5000); });
  expect(auth.isInitializing).toBe(false);
  expect(auth.isAuthenticated).toBe(true);
  expect(auth.user?.user_id).toBe(42);
  expect(auth.termsAccepted).toBe(true);
  expect(axios.post).toHaveBeenCalledTimes(1);
});

test('a revoked refresh token still clears the session', async () => {
  (axios.post as jest.Mock).mockRejectedValue({ response: { status: 401 } });
  await act(async () => { tree = create(<AuthProvider><Probe /></AuthProvider>); });
  expect(auth.isInitializing).toBe(false);
  expect(auth.isAuthenticated).toBe(false);
  expect(clearAuthToken).toHaveBeenCalledTimes(1);
  expect(secureDeleteItem).toHaveBeenCalledWith('@rewardsplanners_refresh_token');
});
