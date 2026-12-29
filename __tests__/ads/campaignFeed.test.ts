import { Platform } from 'react-native';
import { campaignBanner, linkedSplash } from '../../src/modules/ads/campaignShell';
import { changeOfferSession, claimOffer, fetchEmployeeOffers, sendChannelEvent } from '../../src/modules/ads/employeeOffersApi';

const mockGet = jest.fn();
const mockPost = jest.fn();
jest.mock('../../src/modules/common/auth/api/axios', () => ({
  __esModule: true, default: { get: (...args: any[]) => mockGet(...args), post: (...args: any[]) => mockPost(...args) },
}));

const channel = { ad_id: 1, source_id: 8, placement: 'home', ends: 5000, contentId: 90 };
const navbar = { ...channel, kind: 'navbar', color: '#000000', textColor: '#050505' };
const splash = { ...channel, kind: 'splash', page: 'app_launch', slot: 'promo_splash',
  platform: 'all', frequency: 'once_per_day', seconds: 5, src: 'https://example.org/a.jpg' };
const ad = { id: 4, ends: 5000, creative: { format: 'product', title: 'Tea', campaignType: 'IN_HOUSE' } };

beforeEach(() => {
  jest.clearAllMocks();
  changeOfferSession(1);
});
afterEach(() => { changeOfferSession(null); });

test('keeps wallet history separate and never caches the coupon code', async () => {
  mockGet.mockResolvedValue({ data: { wallet: [{ ...ad, claimed: 125, redeemed: 201, code: 'private' }],
    ads: [null, ad, { ...ad, id: 5, creative: { ...ad.creative, campaignType: 'EXTERNAL_ADVERTISER' } }] } });
  const feed = await fetchEmployeeOffers('offers');
  expect(feed.wallet[0]).toMatchObject({ claimed: 125, redeemed: 201, ends: 5000 });
  expect(JSON.stringify(feed)).not.toContain('private');
  expect(feed.ads.map(row => row.creative.sponsored)).toEqual([false, true]);
  expect((await fetchEmployeeOffers('home')).wallet).toEqual([]);
});

test('deduplicates a double claim but isolates late reads and codes on session change', async () => {
  let finish!: (value: unknown) => void;
  const delayed = new Promise(resolve => { finish = resolve; });
  mockPost.mockReturnValueOnce(delayed).mockResolvedValueOnce({ data: { code: 'second' } });
  mockGet.mockReturnValueOnce(delayed);
  const first = Promise.allSettled([claimOffer(1), claimOffer(1), fetchEmployeeOffers('home')]);
  expect(mockPost).toHaveBeenCalledTimes(1);
  changeOfferSession(null);
  changeOfferSession(2);
  await expect(claimOffer(1)).resolves.toBe('second');
  finish({ data: { code: 'first', ads: [ad] } });
  expect((await first).map(result => result.status)).toEqual(['rejected', 'rejected', 'rejected']);
  expect(mockPost).toHaveBeenCalledTimes(2);
});

test('accepts color-only navbars, repairs low contrast and handles missing artwork', async () => {
  mockGet.mockResolvedValue({ data: { channels: [navbar, { ...navbar, placement: 'shopping' }] } });
  const { channels } = await fetchEmployeeOffers('home');
  expect(channels).toHaveLength(1);
  expect(campaignBanner(channels[0])).toMatchObject({ bgColor: '#000000', textColor: '#FFFFFF' });
  expect(campaignBanner({ ...channels[0], color: 'oops' })).toBeNull();
  expect(campaignBanner({ ...channels[0], src: splash.src })?.scrim).toBeTruthy();
});

test('selects one live splash by slot and platform and attributes only actual channel events', async () => {
  mockGet.mockResolvedValue({ data: { channels: [navbar, splash] } });
  const { channels } = await fetchEmployeeOffers('home');
  const selected = linkedSplash(channels, 'android', 4999);
  expect(selected).toMatchObject({ placement_id: 8, content_id: 90,
    display: { frequency_rule: 'once_per_day', display_seconds: 5 } });
  expect(linkedSplash(channels, 'ios', 5000)).toBeNull();
  expect(linkedSplash([{ ...channels[1], platform: 'ios' }], 'android', 1)).toBeNull();
  expect(linkedSplash([{ ...channels[1], slot: 'other' }], 'ios', 1)).toBeNull();
  expect(mockPost).not.toHaveBeenCalled();
  mockPost.mockResolvedValue({ data: { success: true } });
  await sendChannelEvent(channels[1], 'view');
  expect(mockPost).toHaveBeenCalledWith('/v1/employee-offers/1/view', {
    kind: 'splash', source_id: 8, placement: 'home', platform: Platform.OS,
  });
});
