import { guardTap, readTargetIds, resolveProductTarget } from '../productTargetRoute';

describe('resolveProductTarget', () => {
  it('opens details for one product and the offer list for several', () => {
    expect(resolveProductTarget({ targetType: 'product', targetIds: [41] }))
      .toEqual({ screen: 'ProductDescription', params: { productId: 41 } });
    expect(resolveProductTarget({ targetType: 'product', targetId: 7 }))
      .toEqual({ screen: 'ProductDescription', params: { productId: 7 } });
    expect(resolveProductTarget({ targetType: 'product', targetIds: [62, 41, 77], title: 'Xmas' }))
      .toEqual({ screen: 'ProductOffer', params: { productIds: [62, 41, 77], title: 'Xmas' } });
  });

  it('keeps admin order and drops duplicates / junk ids', () => {
    expect(readTargetIds([5, '3', 5, -1, 'x', 3, 9])).toEqual([5, 3, 9]);
    expect(readTargetIds('[8,2,8]')).toEqual([8, 2]);
    expect(readTargetIds(null, '12')).toEqual([12]);
    expect(resolveProductTarget({ targetType: 'product', targetIds: [4, 4] }))
      .toEqual({ screen: 'ProductDescription', params: { productId: 4 } });
  });

  it('maps category and subcategory, and falls back to the campaign list', () => {
    expect(resolveProductTarget({ targetType: 'category', targetId: 9, title: 'Beauty' }))
      .toEqual({ screen: 'Category', params: { categoryId: 9, title: 'Beauty' } });
    expect(resolveProductTarget({ targetType: 'subcategory', targetId: 3, contentId: 21, imageId: 4, title: 'T' }))
      .toEqual({ screen: 'CampaignProducts', params: { contentId: 21, imageId: 4, title: 'T' } });
    expect(resolveProductTarget({ targetType: 'product', contentId: 21, title: 'T' }))
      .toMatchObject({ screen: 'CampaignProducts' });
  });

  it('returns null when nothing is set or the type is not a product target', () => {
    expect(resolveProductTarget({ targetType: null })).toBeNull();
    expect(resolveProductTarget({ targetType: 'product' })).toBeNull();
    expect(resolveProductTarget({ targetType: 'service', targetId: 3 })).toBeNull();
  });
});

describe('guardTap', () => {
  it('ignores a fast second tap', () => {
    const fn = jest.fn();
    const tap = guardTap(fn);
    tap();
    tap();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
