import React from 'react';
import ServiceCardPressable from '../../src/modules/services/component/common/ServiceCardPressable';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.setTimeout(30000);

const mockNavigate = jest.fn();
let mockParams: Record<string, unknown> = { serviceId: 1 };
let mockDetails: unknown = null;
const mockRefresh = jest.fn(async () => undefined);
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
  useIsFocused: () => true,
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('../../src/theme/ThemeContext', () => ({ useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }) }));
jest.mock('../../src/modules/common/auth/context/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: true, user: { user_id: 42 } }) }));
jest.mock('../../src/bottombar/hooks/useStickyBottomCTA', () => ({
  useStickyBottomCTA: () => ({ bottomOffset: 0, scrollContentPaddingBottom: 0, onCtaLayout: jest.fn() }),
}));
jest.mock('../../src/modules/services/component/constant/navbar/ScreenHeaderColor', () => {
  const { Text: HeaderText, View } = require('react-native');
  return ({ title, rightAction }: { title: string; rightAction?: React.ReactNode }) => (
    <View><HeaderText>{title}</HeaderText>{rightAction}</View>
  );
});
jest.mock('../../src/modules/services/hooks/useServiceDetails', () => ({
  useServiceDetails: () => ({ data: mockDetails, loading: false, error: null, refresh: mockRefresh }),
}));
jest.mock('../../src/modules/services/hooks/useServiceCartCount', () => ({ useServiceCartCount: () => 2 }));
jest.mock('../../src/modules/services/component/constant/YouMayNeedServicesCarousel', () => () => null);
jest.mock('../../src/modules/services/component/constant/ServiceDetailSkeleton', () => () => null);
jest.mock('../../src/modules/services/component/constant/DynamicEnquiryForm', () => {
  const { Text: FormText } = require('react-native');
  return ({ title }: { title: string }) => <FormText>{title}</FormText>;
});
// Same shape as the booking form API: the selected variant's resolved documents.
jest.mock('../../src/modules/services/api/ServiceBookingAPI', () => ({
  getBookingForm: jest.fn(async () => ({ documents_preview: [{ document_key: 'pan_card', document_name: 'PAN Card', requirement: 'mandatory' }] })),
}));
jest.mock('../../src/modules/services/api/ServiceAPI', () => ({ createServiceEnquiry: jest.fn() }));
jest.mock('../../src/modules/services/api/CartAPI', () => ({ addServiceToCart: jest.fn(async () => ({ success: true })) }));
jest.mock('../../src/modules/common/auth/api/AuthAPI', () => ({ fetchUserInfo: jest.fn(async () => null) }));
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

const { normalizeServiceData } = require('../../src/modules/services/utils/normalizeServiceData');
const ServiceDescription = require('../../src/modules/services/component/screens/ServiceDescription').default;
const panRaw = require('./fixtures/pan-details.json');

const mounted: ReactTestRenderer[] = [];
async function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let r!: ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(<QueryClientProvider client={client}><ServiceDescription /></QueryClientProvider>); });
  await act(async () => { await new Promise(res => setTimeout(res, 0)); });
  mounted.push(r);
  return r;
}
const texts = (r: ReactTestRenderer) => r.root.findAllByType(Text).map(n => {
  const c = n.props.children;
  const plain = (x: unknown) => typeof x === 'string' || typeof x === 'number';
  return Array.isArray(c) ? c.filter(plain).join('') : plain(c) ? String(c) : '';
}).filter(Boolean);
const count = (all: string[], value: string) => all.filter(t => t === value).length;
const pressLabel = async (r: ReactTestRenderer, label: string) => {
  const node = r.root.findAll(n => (n.type === TouchableOpacity || n.type === ServiceCardPressable) && (n.props.accessibilityLabel === label || n.findAllByType(Text).some(t => t.props.children === label)))[0];
  await act(async () => { await node.props.onPress(); });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { serviceId: 1 };
  mockDetails = normalizeServiceData(panRaw);
});
afterEach(() => { mounted.splice(0).forEach(r => act(() => r.unmount())); });

describe('Service Details (real PAN data)', () => {
  it('shows the title and descriptions once, with no invented stats', async () => {
    const all = texts(await render());
    expect(count(all, 'PAN Card Services')).toBe(1);
    expect(count(all, 'New PAN, correction, reprint and end-to-end assistance')).toBe(1);
    expect(count(all, 'New PAN, Correction, or Reprint Complete assistance from application to delivery.')).toBe(1);
    expect(all.join(' ')).not.toMatch(/98% Success Rate|25,000\+|15000\+|Why this service matters/);
  });

  it('lays out the sections in order and drops the paid-service enquiry form', async () => {
    const all = texts(await render());
    const order = ['Select Service Type', "What's Included", 'Required Documents', 'How It Works', 'FAQs', 'Need Assistance?'];
    const positions = order.map(label => all.indexOf(label));
    expect(positions.every(p => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(all).not.toContain('Interested in this Service?');
    expect(all).not.toContain('Send an Enquiry');
  });

  it('shows the price without a fake strike-through, in the card and the booking bar', async () => {
    const all = texts(await render());
    expect(all.filter(t => t === '₹250').length).toBeGreaterThanOrEqual(2);
    expect(all).not.toContain('₹350');
  });

  it('preselects the variant from navigation and updates on change', async () => {
    mockParams = { serviceId: 1, variantId: 15 };
    const r = await render();
    const selected = r.root.findAll(n => n.type === ServiceCardPressable && n.props.accessibilityRole === 'radio' && n.props.accessibilityState?.checked)[0];
    expect(selected.props.accessibilityLabel).toBe('PAN Card Correction, ₹250');
    await pressLabel(r, 'PAN Card Reprint, ₹250');
    expect(texts(r)).toContain('Get a duplicate PAN if your card is lost, damaged, or worn out.Receive e-PAN or request a physical copy.');
  });

  it('Book Now opens Booking Details for the selected variant', async () => {
    mockParams = { serviceId: 1, variantId: 16 };
    const r = await render();
    await pressLabel(r, 'Book Now');
    expect(mockNavigate).toHaveBeenCalledWith('BookingDetails', { mode: 'buy_now', serviceId: 1, variantId: 16, title: 'PAN Card Services' });
  });

  it('Add to Cart adds the selected variant', async () => {
    const { addServiceToCart } = require('../../src/modules/services/api/CartAPI');
    mockParams = { serviceId: 1, variantId: 15 };
    const r = await render();
    await pressLabel(r, 'Add to cart');
    expect(addServiceToCart).toHaveBeenCalledWith({ service_id: 1, variant_id: 15 });
    expect(mockNavigate).toHaveBeenCalledWith('CartScreen');
  });
});

describe('enquiry-only service', () => {
  it('offers only Enquire Now, no price, Book Now or cart', async () => {
    const raw = JSON.parse(JSON.stringify(panRaw));
    raw.data.service.show_enquiry = 1;
    mockDetails = normalizeServiceData(raw);
    const all = texts(await render());
    expect(all).toContain('Enquire Now');
    expect(all).toContain('Send an Enquiry');
    expect(all).toContain('Price on enquiry');
    expect(all).not.toContain('Book Now');
    expect(all).not.toContain('₹250');
  });
});

describe('Service Details variant content', () => {
  const withVariantFaqs = () => {
    const copy = JSON.parse(JSON.stringify(panRaw));
    const variants = copy.data?.variants ?? copy.variants;
    // 14: no key (inherits the service FAQs); 15: custom; 16: explicitly none.
    variants[1].faqs = [{ question: 'Which proof fixes a wrong date of birth?', answer: 'A birth certificate or matriculation certificate.' }];
    variants[2].faqs = [];
    return normalizeServiceData(copy);
  };

  it("swaps the FAQs with the variant, closes the open answer and hides an explicitly empty list", async () => {
    mockDetails = withVariantFaqs();
    mockParams = { serviceId: 1, variantId: 14 };
    const r = await render();
    const serviceFaq = (mockDetails as { faqData: { question: string; answer: string }[] }).faqData[0];
    expect(texts(r)).toContain(serviceFaq.question);

    await pressLabel(r, serviceFaq.question);
    expect(texts(r)).toContain(serviceFaq.answer);

    await pressLabel(r, 'PAN Card Correction, ₹250');
    const afterSwitch = texts(r);
    expect(afterSwitch).toContain('Which proof fixes a wrong date of birth?');
    expect(afterSwitch).not.toContain(serviceFaq.question);
    // The previously open answer is gone and the new list starts closed.
    expect(afterSwitch).not.toContain(serviceFaq.answer);
    expect(afterSwitch).not.toContain('A birth certificate or matriculation certificate.');

    await pressLabel(r, 'PAN Card Reprint, ₹250');
    expect(texts(r)).not.toContain('FAQs');
  });
});

describe('Service Details auto refresh', () => {
  const tree = (client: QueryClient) => <QueryClientProvider client={client}><ServiceDescription /></QueryClientProvider>;
  const withoutVariant = (id: number) => {
    const copy = JSON.parse(JSON.stringify(panRaw));
    const data = copy.data ?? copy;
    data.variants = data.variants.filter((v: { id: number }) => v.id !== id);
    return normalizeServiceData(copy);
  };
  const bar = (r: ReactTestRenderer) => r.root.findAll(n => n.props.onBook && n.props.onAddToCart)[0];

  it('keeps the selected variant when refreshed data arrives', async () => {
    mockParams = { serviceId: 1, variantId: 14 };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let r!: ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(tree(client)); });
    mounted.push(r);
    await pressLabel(r, 'PAN Card Correction, ₹250');
    const selectedBefore = r.root.findAll(n => n.props.selectedId !== undefined && n.props.onSelect)[0].props.selectedId;
    expect(selectedBefore).toBe(15);

    mockDetails = normalizeServiceData(JSON.parse(JSON.stringify(panRaw))); // a refresh: new objects, same variants
    await act(async () => { r.update(tree(client)); });
    expect(r.root.findAll(n => n.props.selectedId !== undefined && n.props.onSelect)[0].props.selectedId).toBe(15);
    expect(texts(r)).not.toContain('The option you selected is no longer available. Please choose another option.');
  });

  it('blocks booking when a refresh removes the selected variant, until another is chosen', async () => {
    mockParams = { serviceId: 1, variantId: 15 };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let r!: ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(tree(client)); });
    mounted.push(r);
    expect(bar(r).props.bookable).toBe(true);

    mockDetails = withoutVariant(15);
    await act(async () => { r.update(tree(client)); });
    expect(texts(r)).toContain('The option you selected is no longer available. Please choose another option.');
    expect(bar(r).props.bookable).toBe(false);
    act(() => { bar(r).props.onBook(); });
    expect(mockNavigate).not.toHaveBeenCalledWith('BookingDetails', expect.anything());

    await pressLabel(r, 'PAN Card Reprint, ₹250');
    expect(texts(r)).not.toContain('The option you selected is no longer available. Please choose another option.');
    expect(bar(r).props.bookable).toBe(true);
  });
});
