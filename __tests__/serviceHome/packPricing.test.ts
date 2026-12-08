jest.mock('../../src/modules/services/api/BundleAPI', () => ({}));
jest.mock('../../src/modules/services/api/ServiceAPI', () => ({}));

const { resolveBundleTotals } = require('../../src/modules/services/component/screens/PackScreen');

const bundle = { id: 1, name: 'New Home Set Up Pack', description: '', banner_image: '', bundle_price: '2999.00', original_price: '4700.00' };

describe('bundle detail totals', () => {
  it('shows what checkout charges (live local response), not the listed bundle price', () => {
    // GET /v1/service-bundle/bundle-detail/1 on 2026-12-02
    const totals = resolveBundleTotals({
      bundle,
      pricing: { total_price: 3800, bundle_price: 3800, savings: 0, offer_price: null } as never,
    });
    expect(totals).toEqual({ bundlePrice: 3800, originalPrice: 3800, individualPrice: 3800, savings: 0 });
  });

  it('uses a live bundle offer when there is one', () => {
    const totals = resolveBundleTotals({
      bundle,
      pricing: { total_price: 3800, bundle_price: 3800, savings: 500, offer_price: 3300 } as never,
    });
    expect(totals).toMatchObject({ bundlePrice: 3300, originalPrice: 3800, savings: 500 });
  });

  it('falls back to the listing columns only for a backend without pricing', () => {
    const totals = resolveBundleTotals({ bundle, pricing: undefined as never });
    expect(totals).toMatchObject({ bundlePrice: 2999, originalPrice: 4700 });
  });
});
