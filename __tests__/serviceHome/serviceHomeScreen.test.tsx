import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.setTimeout(30000);

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn(), dispatch: jest.fn(), getParent: () => undefined }),
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
  useIsFocused: () => true,
  CommonActions: { navigate: jest.fn() },
}));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555', card: '#fff', border: '#eee' } }),
}));
jest.mock('../../src/navbar/NavbarScrollContext', () => ({ useNavbarScroll: () => ({ onScroll: undefined }) }));
jest.mock('react-native-linear-gradient', () => {
  const { View } = require('react-native');
  return ({ children, style }: { children?: React.ReactNode; style?: unknown }) => <View style={style}>{children}</View>;
});
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

jest.mock('../../src/modules/services/api/ServiceAPI', () => ({
  getServiceHome: jest.fn(),
  getServiceHomeSection: jest.fn(),
  getAllServicesCatalog: jest.fn(async () => []),
  getServiceByCategory: jest.fn(),
  getAllServiceCategories: jest.fn(async () => []),
}));
jest.mock('../../src/modules/services/utils/serviceCache', () => ({
  prefetchService: jest.fn(),
  prefetchServiceDetails: jest.fn(async () => null),
}));
jest.mock('../../src/modules/common/cms/cmsContentApi', () => ({ fetchResolvedZones: jest.fn(async () => ({})) }));
// Legacy-only sections that reach other APIs; they don't affect the dynamic screen.
jest.mock('../../src/modules/services/component/home/ServiceCampaigns', () => () => null);
jest.mock('../../src/modules/services/component/constant/Banner', () => () => null);
jest.mock('../../src/modules/services/hooks/useServiceBundles', () => ({ useServiceBundles: () => ({ data: [], isLoading: false }) }));
jest.mock('../../src/modules/services/component/constant/navbar/ScreenHeaderColor', () => {
  const { Text: HeaderText } = require('react-native');
  return ({ title }: { title: string }) => <HeaderText>{title}</HeaderText>;
});
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View }));

const { getServiceHome, getServiceHomeSection, getAllServicesCatalog } = require('../../src/modules/services/api/ServiceAPI');
const QuickServices = require('../../src/modules/services/component/home/QuickServices').default;
const { fetchResolvedZones } = require('../../src/modules/common/cms/cmsContentApi');
const HomeScreen = require('../../src/modules/services/component/screens/HomeScreen').default;
const ServiceCardPressable = require('../../src/modules/services/component/common/ServiceCardPressable').default;
const SectionScreenModule = require('../../src/modules/services/component/screens/ServiceHomeSectionScreen');
const ServiceHomeSectionScreen = SectionScreenModule.default;
const { SECTION_RENDERERS } = require('../../src/modules/services/component/home/DynamicServiceHome');
const { prefetchServiceDetails } = require('../../src/modules/services/utils/serviceCache');

// ---- fixtures ----
const pricing = (o: Record<string, unknown> = {}) => ({
  pricing_mode: 'legacy', enquiry_only: false, cta: 'book', payable: '1000.00', regular_payable: '1000.00',
  offer_payable: null, discount_percent: null, payable_with_max_redemption: '850.00', can_redeem: true,
  has_additional_fees: false, additional_fee_notice: null, ...o,
});
const service = (id: number, title: string, o: Record<string, unknown> = {}) => ({
  item_type: 'service', service_id: id, variant_id: id * 10, title, image_url: null, cta_label: 'Book Now',
  pricing: pricing(), navigation: { type: 'service', service_id: id }, ...o,
});
const sec = (key: string, renderer: string, title: string, items: unknown[], o: Record<string, unknown> = {}) => ({
  section_key: key, renderer, title, subtitle: null, columns: 3, aspect_ratio: null, see_all: { enabled: false }, items, ...o,
});
const explore = sec('explore_services', 'category_grid', 'Explore Services', [
  { item_type: 'category', category_id: 5, title: 'MSEB Name Change', icon_url: null, background_color: null,
    navigation: { type: 'service', service_id: 16, category_id: 5 } },
]);
const quick = sec('quick_services', 'quick_picks_grid', 'Quick Picks', [service(2, 'Aadhaar Correction')], {
  see_all: { enabled: true, total_items: 9, destination: { type: 'section', section_key: 'quick_services' } },
});
const mostBooked = sec('popular_services', 'service_offer_cards', 'Most Booked Services', [
  service(9, 'Rent Agreement', { pricing: pricing({ payable: '1300.00', regular_payable: '1500.00', discount_percent: 13 }) }),
  service(10, 'Domicile Certificate', { pricing: pricing({ payable: '250.60', regular_payable: '250.60',
    has_additional_fees: true, additional_fee_notice: 'Govt fees at actuals' }) }),
  service(11, 'Legal Advice', { cta_label: 'Enquire Now',
    pricing: { pricing_mode: 'enquiry_only', enquiry_only: true, cta: 'enquire' } }),
]);
const bundles = sec('popular_offers', 'bundle_horizontal_cards', 'Popular Offers', [
  { item_type: 'bundle', bundle_id: 1, title: 'New Home Set Up Pack', label: 'BUNDLE SERVICES', image_url: null,
    navigation: { type: 'bundle', bundle_id: 1 },
    pricing: { enquiry_only: false, from_price: '3800.00', price_basis: 'all_services_selected', listed_bundle_price: '2999.00' } },
]);
const promo = {
  ...sec('promotional_banner', 'promotional_banner', 'Promo', []),
  cms_zone: 'promotional_banner',
  content: { content_id: 3, content_type: 'image', image_url: 'https://cdn.example.com/p.png', title: 'Promo',
    status: 'active', display_mode: 'single', images: [] },
};
const response = (sections: unknown[] | null, data: unknown[] = []) => ({
  success: true,
  data,
  ...(sections ? { layout: { schema_version: 1, version: 15, published_at: null, sections } } : {}),
});

const mounted: Array<{ renderer: ReactTestRenderer; client: QueryClient }> = [];
const makeClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

const settle = (ms = 0) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });

async function render(element: React.ReactElement, client = makeClient()) {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
  });
  await settle();
  mounted.push({ renderer, client });
  return { renderer, client };
}

afterEach(() => {
  // Unmount and drop query caches so no timers keep Jest alive.
  mounted.splice(0).forEach(({ renderer, client }) => {
    act(() => renderer.unmount());
    client.clear();
  });
});

const texts = (renderer: ReactTestRenderer) =>
  renderer.root.findAllByType(Text).map(node => {
    const c = node.props.children;
    return Array.isArray(c) ? c.filter(x => typeof x === 'string').join('') : typeof c === 'string' ? c : '';
  }).filter(Boolean);

const indexOfText = (all: string[], value: string) => all.findIndex(t => t === value);

beforeEach(() => {
  // Reset only this file's mocks; resetAllMocks would also wipe React Native's own (AppState, …).
  jest.clearAllMocks();
  getServiceHome.mockReset();
  getServiceHomeSection.mockReset();
  getAllServicesCatalog.mockReset().mockResolvedValue([]);
  fetchResolvedZones.mockReset().mockResolvedValue({});
});

describe('Service Home (dynamic layout)', () => {
  it('renders sections in the server order and follows a reorder', async () => {
    getServiceHome.mockResolvedValueOnce(response([explore, quick, mostBooked]));
    const first = await render(<HomeScreen />);
    let all = texts(first.renderer);
    expect(indexOfText(all, 'Explore Services')).toBeLessThan(indexOfText(all, 'Quick Picks'));
    expect(indexOfText(all, 'Quick Picks')).toBeLessThan(indexOfText(all, 'Most Booked Services'));

    getServiceHome.mockResolvedValueOnce(response([quick, explore]));
    const second = await render(<HomeScreen />);
    all = texts(second.renderer);
    expect(indexOfText(all, 'Quick Picks')).toBeLessThan(indexOfText(all, 'Explore Services'));
    expect(all).not.toContain('Most Booked Services');
  });

  it('shows nothing from legacy data when the layout is valid but empty', async () => {
    getServiceHome.mockResolvedValueOnce(response([], [{ section_key: 'quick_services', title: 'Legacy Quick', items: [] }]));
    const { renderer } = await render(<HomeScreen />);
    expect(renderer.root.findAllByProps({ testID: 'service-home-dynamic' }).length).toBeGreaterThan(0);
    expect(texts(renderer)).not.toContain('Legacy Quick');
    expect(getServiceHome).toHaveBeenCalledTimes(1);
  });

  it('renders Most Booked prices, discount, fee notice and enquiry from the backend only', async () => {
    getServiceHome.mockResolvedValueOnce(response([mostBooked]));
    const all = texts((await render(<HomeScreen />)).renderer);
    expect(all).toEqual(expect.arrayContaining(['₹1,300', '₹1,500', '13% OFF', '₹250.60', 'Govt fees at actuals', 'Enquire Now']));
    // RP Price with the coins it needs (wallet-dependent), never on its own.
    expect(all.some(t => /^₹850 with (\d+|eligible) RP Coins$/.test(t))).toBe(true);
    // Only one discount badge (the offer card); no ₹0 or Free anywhere.
    expect(all.filter(t => t.endsWith('% OFF'))).toEqual(['13% OFF']);
    expect(all.some(t => t === '₹0' || /free/i.test(t))).toBe(false);
  });

  it('shows View All only when enabled', async () => {
    getServiceHome.mockResolvedValueOnce(response([quick, explore]));
    const all = texts((await render(<HomeScreen />)).renderer);
    expect(all.filter(t => t === 'View All')).toHaveLength(1);
  });

  it('renders bundles with the checkout basis, never the listed price', async () => {
    getServiceHome.mockResolvedValueOnce(response([bundles]));
    const all = texts((await render(<HomeScreen />)).renderer);
    expect(all).toEqual(expect.arrayContaining(['BUNDLE SERVICES', 'New Home Set Up Pack', '₹3,800', 'with all services']));
    expect(all).not.toContain('₹2,999');
  });

  it('renders CMS placements from the layout without fetching CMS content again', async () => {
    getServiceHome.mockResolvedValueOnce(response([promo, quick]));
    const { renderer } = await render(<HomeScreen />);
    expect(renderer.root.findAll(n => n.props.accessibilityLabel === 'Promo').length).toBeGreaterThan(0);
    expect(fetchResolvedZones).not.toHaveBeenCalled();
  });

  it('skips unknown renderers', async () => {
    getServiceHome.mockResolvedValueOnce(response([sec('future', 'hologram', 'Future', [service(1, 'X')]), quick]));
    const all = texts((await render(<HomeScreen />)).renderer);
    expect(all).toContain('Quick Picks');
    expect(all).not.toContain('Future');
  });

  it('opens one screen for a rapid double tap', async () => {
    getServiceHome.mockResolvedValueOnce(response([quick]));
    const { renderer } = await render(<HomeScreen />);
    const tile = renderer.root.findByType(ServiceCardPressable);
    expect(tile.props.accessibilityLabel).toContain('Aadhaar Correction');
    expect(texts(renderer)).toContain('₹1,000');
    // Quick Picks are shortcuts (Figma): one compact price line; RP pricing stays on Service Details.
    expect(texts(renderer).some(t => /RP Coins/.test(t))).toBe(false);
    act(() => { tile.props.onPress(); tile.props.onPress(); });
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('ServiceDescription', expect.objectContaining({ serviceId: 2 }));
  });

  it('shows a published change after a refresh', async () => {
    getServiceHome.mockResolvedValueOnce(response([explore]));
    const { renderer, client } = await render(<HomeScreen />);
    expect(texts(renderer)).not.toContain('Quick Picks');
    getServiceHome.mockResolvedValueOnce(response([quick, explore]));
    await act(async () => { await client.refetchQueries({ queryKey: ['service-home'] }); });
    await settle();
    expect(getServiceHome).toHaveBeenCalledTimes(2);
    expect(texts(renderer)).toContain('Quick Picks');
  });
});

describe('Section error isolation', () => {
  it('hides only the broken section, and brings it back when a refresh fixes the data', async () => {
    const original = SECTION_RENDERERS.quick_picks_grid;
    SECTION_RENDERERS.quick_picks_grid = ({ section }: { section: { items: Array<{ title: string }> } }) => {
      if (section.items[0].title === 'BOOM') throw new Error('bad render');
      return <Text>{`Quick: ${section.items[0].title}`}</Text>;
    };
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      getServiceHome.mockResolvedValueOnce(response([explore, { ...quick, items: [service(2, 'BOOM')] }]));
      const { renderer, client } = await render(<HomeScreen />);
      let all = texts(renderer);
      expect(all).toContain('Explore Services');
      expect(all.some(t => t.startsWith('Quick:'))).toBe(false);

      getServiceHome.mockResolvedValueOnce(response([explore, { ...quick, items: [service(2, 'Aadhaar Correction')] }]));
      await act(async () => { await client.refetchQueries({ queryKey: ['service-home'] }); });
      await settle();
      all = texts(renderer);
      expect(all).toContain('Quick: Aadhaar Correction');
    } finally {
      SECTION_RENDERERS.quick_picks_grid = original;
      error.mockRestore();
    }
  });
});

describe('Selected services (services destination)', () => {
  it('keeps the manager order, batches requests and reports unavailable services', async () => {
    let inFlight = 0;
    let peak = 0;
    prefetchServiceDetails.mockImplementation(async (id: number) => {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise(r => setTimeout(r, 5));
      inFlight -= 1;
      return id === 4 ? null : { service: { name: `Service ${id}`, service_image: null } };
    });
    const ids = [9, 1, 4, 7, 3, 8, 2, 6, 5, 10];
    const result = await SectionScreenModule.fetchServiceSummaries(ids);
    expect(result.rows.map((r: { serviceId: number }) => r.serviceId)).toEqual([9, 1, 7, 3, 8, 2, 6, 5, 10]);
    expect(result.unavailable).toBe(1);
    expect(peak).toBeLessThanOrEqual(4);
  });

  it('renders the selected services and the unavailable notice', async () => {
    prefetchServiceDetails.mockImplementation(async (id: number) =>
      id === 2 ? null : { service: { name: `Service ${id}`, service_image: null } });
    const { renderer } = await render(
      <ServiceHomeSectionScreen navigation={{ goBack: jest.fn() }} route={{ key: 'k', name: 'ServiceHomeSection', params: { serviceIds: [3, 2, 1], title: 'Picked' } }} />,
    );
    const all = texts(renderer);
    expect(all).toEqual(expect.arrayContaining(['Picked', 'Service 3', 'Service 1', '1 service is no longer available.']));
    expect(all.indexOf('Service 3')).toBeLessThan(all.indexOf('Service 1'));
  });
});

describe('Service Home fallbacks', () => {
  it('uses the legacy screen when the backend sends no layout', async () => {
    getServiceHome.mockResolvedValueOnce(response(null, []));
    const { renderer } = await render(<HomeScreen />);
    expect(renderer.root.findAllByProps({ testID: 'service-home-dynamic' })).toHaveLength(0);
    expect(renderer.root.findAllByProps({ testID: 'service-home-error' })).toHaveLength(0);
  });

  it('uses the legacy screen for an unsupported schema version', async () => {
    getServiceHome.mockResolvedValueOnce({ success: true, data: [], layout: { schema_version: 2, sections: [] } });
    const { renderer } = await render(<HomeScreen />);
    expect(renderer.root.findAllByProps({ testID: 'service-home-dynamic' })).toHaveLength(0);
  });

  it('shows a retry state when offline with nothing cached, and recovers', async () => {
    getServiceHome.mockRejectedValue(new Error('Network request failed'));
    const { renderer } = await render(<HomeScreen />);
    await settle(1500); // the hook retries once (~1 s) before reporting an error
    expect(renderer.root.findAllByProps({ testID: 'service-home-error' }).length).toBeGreaterThan(0);

    getServiceHome.mockResolvedValueOnce(response([quick]));
    const retry = renderer.root.findAll(n => n.type === TouchableOpacity && n.props.accessibilityRole === 'button')[0];
    await act(async () => { retry.props.onPress(); await new Promise(r => setTimeout(r, 0)); });
    expect(texts(renderer)).toContain('Quick Picks');
  });

  it('keeps the cached layout visible when a refresh fails', async () => {
    getServiceHome.mockResolvedValueOnce(response([quick]));
    const { renderer, client } = await render(<HomeScreen />);
    getServiceHome.mockRejectedValueOnce(new Error('offline'));
    await act(async () => { await client.refetchQueries({ queryKey: ['service-home'] }).catch(() => undefined); });
    expect(texts(renderer)).toContain('Quick Picks');
  });
});

describe('See All screen', () => {
  const route = (params: Record<string, unknown>) => ({ key: 'k', name: 'ServiceHomeSection', params });
  const navigation = { goBack: jest.fn() };

  it('fetches and shows the full section collection', async () => {
    getServiceHomeSection.mockResolvedValueOnce({
      success: true,
      data: { ...quick, items: [service(2, 'Aadhaar Correction'), service(3, 'Passport Service'), service(4, 'Rent Agreement')] },
    });
    const { renderer } = await render(
      <ServiceHomeSectionScreen navigation={navigation} route={route({ sectionKey: 'quick_services', title: 'Quick Picks' })} />,
    );
    expect(getServiceHomeSection).toHaveBeenCalledWith('quick_services');
    expect(texts(renderer)).toEqual(expect.arrayContaining(['Quick Picks', 'Aadhaar Correction', 'Passport Service', 'Rent Agreement']));
  });

  it('shows an error with retry when the section fails to load', async () => {
    getServiceHomeSection.mockRejectedValue(new Error('500'));
    const { renderer } = await render(
      <ServiceHomeSectionScreen navigation={navigation} route={route({ sectionKey: 'quick_services' })} />,
    );
    await settle(1500); // one retry before the error state
    expect(texts(renderer)).toEqual(expect.arrayContaining(["Couldn't load these services.", 'Retry']));
  });
});

describe('Legacy Quick Picks See All (no published layout)', () => {
  const legacyQuick = Array.from({ length: 8 }, (_, i) => ({
    service_id: 100 + i, variant_id: null, name: `Quick ${i + 1}`, title: `Quick ${i + 1}`,
    description: null, service_image: null, customer_pricing: null,
  }));
  const legacyHome = { success: true, data: [{ section_key: 'quick_services', title: 'Quick Picks', items: legacyQuick }] };

  it('shows two rows on home and opens the full list from View All', async () => {
    getServiceHome.mockResolvedValue(legacyHome);
    const { renderer } = await render(<QuickServices />);
    const all = texts(renderer);
    expect(all).toEqual(expect.arrayContaining(['Quick 1', 'Quick 6']));
    expect(all).not.toContain('Quick 7');

    const seeAll = renderer.root.findAll(n => n.props.accessibilityLabel === 'View all Quick Picks' && typeof n.props.onPress === 'function')[0];
    act(() => seeAll.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('ServiceHomeSection', { legacySectionKey: 'quick_services', title: 'Quick Picks' });
  });

  it('See All lists the quick services first, then every other service once', async () => {
    getServiceHome.mockResolvedValue(legacyHome);
    getAllServicesCatalog.mockResolvedValueOnce([
      { id: 100, name: 'Quick 1' }, // already a quick pick: not repeated
      { id: 200, name: 'Health Insurance', customer_pricing: null },
      { id: 201, name: 'Car Insurance', customer_pricing: null },
    ]);
    const { renderer } = await render(
      <ServiceHomeSectionScreen
        navigation={{ goBack: jest.fn() }}
        route={{ key: 'k', name: 'ServiceHomeSection', params: { legacySectionKey: 'quick_services', title: 'Quick Picks' } }}
      />,
    );
    await settle();
    expect(getServiceHomeSection).not.toHaveBeenCalled();
    const all = texts(renderer);
    expect(all).toEqual(expect.arrayContaining([...legacyQuick.map(q => q.name), 'Health Insurance', 'Car Insurance']));
    expect(all.filter(t => t === 'Quick 1')).toHaveLength(1);
    expect(indexOfText(all, 'Quick 8')).toBeLessThan(indexOfText(all, 'Health Insurance'));
  });

  it('still shows the quick services when the catalogue fails', async () => {
    getServiceHome.mockResolvedValue(legacyHome);
    getAllServicesCatalog.mockRejectedValue(new Error('offline'));
    const { renderer } = await render(
      <ServiceHomeSectionScreen
        navigation={{ goBack: jest.fn() }}
        route={{ key: 'k', name: 'ServiceHomeSection', params: { legacySectionKey: 'quick_services' } }}
      />,
    );
    await settle(1500);
    expect(texts(renderer)).toEqual(expect.arrayContaining(['Quick 1', 'Quick 8']));
  });
});
