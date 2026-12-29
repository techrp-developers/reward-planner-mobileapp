import { Share } from 'react-native';
import { shareProduct, shareToken } from '../src/navigation/memberShares';
import api from '../src/modules/common/auth/api/axios';

jest.mock('../src/modules/common/auth/api/axios', () => ({ post: jest.fn() }));
jest.mock('../src/navigation/navigationRef', () => ({}));

const token = 'af'.repeat(24);
const url = 'https://rewardplanners.com/api/crm/v1/shares/' + token;

test('accepts only exact member links', () => {
  expect(shareToken(url)).toBe(token);
  expect(shareToken('rewardplanners://share/' + token)).toBe(token);
  for (const invalid of [url + '?id=3', url.slice(0, -1), url.replace('.com', '.com.example.org'), 'rewardplanners://login']) {
    expect(shareToken(invalid)).toBeNull();
  }
});

test('shares a generic message with the generated link', async () => {
  (api.post as jest.Mock).mockResolvedValue({ data: { url } });
  const sheet = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  await shareProduct(123);
  expect(api.post).toHaveBeenCalledWith('/v1/shares', { type: 'product', id: 123 });
  expect(sheet).toHaveBeenCalledWith({ message: 'For eligible colleagues only. Open in Reward Planners: ' + url });
  sheet.mockRestore();
});
