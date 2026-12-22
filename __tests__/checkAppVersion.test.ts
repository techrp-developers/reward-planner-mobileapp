jest.mock('../src/modules/common/auth/api/axios', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: { getVersion: () => '1.0.0', getBuildNumber: () => '1' },
}));

import api from '../src/modules/common/auth/api/axios';
import { checkAppVersion } from '../src/modules/common/versionupdate/checkAppVersion';

describe('maintenance browsing gate', () => {
  it.each([
    [0, 0, false],
    [0, 1, false],
    [1, 0, true],
    [1, 1, true],
    ['0', '1', false],
    ['1', '0', true],
  ])('maintenance=%s, drain=%s locks browsing=%s', async (maintenance, drain, blocked) => {
    (api.get as jest.Mock).mockResolvedValue({
      data: { success: true, data: { maintenance_mode: maintenance, drain_mode: drain } },
    });
    expect(await checkAppVersion()).toMatchObject({
      success: true, maintenance: blocked, drainMode: Number(drain) === 1,
    });
  });

  it('does not treat an unavailable status endpoint as confirmed recovery', async () => {
    (api.get as jest.Mock).mockRejectedValue(new Error('offline'));
    expect(await checkAppVersion()).toMatchObject({ success: false });
  });
});
