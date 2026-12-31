import React from 'react';
import { PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TestRenderer, { act } from 'react-test-renderer';

import DynamicServiceHome from '../../src/modules/services/component/home/DynamicServiceHome';
import ServiceHomeSectionScreen from '../../src/modules/services/component/screens/ServiceHomeSectionScreen';
import {
  computePackedTopYMap,
  computePinnedPreviewLayout,
  computePinnedSectionHoverIndex,
} from '../../src/modules/services/component/home/DraggableServiceSectionList';
import {
  computeCarouselTargetIndex,
} from '../../src/modules/services/component/home/DraggableServiceCarousel';
import {
  computeGridCellDelta,
  computeGridHoverIndex,
} from '../../src/modules/services/component/home/DraggableServiceItemGrid';
import { HOME_SECTION_GAP } from '../../src/modules/services/component/home/HomeSectionHeader';
import { setActiveAuthUserId } from '../../src/modules/common/auth/utils/activeUserId';
import type { HomeSection, ServiceHomeLayout } from '../../src/modules/services/types/ServiceHomeTypes';
import {
  buildPinnedInterleavedOrder,
  getServiceHomeLayoutStorageKey,
  isLegacyServiceBannerKey,
  isServiceBannerRenderer,
  loadServiceHomeLayout,
  mergeOrderWithCandidates,
  moveServiceArrayItem,
  normalizeServiceHomeLayout,
  orderSectionItemsByKey,
  reorderWithPinnedSlots,
  resetServiceHomeLayout,
  saveServiceHomeLayout,
} from '../../src/modules/services/utils/serviceHomeLayoutPrefs';

const mockOpenDestination = jest.fn();
const mockGetServiceHomeSection = jest.fn();
const mockGetAllServicesCatalog = jest.fn().mockResolvedValue([]);
const mockGetServiceHome = jest.fn().mockResolvedValue({ data: [], layout: null });

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    canGoBack: () => true,
    getState: () => ({ index: 1, routes: [{ name: 'Home' }, { name: 'ServiceHomeSection' }] }),
  }),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? _key,
  }),
}));

jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

jest.mock('../../src/bottombar/BottomTabs', () => ({ TAB_BAR_HEIGHT: 64 }));
jest.mock('../../src/bottombar/BottomTabsInsetContext', () => ({ useBottomTabsInset: () => 24 }));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: false,
    theme: { background: '#FFFFFF', text: '#111827' },
  }),
}));

jest.mock('../../src/modules/common/components/CachedImage', () => {
  const { View: RNView } = require('react-native');
  return function MockCachedImage(props: Record<string, unknown>) {
    return <RNView {...props} />;
  };
});

jest.mock('../../src/modules/services/hooks/useServiceHomeNavigation', () => ({
  useServiceHomeNavigation: () => mockOpenDestination,
  isMutualFundCategory: () => false,
}));

jest.mock('../../src/modules/services/api/ServiceAPI', () => ({
  getAllServiceCategories: jest.fn().mockResolvedValue([]),
  getServiceByCategory: jest.fn().mockResolvedValue(null),
  getServiceHome: (...args: unknown[]) => mockGetServiceHome(...args),
  getServiceHomeSection: (...args: unknown[]) => mockGetServiceHomeSection(...args),
  getAllServicesCatalog: (...args: unknown[]) => mockGetAllServicesCatalog(...args),
}));

jest.mock('../../src/modules/ecommerce/components/home/PromotionalBanner', () => {
  const { Text: RNText, View: RNView } = require('react-native');
  return function MockPromotionalBanner({ content, zone }: { content?: { title?: string } | null; zone?: string }) {
    if (!content) return null;
    return (
      <RNView testID={`cms-${zone ?? 'promo'}`}>
        <RNText>{content.title ?? 'Promo'}</RNText>
      </RNView>
    );
  };
});

jest.mock('../../src/modules/ecommerce/components/home/OffersBanner', () => {
  const { Text: RNText, View: RNView } = require('react-native');
  return function MockOffersBanner({ moduleContent }: { moduleContent?: { offers_banner?: { title?: string } | null } }) {
    const entry = moduleContent?.offers_banner;
    if (!entry) return null;
    return (
      <RNView testID="cms-offers">
        <RNText>{entry.title ?? 'Offer Banner'}</RNText>
      </RNView>
    );
  };
});

const pricing = () => ({
  pricing_mode: 'legacy' as const,
  pricing_version: 1,
  enquiry_only: false,
  cta: 'book' as const,
  payable: '499.00',
  regular_payable: '699.00',
  offer_payable: null,
  discount_percent: 28,
  payable_with_max_redemption: '450.00',
  max_reward_redemption: '49.00',
  max_redemption_is_conditional: false,
  gst_included: true,
  has_additional_fees: false,
  additional_fee_notice: null,
  can_redeem: true,
  can_earn: true,
  offer: null,
});

function buildSampleLayout(): ServiceHomeLayout {
  const sections: HomeSection[] = [
    {
      section_key: 'hero_banner',
      renderer: 'banner_carousel',
      title: 'Top Hero Banner',
      subtitle: null,
      columns: 1,
      aspect_ratio: 16 / 7,
      see_all: { enabled: false },
      items: [
        {
          key: 'banner_1',
          item_type: 'banner',
          title: 'Hero Promo',
          subtitle: null,
          cta_label: null,
          image_url: 'https://cdn.example.com/banner1.png',
          text_in_artwork: false,
          navigation: { type: 'none' },
        },
      ],
    },
    {
      section_key: 'explore_services',
      renderer: 'category_grid',
      title: 'Explore Services',
      subtitle: null,
      columns: 3,
      aspect_ratio: null,
      see_all: { enabled: true, total_items: 4, destination: { type: 'section', section_key: 'explore_services' } },
      items: [
        { key: 'cat_mf', item_type: 'category', category_id: 1, title: 'Mutual Fund', subtitle: null, icon_url: null, background_color: null, navigation: { type: 'mutual_fund_calculators' } },
        { key: 'cat_gov', item_type: 'category', category_id: 2, title: 'Govt Doc', subtitle: null, icon_url: null, background_color: null, navigation: { type: 'service_category', category_id: 2, display_type: 'list' } },
        { key: 'cat_ins', item_type: 'category', category_id: 3, title: 'Insurance', subtitle: null, icon_url: null, background_color: null, navigation: { type: 'service_category', category_id: 3, display_type: 'list' } },
        { key: 'cat_tax', item_type: 'category', category_id: 4, title: 'Tax Filing', subtitle: null, icon_url: null, background_color: null, navigation: { type: 'service_category', category_id: 4, display_type: 'list' } },
      ],
    },
    {
      section_key: 'mid_promo_banner',
      renderer: 'promotional_banner',
      title: 'Mid Promo Placement',
      subtitle: null,
      columns: 1,
      aspect_ratio: null,
      see_all: { enabled: false },
      content: {
        placement: 'promotional_banner',
        module: 'service',
        content_id: 90,
        title: 'Mid Screen Ad',
        subtitle: null,
        cta_label: null,
        redirect_type: 'none',
        redirect_target: null,
        content_type: 'image',
        color_value: null,
        image_url: 'https://cdn.example.com/mid-ad.png',
        display_mode: 'single',
        images: [],
        updated_at: '2026-12-28T00:00:00Z',
      },
      items: [],
    },
    {
      section_key: 'quick_services',
      renderer: 'quick_picks_grid',
      title: 'Quick Picks',
      subtitle: null,
      columns: 3,
      aspect_ratio: null,
      see_all: { enabled: true, total_items: 3, destination: { type: 'section', section_key: 'quick_services' } },
      items: [
        { key: 'qp_pan', item_type: 'service', service_id: 11, variant_id: 1, title: 'PAN Card', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service', service_id: 11 } },
        { key: 'qp_pass', item_type: 'service', service_id: 12, variant_id: 2, title: 'Passport', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service', service_id: 12 } },
        { key: 'qp_dom', item_type: 'service', service_id: 13, variant_id: 3, title: 'Domicile', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service', service_id: 13 } },
      ],
    },
    {
      section_key: 'exclusive_offers',
      renderer: 'service_carousel',
      title: 'Exclusive Offers',
      subtitle: null,
      columns: null,
      aspect_ratio: null,
      see_all: { enabled: false },
      items: [
        { key: 'offer_1', item_type: 'service', service_id: 21, variant_id: 1, title: 'Home Audit', subtitle: null, cta_label: 'Book', image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service', service_id: 21 } },
        { key: 'offer_2', item_type: 'service', service_id: 22, variant_id: 2, title: 'Legal Consult', subtitle: null, cta_label: 'Book', image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service', service_id: 22 } },
      ],
    },
    {
      section_key: 'bundles',
      renderer: 'bundle_horizontal_cards',
      title: 'Bundle Services',
      subtitle: null,
      columns: null,
      aspect_ratio: null,
      see_all: { enabled: false },
      items: [
        {
          key: 'bundle_a',
          item_type: 'bundle',
          bundle_id: 1,
          title: 'Starter Kit',
          subtitle: null,
          label: null,
          service_count: 3,
          cta_label: 'View Package',
          image_url: null,
          services: ['A', 'B', 'C'],
          pricing: {
            pricing_mode: 'legacy',
            pricing_version: 1,
            enquiry_only: false,
            bundle_price: '999.00',
            listed_bundle_price: '999.00',
            from_price: null,
            discount_percent: 10,
            individual_total: '1100.00',
            savings: '101.00',
            payable_with_max_redemption: '900.00',
            max_reward_redemption: '99.00',
            max_redemption_is_conditional: false,
            can_redeem: true,
            can_earn: true,
            gst_included: true,
          },
          navigation: { type: 'bundle', bundle_id: 1 },
        },
        {
          key: 'bundle_b',
          item_type: 'bundle',
          bundle_id: 2,
          title: 'Family Shield',
          subtitle: null,
          label: null,
          service_count: 4,
          cta_label: 'View Package',
          image_url: null,
          services: ['X', 'Y', 'Z', 'W'],
          pricing: {
            pricing_mode: 'legacy',
            pricing_version: 1,
            enquiry_only: false,
            bundle_price: '1999.00',
            listed_bundle_price: '1999.00',
            from_price: null,
            discount_percent: 15,
            individual_total: '2400.00',
            savings: '401.00',
            payable_with_max_redemption: '1800.00',
            max_reward_redemption: '199.00',
            max_redemption_is_conditional: false,
            can_redeem: true,
            can_earn: true,
            gst_included: true,
          },
          navigation: { type: 'bundle', bundle_id: 2 },
        },
      ],
    },
  ];

  return {
    schema_version: 1,
    version: 1,
    published_at: '2026-12-28T00:00:00Z',
    sections,
  };
}

function collectTexts(node: TestRenderer.ReactTestInstance): string[] {
  const result: string[] = [];
  node.findAll((el) => String(el.type) === 'Text').forEach((el) => {
    const joined = el.children
      .filter((c) => typeof c === 'string' || typeof c === 'number')
      .map(String)
      .join('');
    if (joined) result.push(joined);
  });
  return result;
}

describe('serviceHomeLayoutPrefs + pinned banner placement rules', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('classifies dynamic and legacy banner/ad placements separately from movable service sections', () => {
    expect(isServiceBannerRenderer('banner_carousel')).toBe(true);
    expect(isServiceBannerRenderer('promotional_banner')).toBe(true);
    expect(isServiceBannerRenderer('brand_promotional_banner')).toBe(true);
    expect(isServiceBannerRenderer('offers_banner')).toBe(true);

    expect(isServiceBannerRenderer('category_grid')).toBe(false);
    expect(isServiceBannerRenderer('quick_picks_grid')).toBe(false);
    expect(isServiceBannerRenderer('service_offer_cards')).toBe(false);
    expect(isServiceBannerRenderer('service_carousel')).toBe(false);
    expect(isServiceBannerRenderer('bundle_horizontal_cards')).toBe(false);

    expect(isLegacyServiceBannerKey('slider')).toBe(true);
    expect(isLegacyServiceBannerKey('offersBanner')).toBe(true);
    expect(isLegacyServiceBannerKey('campaigns')).toBe(true);
    expect(isLegacyServiceBannerKey('banner')).toBe(true);

    expect(isLegacyServiceBannerKey('services')).toBe(false);
    expect(isLegacyServiceBannerKey('quickServices')).toBe(false);
    expect(isLegacyServiceBannerKey('mostBooked')).toBe(false);
    expect(isLegacyServiceBannerKey('exclusiveOffers')).toBe(false);
    expect(isLegacyServiceBannerKey('bundles')).toBe(false);
  });

  it('keeps banners anchored in their slots while movable sections reorder across them', () => {
    const slots = [
      { key: 'hero_banner', pinned: true },
      { key: 'explore_services', pinned: false },
      { key: 'mid_promo_banner', pinned: true },
      { key: 'quick_services', pinned: false },
      { key: 'bundles', pinned: false },
    ];

    // Move 'bundles' (movableIdx = 2) to top movable slot (movableIdx = 0)
    const { nextItems, nextMovableOrder } = reorderWithPinnedSlots(
      slots,
      (s) => s.key,
      (s) => s.pinned,
      2,
      0,
    );

    expect(nextMovableOrder).toEqual(['bundles', 'explore_services', 'quick_services']);
    expect(nextItems.map((s) => s.key)).toEqual([
      'hero_banner',      // pinned slot 0 unchanged
      'bundles',          // moved to movable slot 0
      'mid_promo_banner', // pinned slot 2 unchanged
      'explore_services', // shifted to movable slot 1
      'quick_services',   // shifted to movable slot 2
    ]);

    // Newly published server sections append cleanly after saved movable ones
    const rebuilt = buildPinnedInterleavedOrder(
      [...slots, { key: 'most_booked', pinned: false }],
      (s) => s.key,
      (s) => s.pinned,
      nextMovableOrder,
    );
    expect(rebuilt.map((s) => s.key)).toEqual([
      'hero_banner',
      'bundles',
      'mid_promo_banner',
      'explore_services',
      'quick_services',
      'most_booked',
    ]);
  });

  it('reorders items within a section and merges server additions', () => {
    const items = ['a', 'b', 'c', 'd'];
    expect(moveServiceArrayItem(items, 2, 0)).toEqual(['c', 'a', 'b', 'd']);
    expect(moveServiceArrayItem(items, 0, 99)).toEqual(items);

    const merged = mergeOrderWithCandidates(['c', 'removed', 'a'], ['a', 'b', 'c', 'd']);
    expect(merged).toEqual(['c', 'a', 'b', 'd']);

    const objects = [{ id: 'x' }, { id: 'y' }, { id: 'z' }];
    expect(orderSectionItemsByKey(objects, (o) => o.id, ['z', 'x']).map((o) => o.id)).toEqual([
      'z',
      'x',
      'y',
    ]);
  });

  it('persists layout preferences separately per user ID and recovers cleanly from invalid JSON', async () => {
    expect(getServiceHomeLayoutStorageKey(101)).toBe('@rewardsplanners_service_home_layout_v1:101');
    expect(getServiceHomeLayoutStorageKey(null)).toBe('@rewardsplanners_service_home_layout_v1:guest');

    await saveServiceHomeLayout(
      {
        movableSectionOrder: ['quick_services', 'explore_services'],
        itemOrderBySection: { quick_services: ['qp_dom', 'qp_pan'] },
      },
      101,
    );

    const loaded101 = await loadServiceHomeLayout(101);
    expect(loaded101).toEqual({
      movableSectionOrder: ['quick_services', 'explore_services'],
      itemOrderBySection: { quick_services: ['qp_dom', 'qp_pan'] },
    });

    const loadedOther = await loadServiceHomeLayout(202);
    expect(loadedOther).toEqual({ movableSectionOrder: [], itemOrderBySection: {} });

    await AsyncStorage.setItem(getServiceHomeLayoutStorageKey(101), '{bad-json');
    expect(await loadServiceHomeLayout(101)).toEqual({ movableSectionOrder: [], itemOrderBySection: {} });

    expect(normalizeServiceHomeLayout({ movableSectionOrder: ['a', '', 'a'], itemOrderBySection: { s: ['k1', 'k1', 12] } })).toEqual({
      movableSectionOrder: ['a'],
      itemOrderBySection: { s: ['k1'] },
    });

    await resetServiceHomeLayout(101);
    expect(await loadServiceHomeLayout(101)).toEqual({ movableSectionOrder: [], itemOrderBySection: {} });
  });
});

describe('Services Home geometry & spacing calculations', () => {
  it('packs vertical coordinates with uniform HOME_SECTION_GAP and skips empty (0px) CMS placements', () => {
    const slots = [
      { key: 'hero_banner', pinned: true },
      { key: 'empty_cms', pinned: true },
      { key: 'explore_services', pinned: false },
      { key: 'mid_promo', pinned: true },
      { key: 'quick_services', pinned: false },
    ];
    const frames = {
      hero_banner: { y: 0, height: 160 },
      empty_cms: { y: 160, height: 0 },
      explore_services: { y: 184, height: 220 },
      mid_promo: { y: 428, height: 120 },
      quick_services: { y: 572, height: 200 },
    };

    const tops = computePackedTopYMap(slots, frames, HOME_SECTION_GAP);
    expect(tops).toEqual({
      hero_banner: 0,
      empty_cms: 184,
      explore_services: 184,
      mid_promo: 184 + 220 + 24,
      quick_services: 184 + 220 + 24 + 120 + 24,
    });
  });

  it('keeps middle banner pinned while swapping movable sections around it with exact uniform gaps', () => {
    const slots = [
      { key: 'hero_banner', pinned: true },
      { key: 'explore_services', pinned: false }, // height 220
      { key: 'mid_promo', pinned: true },         // height 100
      { key: 'quick_services', pinned: false },   // height 180
    ];
    const frames = {
      hero_banner: { y: 0, height: 150 },
      explore_services: { y: 174, height: 220 },
      mid_promo: { y: 418, height: 100 },
      quick_services: { y: 542, height: 180 },
    };
    const origins = computePackedTopYMap(slots, frames, 24);

    // Drag quick_services (movableIdx = 1, origin 542) upward by dy = -340 (top = 202, well into explore_services!)
    const hoverIdx = computePinnedSectionHoverIndex(slots, origins, frames, 1, -340);
    expect(hoverIdx).toBe(0);

    const preview = computePinnedPreviewLayout(slots, origins, frames, 24, 1, hoverIdx);
    // In preview layout: hero (150) +24 -> quick (180) +24 -> mid_promo (100) +24 -> explore (220)
    expect(preview.targetTopYByKey.hero_banner).toBe(0);
    expect(preview.targetTopYByKey.quick_services).toBe(174);
    expect(preview.targetTopYByKey.mid_promo).toBe(174 + 180 + 24);
    expect(preview.targetTopYByKey.explore_services).toBe(174 + 180 + 24 + 100 + 24);

    // Gap above mid_promo == gap below mid_promo == 24!
    expect(preview.targetTopYByKey.mid_promo - (preview.targetTopYByKey.quick_services + 180)).toBe(24);
    expect(preview.targetTopYByKey.explore_services - (preview.targetTopYByKey.mid_promo + 100)).toBe(24);
  });

  it('computes 2D grid hover targets, deltas, and horizontal carousel targets accurately', () => {
    // 4 items in 3-col grid -> row0: [0,1,2], row1: [3]
    expect(computeGridHoverIndex(0, 120, 0, 110, 120, 3, 4)).toBe(1);
    expect(computeGridHoverIndex(0, 0, 125, 110, 120, 3, 4)).toBe(3);
    expect(computeGridHoverIndex(3, -100, -125, 110, 120, 3, 4)).toBe(0);

    expect(computeGridCellDelta(0, 3, 110, 120, 3)).toEqual({ deltaX: 0, deltaY: 120 });
    expect(computeGridCellDelta(2, 0, 110, 120, 3)).toEqual({ deltaX: -220, deltaY: 0 });

    expect(computeCarouselTargetIndex(0, 175, 160, 4)).toBe(1);
    expect(computeCarouselTargetIndex(2, -500, 160, 4)).toBe(0);
  });
});

describe('DynamicServiceHome interactive drag-and-drop UI', () => {
  const createPanSpy = () => {
    const configs: Array<Record<string, any>> = [];
    const spy = jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => {
      configs.push(config);
      return {
        panHandlers: {
          onStartShouldSetResponder: config.onStartShouldSetPanResponder,
          onMoveShouldSetResponder: config.onMoveShouldSetPanResponder,
          onMoveShouldSetResponderCapture: config.onMoveShouldSetPanResponderCapture,
          onResponderGrant: config.onPanResponderGrant,
          onPanResponderGrant: config.onPanResponderGrant,
          onResponderMove: config.onPanResponderMove,
          onResponderRelease: config.onPanResponderRelease,
          onResponderTerminate: config.onPanResponderTerminate,
        },
      } as any;
    });
    return { configs, restore: () => spy.mockRestore() };
  };

  const mounted: Array<{ renderer: TestRenderer.ReactTestRenderer; client: QueryClient }> = [];

  async function renderDynamic(layout: ServiceHomeLayout) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(
        <QueryClientProvider client={client}>
          <DynamicServiceHome
            layout={layout}
            refreshing={false}
            onRefresh={jest.fn()}
            onScroll={jest.fn()}
          />
        </QueryClientProvider>,
      );
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    mounted.push({ renderer, client });
    return { renderer, client };
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    act(() => {
      setActiveAuthUserId(77);
    });
  });

  afterEach(async () => {
    while (mounted.length > 0) {
      const entry = mounted.pop()!;
      await act(async () => {
        try {
          entry.renderer.unmount();
        } catch {
          // Already unmounted in test body.
        }
      });
      entry.client.clear();
    }
    act(() => {
      setActiveAuthUserId(null);
    });
  });

  it('keeps banners pinned (non-draggable), reorders movable sections across a middle banner, and preserves uniform gaps', async () => {
    const pan = createPanSpy();
    try {
      const layout = buildSampleLayout();
      const { renderer, client } = await renderDynamic(layout);

      // Measure every slot View inside DraggableServiceSectionList
      const measuredFrames: Record<string, { y: number; height: number }> = {
        hero_banner: { y: 0, height: 150 },
        explore_services: { y: 174, height: 220 },
        mid_promo_banner: { y: 418, height: 120 },
        quick_services: { y: 562, height: 180 },
        exclusive_offers: { y: 766, height: 220 },
        bundles: { y: 1010, height: 200 },
      };

      const slotNodes = renderer.root.findAll(
        (n) => typeof n.props.onLayout === 'function' && typeof n.props.onResponderMove === 'function',
      );
      expect(slotNodes.length).toBeGreaterThanOrEqual(4); // only movable sections attach PanResponder move handlers; banners are pinned!

      // Trigger onLayout on all direct slot children (both pinned and movable)
      const listContainer = renderer.root.find(
        (n) => n.props.collapsable === false && Array.isArray(n.children),
      );
      const slotOrderKeys = layout.sections.map((s) => s.section_key);
      await act(async () => {
        for (const key of slotOrderKeys) {
          const slotNode = listContainer.findAll(
            (el) => el.props.testID === `service-section-slot-${key}` && typeof el.props.onLayout === 'function',
          )[0];
          slotNode.props.onLayout({ nativeEvent: { layout: measuredFrames[key] } });
        }
      });

      // Verify NO banner section header has long-press section drag trigger
      const uniqueHeaders = Array.from(
        new Map(
          renderer.root
            .findAll(
              (n) =>
                n.props.accessibilityHint === 'Long press and drag to reorder section' &&
                typeof n.props.onLongPress === 'function',
            )
            .map((n) => [collectTexts(n).join(' '), n]),
        ).values(),
      );
      const headerTitles = uniqueHeaders.map((h) => collectTexts(h).join(' '));
      expect(headerTitles).toEqual(['Explore Services', 'Quick Picks', 'Exclusive Offers', 'Bundle Services']);
      expect(headerTitles.join(' ')).not.toContain('Top Hero Banner');
      expect(headerTitles.join(' ')).not.toContain('Mid Screen Ad');

      // Verify uniform spacing: every non-last visible slot uses HOME_SECTION_GAP (24) marginBottom
      const slotContainers = slotOrderKeys.map((key) =>
        renderer.root.findAll((el) => el.props.testID === `service-section-slot-${key}` && typeof el.props.onLayout === 'function')[0],
      );
      slotContainers.slice(0, -1).forEach((slotEl) => {
        expect(StyleSheet.flatten(slotEl.props.style).marginBottom).toBe(HOME_SECTION_GAP);
      });
      expect(StyleSheet.flatten(slotContainers[slotContainers.length - 1].props.style).marginBottom ?? 0).toBe(0);

      // Find Quick Picks slot container directly and verify pinned banner slots have NO drag panHandlers
      const heroSlot = slotContainers[0];
      const midBannerSlot = slotContainers[2];
      expect(heroSlot.props.onMoveShouldSetResponderCapture).toBeUndefined();
      expect(heroSlot.props.onResponderRelease).toBeUndefined();
      expect(midBannerSlot.props.onMoveShouldSetResponderCapture).toBeUndefined();
      expect(midBannerSlot.props.onResponderRelease).toBeUndefined();

      const quickHeader = uniqueHeaders.find((h) => collectTexts(h).includes('Quick Picks'))!;
      const quickSlot = slotContainers[3];
      expect(quickSlot).toBeDefined();

      await act(async () => {
        quickHeader.props.onLongPress();
      });
      expect(
        quickSlot.props.onMoveShouldSetResponderCapture({}, { dx: 0, dy: -20 }),
      ).toBe(true);

      await act(async () => {
        quickSlot.props.onPanResponderGrant?.({}, { dx: 0, dy: 0, moveY: 580 });
        quickSlot.props.onResponderMove({}, { dx: 0, dy: -350, moveY: 230 });
        quickSlot.props.onResponderRelease({}, { dx: 0, dy: -350, moveY: 230 });
      });

      // Verify rendered heading order: Quick Picks now appears BEFORE Mid Screen Ad,
      // while Mid Screen Ad stays anchored between movable index 0 and 1!
      const allTextsAfter = collectTexts(renderer.root);
      const idxHero = allTextsAfter.indexOf('Hero Promo');
      const idxQuick = allTextsAfter.indexOf('Quick Picks');
      const idxMidAd = allTextsAfter.indexOf('Mid Screen Ad');
      const idxExplore = allTextsAfter.indexOf('Explore Services');

      expect(idxHero).toBeGreaterThan(-1);
      expect(idxHero).toBeLessThan(idxQuick);
      expect(idxQuick).toBeLessThan(idxMidAd);
      expect(idxMidAd).toBeLessThan(idxExplore);

      // Verify saved to AsyncStorage for user 77 and restored across remount
      const saved = await loadServiceHomeLayout(77);
      expect(saved.movableSectionOrder).toEqual([
        'quick_services',
        'explore_services',
        'exclusive_offers',
        'bundles',
      ]);

      await act(async () => {
        renderer.unmount();
      });
      client.clear();

      const remounted = await renderDynamic(layout);
      const remountTexts = collectTexts(remounted.renderer.root);
      expect(remountTexts.indexOf('Quick Picks')).toBeLessThan(remountTexts.indexOf('Mid Screen Ad'));
      expect(remountTexts.indexOf('Mid Screen Ad')).toBeLessThan(remountTexts.indexOf('Explore Services'));

      await act(async () => {
        remounted.renderer.unmount();
      });
      remounted.client.clear();
    } finally {
      pan.restore();
    }
  });

  it('reorders service items inside Explore 2D grid and Exclusive Offers carousel via long-press drag and persists order', async () => {
    const pan = createPanSpy();
    try {
      const layout = buildSampleLayout();
      const { renderer, client } = await renderDynamic(layout);

      // 1) Reorder Explore category grid: swap 'Mutual Fund' (idx 0) with 'Govt Doc' (idx 1)
      // Under Jest default window width (750), 3-column colStep = 231 + 12 = 243 -> use dx = 250.
      const mfTile = renderer.root.find(
        (n) => n.props.accessibilityLabel === 'Mutual Fund' && typeof n.props.onLongPress === 'function',
      );
      let mfCell: TestRenderer.ReactTestInstance | null = mfTile.parent;
      while (mfCell && typeof mfCell.props.onResponderRelease !== 'function') {
        mfCell = mfCell.parent;
      }
      expect(mfCell).not.toBeNull();

      await act(async () => {
        mfCell!.props.onLayout?.({ nativeEvent: { layout: { width: 231, height: 110 } } });
        mfTile.props.onLongPress();
      });
      await act(async () => {
        mfCell!.props.onPanResponderGrant?.({}, { dx: 0, dy: 0 });
        mfCell!.props.onResponderMove({}, { dx: 250, dy: 0 });
        mfCell!.props.onResponderRelease({}, { dx: 250, dy: 0 });
      });

      const savedAfterGrid = await loadServiceHomeLayout(77);
      expect(savedAfterGrid.itemOrderBySection.explore_services).toEqual([
        'cat_gov',
        'cat_mf',
        'cat_ins',
        'cat_tax',
      ]);

      const postGridTexts = collectTexts(renderer.root);
      expect(postGridTexts.indexOf('Govt Doc')).toBeLessThan(postGridTexts.indexOf('Mutual Fund'));

      // 2) Reorder Exclusive Offers carousel: move 'Home Audit' (idx 0) past 'Legal Consult' (idx 1)
      // Under Jest window width (750), cardWidth = 338, gap = 10 -> slotStep = 348 -> use dx = 360.
      const offer1Tile = renderer.root.find(
        (n) => typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith('Home Audit') && typeof n.props.onLongPress === 'function',
      );
      let offer1Slot: TestRenderer.ReactTestInstance | null = offer1Tile.parent;
      while (offer1Slot && typeof offer1Slot.props.onResponderRelease !== 'function') {
        offer1Slot = offer1Slot.parent;
      }
      expect(offer1Slot).not.toBeNull();

      await act(async () => {
        offer1Tile.props.onLongPress();
      });
      await act(async () => {
        offer1Slot!.props.onPanResponderGrant?.({}, { dx: 0, dy: 0 });
        offer1Slot!.props.onResponderMove({}, { dx: 360, dy: 0 });
        offer1Slot!.props.onResponderRelease({}, { dx: 360, dy: 0 });
      });

      const savedAfterCarousel = await loadServiceHomeLayout(77);
      expect(savedAfterCarousel.itemOrderBySection.exclusive_offers).toEqual([
        'offer_2',
        'offer_1',
      ]);

      const postCarouselTexts = collectTexts(renderer.root);
      expect(postCarouselTexts.indexOf('Legal Consult')).toBeLessThan(postCarouselTexts.indexOf('Home Audit'));

      await act(async () => {
        renderer.unmount();
      });
      client.clear();
    } finally {
      pan.restore();
    }
  });

  it('collapses null CMS placements with 0px height and zero double-gap', async () => {
    const layout = buildSampleLayout();
    const withEmptyPromo: ServiceHomeLayout = {
      ...layout,
      sections: layout.sections.map((s) =>
        s.section_key === 'mid_promo_banner' && s.renderer === 'promotional_banner'
          ? { ...s, content: null }
          : s,
      ),
    };

    const { renderer, client } = await renderDynamic(withEmptyPromo);
    const slotContainers = withEmptyPromo.sections.map((s) =>
      renderer.root.findAll(
        (el) => el.props.testID === `service-section-slot-${s.section_key}` && typeof el.props.onLayout === 'function',
      )[0],
    );
    const midSlotIdx = withEmptyPromo.sections.findIndex((s) => s.section_key === 'mid_promo_banner');
    expect(midSlotIdx).toBeGreaterThan(-1);

    await act(async () => {
      slotContainers[midSlotIdx].props.onLayout({ nativeEvent: { layout: { y: 390, height: 0 } } });
    });

    // Empty CMS placement gets marginBottom: 0 (omitted) instead of injecting an extra 24px gap
    expect(StyleSheet.flatten(slotContainers[midSlotIdx].props.style).marginBottom ?? 0).toBe(0);

    // Adjacent visible slots retain exact HOME_SECTION_GAP (24)
    expect(StyleSheet.flatten(slotContainers[midSlotIdx - 1].props.style).marginBottom).toBe(HOME_SECTION_GAP);

    // Also sanity-check TouchableOpacity isn't unexpectedly dropped from the bundle/ui
    expect(typeof TouchableOpacity).not.toBe('undefined');
    expect(Text).toBeDefined();
    expect(View).toBeDefined();

    await act(async () => {
      renderer.unmount();
    });
    client.clear();
  });
});

describe('ServiceHomeSectionScreen Quick Services View All drag-and-drop', () => {
  const createPanSpy = () => {
    const configs: Array<Record<string, any>> = [];
    const spy = jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => {
      configs.push(config);
      return {
        panHandlers: {
          onStartShouldSetResponder: config.onStartShouldSetPanResponder,
          onMoveShouldSetResponder: config.onMoveShouldSetPanResponder,
          onMoveShouldSetResponderCapture: config.onMoveShouldSetPanResponderCapture,
          onResponderGrant: config.onPanResponderGrant,
          onPanResponderGrant: config.onPanResponderGrant,
          onResponderMove: config.onPanResponderMove,
          onResponderRelease: config.onPanResponderRelease,
          onResponderTerminate: config.onPanResponderTerminate,
        },
      } as any;
    });
    return { configs, restore: () => spy.mockRestore() };
  };

  const mounted: Array<{ renderer: TestRenderer.ReactTestRenderer; client: QueryClient }> = [];

  async function renderScreen(node: React.ReactElement) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });
    mounted.push({ renderer, client });
    return { renderer, client };
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    act(() => {
      setActiveAuthUserId(88);
    });
  });

  afterEach(async () => {
    while (mounted.length > 0) {
      const entry = mounted.pop()!;
      await act(async () => {
        try {
          entry.renderer.unmount();
        } catch {
          // Already unmounted.
        }
      });
      entry.client.clear();
    }
    act(() => {
      setActiveAuthUserId(null);
    });
  });

  it('reorders items on Quick Picks View All (dynamic), locks parent scroll during drag, persists order, and syncs live to Home', async () => {
    const pan = createPanSpy();
    try {
      const quickItems = [
        { key: 'service-11-1', item_type: 'service' as const, service_id: 11, variant_id: 1, title: 'PAN Card', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service' as const, service_id: 11 } },
        { key: 'service-12-2', item_type: 'service' as const, service_id: 12, variant_id: 2, title: 'Passport', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service' as const, service_id: 12 } },
        { key: 'service-13-3', item_type: 'service' as const, service_id: 13, variant_id: 3, title: 'Domicile', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service' as const, service_id: 13 } },
        { key: 'service-14-4', item_type: 'service' as const, service_id: 14, variant_id: 4, title: 'Income Cert', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service' as const, service_id: 14 } },
        { key: 'service-15-5', item_type: 'service' as const, service_id: 15, variant_id: 5, title: 'Voter ID', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service' as const, service_id: 15 } },
        { key: 'service-16-6', item_type: 'service' as const, service_id: 16, variant_id: 6, title: 'Marriage Cert', subtitle: null, cta_label: null, image_url: null, background_color: null, background: null, badge: null, pricing: pricing(), navigation: { type: 'service' as const, service_id: 16 } },
      ];
      mockGetServiceHomeSection.mockResolvedValueOnce({
        success: true,
        data: {
          section_key: 'quick_services',
          renderer: 'quick_picks_grid',
          title: 'Quick Picks',
          subtitle: null,
          columns: 3,
          aspect_ratio: null,
          see_all: { enabled: false },
          items: quickItems,
        },
      });

      const homeLayout = buildSampleLayout();
      const homeScreen = await renderScreen(
        <DynamicServiceHome
          layout={{
            ...homeLayout,
            sections: homeLayout.sections.map((s) =>
              s.section_key === 'quick_services' && s.renderer === 'quick_picks_grid'
                ? { ...s, items: quickItems }
                : s,
            ),
          }}
          refreshing={false}
          onRefresh={jest.fn()}
          onScroll={jest.fn()}
        />,
      );

      const viewAll = await renderScreen(
        <ServiceHomeSectionScreen
          navigation={{ goBack: jest.fn() } as any}
          route={{
            key: 'k',
            name: 'ServiceHomeSection',
            params: { sectionKey: 'quick_services', title: 'Quick Picks' },
          }}
        />,
      );

      const scrollView = viewAll.renderer.root.findAll(
        (n) => n.props.testID === 'service-home-section-scroll',
      )[0];
      expect(scrollView.props.scrollEnabled).toBe(true);

      // Drag 'Voter ID' (idx 4: row 1, col 1) up & left into 'PAN Card' (idx 0: row 0, col 0)
      const voterTile = viewAll.renderer.root.find(
        (n) =>
          typeof n.props.accessibilityLabel === 'string' &&
          n.props.accessibilityLabel.startsWith('Voter ID') &&
          typeof n.props.onLongPress === 'function',
      );
      let voterCell: TestRenderer.ReactTestInstance | null = voterTile.parent;
      while (voterCell && typeof voterCell.props.onResponderRelease !== 'function') {
        voterCell = voterCell.parent;
      }
      expect(voterCell).not.toBeNull();

      await act(async () => {
        voterCell!.props.onLayout?.({ nativeEvent: { layout: { width: 232, height: 140 } } });
        voterTile.props.onLongPress();
      });

      // ScrollView disables vertical scroll during drag
      expect(
        viewAll.renderer.root.findAll((n) => n.props.testID === 'service-home-section-scroll')[0].props.scrollEnabled,
      ).toBe(false);

      await act(async () => {
        voterCell!.props.onPanResponderGrant?.({}, { dx: 0, dy: 0, moveY: 320 });
        voterCell!.props.onResponderMove({}, { dx: -245, dy: -160, moveY: 160 });
        voterCell!.props.onResponderRelease({}, { dx: -245, dy: -160, moveY: 160 });
      });

      // ScrollView restores vertical scroll on drop
      expect(
        viewAll.renderer.root.findAll((n) => n.props.testID === 'service-home-section-scroll')[0].props.scrollEnabled,
      ).toBe(true);

      const postTexts = collectTexts(viewAll.renderer.root);
      expect(postTexts.indexOf('Voter ID')).toBeLessThan(postTexts.indexOf('PAN Card'));

      const saved = await loadServiceHomeLayout(88);
      expect(saved.itemOrderBySection.quick_services).toEqual([
        'service-15-5',
        'service-11-1',
        'service-12-2',
        'service-13-3',
        'service-14-4',
        'service-16-6',
      ]);

      // Live mounted Home Screen reflects View All reorder immediately!
      const homeTexts = collectTexts(homeScreen.renderer.root);
      expect(homeTexts.indexOf('Voter ID')).toBeLessThan(homeTexts.indexOf('PAN Card'));
    } finally {
      pan.restore();
    }
  });

  it('reorders items on Legacy Quick Picks View All page and persists order under quick_services', async () => {
    const pan = createPanSpy();
    try {
      mockGetServiceHome.mockResolvedValueOnce({
        success: true,
        data: [
          {
            section_key: 'quick_services',
            title: 'Quick Picks',
            items: [
              { service_id: 100, variant_id: null, name: 'Quick 1', title: 'Quick 1', description: null, service_image: null, customer_pricing: null },
              { service_id: 101, variant_id: null, name: 'Quick 2', title: 'Quick 2', description: null, service_image: null, customer_pricing: null },
              { service_id: 102, variant_id: null, name: 'Quick 3', title: 'Quick 3', description: null, service_image: null, customer_pricing: null },
            ],
          },
        ],
      });
      mockGetAllServicesCatalog.mockResolvedValueOnce([
        { id: 200, name: 'Health Insurance', customer_pricing: null },
        { id: 201, name: 'Car Insurance', customer_pricing: null },
      ]);

      const { renderer } = await renderScreen(
        <ServiceHomeSectionScreen
          navigation={{ goBack: jest.fn() } as any}
          route={{
            key: 'k',
            name: 'ServiceHomeSection',
            params: { legacySectionKey: 'quick_services', title: 'Quick Picks' },
          }}
        />,
      );

      // Drag 'Car Insurance' (idx 4: row 1, col 1) to idx 0 ('Quick 1')
      const carTile = renderer.root.find(
        (n) => n.props.accessibilityLabel === 'Car Insurance' && typeof n.props.onLongPress === 'function',
      );
      let carCell: TestRenderer.ReactTestInstance | null = carTile.parent;
      while (carCell && typeof carCell.props.onResponderRelease !== 'function') {
        carCell = carCell.parent;
      }
      expect(carCell).not.toBeNull();

      await act(async () => {
        carCell!.props.onLayout?.({ nativeEvent: { layout: { width: 232, height: 140 } } });
        carTile.props.onLongPress();
      });
      await act(async () => {
        carCell!.props.onPanResponderGrant?.({}, { dx: 0, dy: 0, moveY: 320 });
        carCell!.props.onResponderMove({}, { dx: -245, dy: -160, moveY: 160 });
        carCell!.props.onResponderRelease({}, { dx: -245, dy: -160, moveY: 160 });
      });

      const afterTexts = collectTexts(renderer.root);
      expect(afterTexts.indexOf('Car Insurance')).toBeLessThan(afterTexts.indexOf('Quick 1'));

      const saved = await loadServiceHomeLayout(88);
      expect(saved.itemOrderBySection.quick_services?.[0]).toBe('legacy-201-0');
    } finally {
      pan.restore();
    }
  });
});
