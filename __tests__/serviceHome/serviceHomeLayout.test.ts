import { Linking } from 'react-native';

import { parseServiceHomeLayout, parseHomeSection } from '../../src/modules/services/utils/serviceHomeLayout';
import { formatInr } from '../../src/modules/services/utils/formatInr';
import {
  discountPercentLabel,
  getBundlePriceDisplay,
  getServicePriceDisplay,
} from '../../src/modules/services/utils/servicePriceDisplay';
import { prefersLightText } from '../../src/modules/services/utils/colorContrast';
import type { HomeDestination, ServicePricing } from '../../src/modules/services/types/ServiceHomeTypes';

jest.mock('../../src/modules/services/api/ServiceAPI', () => ({
  getServiceByCategory: jest.fn(),
}));
jest.mock('../../src/modules/services/utils/serviceCache', () => ({ prefetchService: jest.fn() }));

const {
  isAllowedExternalUrl,
  navigateToDestination,
  openServiceCategory,
} = require('../../src/modules/services/hooks/useServiceHomeNavigation');
const { getServiceByCategory } = require('../../src/modules/services/api/ServiceAPI');

// ---- fixtures (shapes copied from the backend handoff, layout v15) ----
const pricing = (overrides: Record<string, unknown> = {}) => ({
  pricing_mode: 'legacy',
  pricing_version: 1,
  enquiry_only: false,
  cta: 'book',
  payable: '1000.00',
  regular_payable: '1000.00',
  offer_payable: null,
  discount_percent: null,
  payable_with_max_redemption: '850.00',
  max_reward_redemption: '150.00',
  max_redemption_is_conditional: true,
  gst_included: true,
  has_additional_fees: false,
  additional_fee_notice: null,
  can_redeem: true,
  can_earn: true,
  offer: null,
  ...overrides,
});
const service = (id: number, overrides: Record<string, unknown> = {}) => ({
  item_type: 'service',
  service_id: id,
  variant_id: id * 10,
  title: `Service ${id}`,
  image_url: `https://cdn.example.com/s${id}.png`,
  pricing: pricing(),
  navigation: { type: 'service', service_id: id },
  ...overrides,
});
const section = (key: string, renderer: string, items: unknown[], extra: Record<string, unknown> = {}) => ({
  section_key: key,
  renderer,
  title: key,
  subtitle: null,
  columns: 3,
  aspect_ratio: null,
  see_all: { enabled: false },
  items,
  ...extra,
});
const layout = (sections: unknown[], extra: Record<string, unknown> = {}) => ({
  schema_version: 1,
  version: 15,
  published_at: '2026-12-02T07:26:46.000Z',
  sections,
  ...extra,
});

const keys = (raw: unknown) => parseServiceHomeLayout(raw)?.sections.map(s => s.section_key);

describe('parseServiceHomeLayout', () => {
  const quick = section('quick_services', 'quick_picks_grid', [service(2)]);
  const explore = section('explore_services', 'category_grid', [
    { item_type: 'category', category_id: 7, title: 'Loans', icon_url: null, background_color: null,
      navigation: { type: 'service_category', category_id: 7, display_type: 'list' } },
  ]);
  const popular = section('popular_services', 'service_offer_cards', [service(9)], { aspect_ratio: '343:140' });

  it('keeps the server order', () => {
    expect(keys(layout([explore, quick, popular]))).toEqual(['explore_services', 'quick_services', 'popular_services']);
  });

  it('follows a reordered response', () => {
    expect(keys(layout([quick, explore, popular]))).toEqual(['quick_services', 'explore_services', 'popular_services']);
  });

  it('drops sections the manager removed (absent from the response)', () => {
    expect(keys(layout([explore, quick]))).toEqual(['explore_services', 'quick_services']);
  });

  it('treats an empty sections array as a valid layout, not a fallback', () => {
    const parsed = parseServiceHomeLayout(layout([]));
    expect(parsed).not.toBeNull();
    expect(parsed?.sections).toEqual([]);
  });

  it('returns null (legacy fallback) for missing, invalid or unsupported layouts', () => {
    expect(parseServiceHomeLayout(undefined)).toBeNull();
    expect(parseServiceHomeLayout('nope')).toBeNull();
    expect(parseServiceHomeLayout(layout([], { schema_version: 2 }))).toBeNull();
    expect(parseServiceHomeLayout({ schema_version: 1 })).toBeNull();
  });

  it('skips unknown renderers and featured_services without crashing', () => {
    expect(keys(layout([
      section('future', 'hologram_wall', [service(1)]),
      section('featured_services', 'service_carousel', [service(1)]),
      quick,
    ]))).toEqual(['quick_services']);
  });

  it('drops malformed items and sections, keeping the valid ones', () => {
    const parsed = parseServiceHomeLayout(layout([
      null,
      'garbage',
      section('bad key!', 'quick_picks_grid', [service(1)]),
      section('quick_services', 'quick_picks_grid', [
        service(2),
        { ...service(3), pricing: null },            // no pricing
        { ...service(4), service_id: 'x' },          // bad id
        { ...service(5), pricing: pricing({ payable: 'free' }) }, // bad amount
        42,
      ]),
      section('popular_services', 'service_offer_cards', [{ junk: true }]), // all items bad → hidden
    ]));
    expect(parsed?.sections.map(s => s.section_key)).toEqual(['quick_services']);
    const items = (parsed?.sections[0] as { items: Array<{ service_id: number }> }).items;
    expect(items.map(i => i.service_id)).toEqual([2]);
  });

  it('gives variants of one service distinct keys and drops exact duplicates', () => {
    const parsed = parseHomeSection(section('quick_services', 'quick_picks_grid', [
      service(2, { variant_id: 11 }),
      service(2, { variant_id: 12 }),
      service(2, { variant_id: 11 }),
    ]));
    expect((parsed as { items: Array<{ key: string }> }).items.map(i => i.key))
      .toEqual(['service-2-11', 'service-2-12']);
  });

  it('parses aspect ratios and See All', () => {
    const parsed = parseHomeSection(section('quick_services', 'quick_picks_grid', [service(2)], {
      aspect_ratio: '16:7',
      see_all: { enabled: true, total_items: 9, destination: { type: 'section', section_key: 'quick_services' } },
    }));
    expect(parsed?.aspect_ratio).toBeCloseTo(16 / 7);
    expect(parsed?.see_all).toEqual({
      enabled: true, total_items: 9, destination: { type: 'section', section_key: 'quick_services' },
    });
  });

  it('accepts CMS placements with content and hides expired or empty ones', () => {
    const content = { content_id: 3, content_type: 'image', image_url: 'https://cdn.example.com/p.png', status: 'active' };
    expect(keys(layout([
      { ...section('promotional_banner', 'promotional_banner', []), cms_zone: 'promotional_banner', content },
      { ...section('offers_banner', 'offers_banner', []), content: { ...content, status: 'expired' } },
      section('brand_promotional_banner', 'brand_promotional_banner', []),
    ]))).toEqual(['promotional_banner']);
  });

  it('defaults banners to text-in-artwork and requires an image', () => {
    const parsed = parseHomeSection(section('home_banners', 'banner_carousel', [
      { banner_id: 1, title: 'Pan', image_url: 'https://cdn.example.com/b.png', navigation: { type: 'service', service_id: 1 } },
      { banner_id: 2, title: 'No image', navigation: { type: 'service', service_id: 1 } },
    ]));
    const items = (parsed as { items: Array<{ banner_id: number; text_in_artwork: boolean }> }).items;
    expect(items).toHaveLength(1);
    expect(items[0].text_in_artwork).toBe(true);
  });
});

describe('destination validation', () => {
  const one = (item: unknown) =>
    (parseHomeSection(section('quick_services', 'quick_picks_grid', [item])) as { items: Array<{ navigation: unknown }> } | null)?.items ?? [];

  it('omits a service whose explicit destination is invalid instead of guessing one', () => {
    expect(one(service(2, { navigation: { type: 'service', service_id: 'x' } }))).toHaveLength(0);
    expect(one(service(2, { navigation: { type: 'teleport' } }))).toHaveLength(0);
    expect(one(service(2, { navigation: undefined }))).toHaveLength(0);
  });

  it('keeps explicit variant and enquiry destinations as sent', () => {
    expect(one(service(2, { navigation: { type: 'variant', service_id: 2, variant_id: 11 } }))[0].navigation)
      .toEqual({ type: 'variant', service_id: 2, variant_id: 11 });
    expect(one(service(5, { navigation: { type: 'enquiry', service_id: 5, variant_id: 7 } }))[0].navigation)
      .toEqual({ type: 'enquiry', service_id: 5, variant_id: 7 });
  });

  it('omits a bundle with an invalid destination', () => {
    const parsed = parseHomeSection(section('popular_offers', 'bundle_horizontal_cards', [{
      item_type: 'bundle', bundle_id: 1, title: 'Pack', navigation: { type: 'bundle' },
      pricing: { enquiry_only: false, from_price: '3800.00', price_basis: 'fixed_bundle' },
    }]));
    expect(parsed).toBeNull();
  });

  it('keeps a banner but disables its tap when the destination is invalid', () => {
    const parsed = parseHomeSection(section('home_banners', 'banner_carousel', [
      { banner_id: 1, image_url: 'https://cdn.example.com/b.png', navigation: { type: 'external_url', url: 'https://evil.example.com' } },
    ])) as { items: Array<{ navigation: unknown }> };
    expect(parsed.items[0].navigation).toBeNull();
  });

  it('switches See All off when its destination is invalid, rather than linking the section', () => {
    const parsed = parseHomeSection(section('quick_services', 'quick_picks_grid', [service(2)], {
      see_all: { enabled: true, total_items: 9, destination: { type: 'nowhere' } },
    }));
    expect(parsed?.see_all).toEqual({ enabled: false });
  });

  it('only accepts external URLs on the approved hosts', () => {
    const nav = (url: string) => one(service(2, { navigation: { type: 'external_url', url } }))[0]?.navigation ?? null;
    expect(nav('https://rewardplanners.com/offers')).toEqual({ type: 'external_url', url: 'https://rewardplanners.com/offers' });
    expect(nav('https://cdn.rewardplanners.com/x')).not.toBeNull();
    expect(nav('https://rewardplanners.com.evil.com/x')).toBeNull();
    expect(nav('http://rewardplanners.com/x')).toBeNull();
    expect(nav('https://rewardplanners.com:8443/x')).toBeNull();
  });
});

describe('formatInr', () => {
  it.each([
    ['900.00', '₹900'],
    ['708', '₹708'],
    ['2124.00', '₹2,124'],
    ['250.60', '₹250.60'],
    ['14160.00', '₹14,160'],
    ['1234567.5', '₹12,34,567.50'],
  ])('%s → %s', (input, expected) => {
    expect(formatInr(input)).toBe(expected);
  });

  it('rejects non-amounts instead of showing ₹0', () => {
    expect(formatInr('')).toBeNull();
    expect(formatInr('free')).toBeNull();
    expect(formatInr(null)).toBeNull();
    expect(formatInr('-5')).toBeNull();
  });
});

const parsedPricing = (overrides: Record<string, unknown>) =>
  (parseHomeSection(section('p', 'service_offer_cards', [service(1, { pricing: pricing(overrides) })])) as {
    items: Array<{ pricing: ServicePricing }>;
  }).items[0].pricing;

describe('service price display', () => {
  it('shows the struck regular price and backend discount for a live comparable offer', () => {
    const display = getServicePriceDisplay(parsedPricing({
      payable: '1300.00', regular_payable: '1500.00', offer_payable: '1300.00', discount_percent: 13,
    }));
    expect(display).toMatchObject({ kind: 'price', payable: '₹1,300', regular: '₹1,500', discountLabel: '13% OFF' });
  });

  it('hides the comparison when there is no discount_percent', () => {
    const display = getServicePriceDisplay(parsedPricing({ payable: '1000.00', regular_payable: '1500.00' }));
    expect(display).toMatchObject({ kind: 'price', payable: '₹1,000', regular: null, discountLabel: null });
  });

  it('never shows 100% OFF while something is still payable', () => {
    expect(discountPercentLabel(99.6, '1.00')).toBe(99);
    expect(discountPercentLabel(100, '1.00')).toBe(99);
    expect(discountPercentLabel(100, '0.00')).toBe(100);
    expect(discountPercentLabel(13.9, '1300.00')).toBe(13);
    expect(discountPercentLabel(0.4, '999.00')).toBeNull();
    const display = getServicePriceDisplay(parsedPricing({
      payable: '1.00', regular_payable: '1725.00', offer_payable: '1.00', discount_percent: 99.94,
    }));
    expect(display).toMatchObject({ payable: '₹1', regular: '₹1,725', discountLabel: '99% OFF' });
  });

  it('keeps decimal amounts exact', () => {
    expect(getServicePriceDisplay(parsedPricing({ payable: '250.60', regular_payable: '250.60' })))
      .toMatchObject({ payable: '₹250.60' });
  });

  it('labels the coins price as conditional', () => {
    expect(getServicePriceDisplay(parsedPricing({}))).toMatchObject({ coinsLabel: 'RP ₹850 with eligible RP coins' });
    expect(getServicePriceDisplay(parsedPricing({ can_redeem: false }))).toMatchObject({ coinsLabel: null });
  });

  it('shows the additional fee notice from the backend', () => {
    expect(getServicePriceDisplay(parsedPricing({
      has_additional_fees: true, additional_fee_notice: 'Government fees at actuals',
    }))).toMatchObject({ feeNotice: 'Government fees at actuals' });
  });

  it('never shows an amount for enquiry-only services', () => {
    const display = getServicePriceDisplay(parsedPricing({
      pricing_mode: 'enquiry_only', enquiry_only: true, cta: 'enquire', payable: undefined,
    }));
    expect(display).toEqual({ kind: 'enquiry', feeNotice: null });
  });
});

describe('bundle price display', () => {
  const bundle = (p: Record<string, unknown>) => {
    const parsed = parseHomeSection(section('popular_offers', 'bundle_horizontal_cards', [{
      item_type: 'bundle', bundle_id: 1, title: 'New Home Set Up Pack', label: 'BUNDLE SERVICES',
      navigation: { type: 'bundle', bundle_id: 1 }, pricing: p,
    }]));
    return (parsed as { items: Array<{ pricing: Parameters<typeof getBundlePriceDisplay>[0] }> } | null)?.items[0].pricing;
  };

  it('notes that an all-services total needs every service, and ignores listed_bundle_price', () => {
    const p = bundle({ enquiry_only: false, from_price: '3800.00', price_basis: 'all_services_selected', listed_bundle_price: '2999.00' });
    expect(getBundlePriceDisplay(p!)).toEqual({ kind: 'price', amount: '₹3,800', prefix: '', basisNote: 'with all services' });
  });

  it('shows a fixed bundle price plainly', () => {
    const p = bundle({ enquiry_only: false, from_price: '6499.00', price_basis: 'fixed_bundle' });
    expect(getBundlePriceDisplay(p!)).toEqual({ kind: 'price', amount: '₹6,499', prefix: '', basisNote: null });
  });

  it('shows enquiry bundles without an amount', () => {
    expect(getBundlePriceDisplay(bundle({ enquiry_only: true })!)).toEqual({ kind: 'enquiry' });
  });
});

describe('card text contrast', () => {
  it('uses light copy on dark manager colours and dark copy on pastels', () => {
    expect(prefersLightText('#510af5', '#14123B')).toBe(true);
    expect(prefersLightText('#DDF4FB', '#14123B')).toBe(false);
    expect(prefersLightText(null, '#14123B')).toBe(false);
    // Live Most Booked gradient (v25): sampled 30% along it, dark copy has ~5.6:1 contrast vs ~3.2:1 for white.
    expect(prefersLightText({ from: '#fd8bf4', to: '#510af5' }, '#14123B')).toBe(false);
    expect(prefersLightText({ from: '#1e1b4b', to: '#510af5' }, '#14123B')).toBe(true);
  });
});

describe('navigation', () => {
  const nav = () => ({ navigate: jest.fn() });

  it.each<[HomeDestination, string, Record<string, unknown> | undefined]>([
    [{ type: 'service', service_id: 2 }, 'ServiceDescription', { serviceId: 2, categoryId: undefined, variantId: undefined, title: 'T' }],
    [{ type: 'variant', service_id: 2, variant_id: 11 }, 'ServiceDescription', { serviceId: 2, variantId: 11, title: 'T' }],
    [{ type: 'enquiry', service_id: 5, variant_id: 7 }, 'ServiceDescription', { serviceId: 5, variantId: 7, title: 'T' }],
    [{ type: 'services', service_ids: [1, 2] }, 'ServiceHomeSection', { serviceIds: [1, 2], title: 'T' }],
    [{ type: 'bundle', bundle_id: 1 }, 'PackScreen', { bundleId: 1, title: 'T' }],
    [{ type: 'campaign', campaign_id: 4 }, 'ServiceCampaign', { campaignId: 4, title: 'T' }],
    [{ type: 'section', section_key: 'quick_services' }, 'ServiceHomeSection', { sectionKey: 'quick_services', title: 'T' }],
  ])('%j opens %s', (destination, route, params) => {
    const n = nav();
    expect(navigateToDestination(n, destination, 'T')).toBe(true);
    expect(n.navigate).toHaveBeenCalledWith(route, params);
  });

  it('opens details on the variant whose price the card showed', () => {
    const n = nav();
    navigateToDestination(n, { type: 'service', service_id: 2 }, 'T', { displayed: { service_id: 2, variant_id: 11 } });
    expect(n.navigate).toHaveBeenCalledWith('ServiceDescription', expect.objectContaining({ serviceId: 2, variantId: 11 }));
  });

  it('ignores a displayed variant from a different service, and never overrides an explicit variant', () => {
    const n = nav();
    navigateToDestination(n, { type: 'service', service_id: 3 }, 'T', { displayed: { service_id: 2, variant_id: 11 } });
    expect(n.navigate).toHaveBeenLastCalledWith('ServiceDescription', expect.objectContaining({ serviceId: 3, variantId: undefined }));
    navigateToDestination(n, { type: 'variant', service_id: 2, variant_id: 12 }, 'T', { displayed: { service_id: 2, variant_id: 11 } });
    expect(n.navigate).toHaveBeenLastCalledWith('ServiceDescription', expect.objectContaining({ variantId: 12 }));
  });

  it.each(['MF Planner', 'MF Calculator', 'Mutual Fund'])('opens %s in MF Planner', async title => {
    const n = nav();
    await openServiceCategory(n, { categoryId: 7, displayType: 'list', title });
    expect(n.navigate).toHaveBeenCalledWith('MutualFundCalculators');
  });

  it('opens a list category on the listing screen', async () => {
    const n = nav();
    await openServiceCategory(n, { categoryId: 7, displayType: 'list', title: 'Loans' });
    expect(n.navigate).toHaveBeenCalledWith('Government_Document_Screen', { categoryId: 7, title: 'Loans' });
  });

  it('opens a direct category straight on its service', async () => {
    getServiceByCategory.mockResolvedValueOnce({ type: 'direct', service: { id: 16 } });
    const n = nav();
    await openServiceCategory(n, { categoryId: 5, displayType: 'direct', title: 'MSEB Name Change' });
    expect(n.navigate).toHaveBeenCalledWith('ServiceDescription', { serviceId: 16, categoryId: 5, title: 'MSEB Name Change' });
  });

  it('only opens valid https external URLs', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const n = nav();
    expect(navigateToDestination(n, { type: 'external_url', url: 'https://rewardplanners.com/offer' })).toBe(true);
    expect(navigateToDestination(n, { type: 'external_url', url: 'http://rewardplanners.com' })).toBe(false);
    expect(navigateToDestination(n, { type: 'external_url', url: 'javascript:alert(1)' })).toBe(false);
    expect(open).toHaveBeenCalledTimes(1);
    expect(isAllowedExternalUrl('https://localhost')).toBe(false);
    expect(isAllowedExternalUrl('https://a..b.com')).toBe(false);
    expect(isAllowedExternalUrl('https://evil.com')).toBe(false);
    open.mockRestore();
  });
});
