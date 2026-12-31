import {
  festivalHome,
  festivalDetail,
  ink,
  remaining,
  selectListings,
} from '../src/modules/common/cms/festival';
import { getCmsPromotionPress } from '../src/modules/ecommerce/utils/cmsBannerNavigation';
import { cmsApi } from '../src/config/cmsApiClient';
jest.mock('../src/config/cmsApiClient', () => ({ cmsApi: { get: jest.fn() } }));
jest.mock('../src/modules/common/auth/api/axios', () => ({ get: jest.fn() }));

it.each(['product', 'service'] as const)(
  'opens a %s collection and requests its module only',
  async module => {
    const navigate = jest.fn();
    const id = module === 'product' ? 12 : 21;
    const press = getCmsPromotionPress({ navigate } as any, module, {
      redirect_link: 'rewardplanners://festival/' + id,
    } as any);
    press?.();
    press?.();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('FestivalCollection', { id, module });
    (cmsApi.get as jest.Mock).mockResolvedValue({ data: { data: [] } });
    await festivalHome(module);
    expect(cmsApi.get).toHaveBeenLastCalledWith('/content/festivals/active/' + module);
    await festivalDetail({ module, id });
    expect(cmsApi.get).toHaveBeenLastCalledWith('/content/festivals/active/' + module + '/' + id);
  },
);
it('keeps an image destination ahead of a collection fallback', () => {
  const navigate = jest.fn();
  getCmsPromotionPress(
    { navigate } as any,
    'product',
    { redirect_link: 'rewardplanners://festival/12' } as any,
    { target_type: 'product', target_id: 17 } as any,
  )?.();
  expect(navigate).toHaveBeenCalledWith('ProductDescription', { productId: 17 });
});
it('uses contrasting type and clamps the countdown', () => {
  expect(ink('#ffffff')).toBe('#000000');
  expect(ink('#331155')).toBe('#ffffff');
  expect(remaining(86401000, 0)).toBe('1d 00h 00m 01s');
  expect(remaining(1, 2)).toBe('00h 00m 00s');
});
it('sorts prices and filters without changing the manager order or pricing enquiry-only services as free', () => {
  const items = [
    { id: 1, title: 'Gift A', price: 900 },
    { id: 2, title: 'Gift B', price: null },
    { id: 3, title: 'Gift C', price: 400 },
  ];
  expect(selectListings(items, 'GIFT', 499, 1).map(v => v.id)).toEqual([3]);
  expect(selectListings(items, '', null, -1).map(v => v.id)).toEqual([1, 3, 2]);
  expect(items.map(v => v.id)).toEqual([1, 2, 3]);
});
