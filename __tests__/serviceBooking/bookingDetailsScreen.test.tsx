import React from 'react';
import ServiceCardPressable from '../../src/modules/services/component/common/ServiceCardPressable';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.setTimeout(30000);

const mockNavigate = jest.fn();
const mockReset = jest.fn();
const mockGoBack = jest.fn();
let mockParams: Record<string, unknown> = {};
let mockCheckoutProps: Record<string, any> = {};
let mockDocumentProps: Record<string, any> = {};
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack, reset: mockReset }),
  useRoute: () => ({ params: mockParams }),
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
jest.mock('../../src/modules/common/auth/context/AuthContext', () => ({ useAuth: () => ({ user: { user_id: 42 } }) }));
jest.mock('../../src/bottombar/hooks/useStickyBottomCTA', () => ({
  useStickyBottomCTA: () => ({ bottomOffset: 0, scrollContentPaddingBottom: 0, onCtaLayout: jest.fn() }),
}));
jest.mock('../../src/modules/services/component/constant/navbar/ScreenHeaderColor', () => {
  const { Text: HeaderText, TouchableOpacity: HeaderButton, View: HeaderView } = require('react-native');
  return ({ title, onBackPress }: { title: string; onBackPress?: () => void }) => (
    <HeaderView>
      <HeaderButton accessibilityLabel="Header back" onPress={onBackPress}><HeaderText>Back</HeaderText></HeaderButton>
      <HeaderText>{title}</HeaderText>
    </HeaderView>
  );
});
jest.mock('../../src/modules/services/component/screens/ServiceCheckoutScreen', () => {
  const { Text: CheckoutText, TouchableOpacity: CheckoutButton, View: CheckoutView } = require('react-native');
  return {
    __esModule: true,
    default: (props: Record<string, any>) => {
      mockCheckoutProps = props;
      return props.active ? (
        <CheckoutView>
          <CheckoutText>Embedded Review & Pay</CheckoutText>
          <CheckoutButton onPress={() => props.onEditDetails?.()}>
            <CheckoutText>Return to details</CheckoutText>
          </CheckoutButton>
          <CheckoutButton onPress={() => props.onPaymentComplete?.({
            parent_order_id: 'paid-order-1',
            order_id: 17,
            next_action: 'upload_documents',
            documents_required: 1,
          })}>
            <CheckoutText>Simulate verified payment</CheckoutText>
          </CheckoutButton>
          <CheckoutButton onPress={() => props.onPaymentComplete?.({
            parent_order_id: 'paid-order-2',
            order_id: 18,
            booking_references: ['r-11', 'r-12'],
          })}>
            <CheckoutText>Simulate paid order without requirements</CheckoutText>
          </CheckoutButton>
        </CheckoutView>
      ) : null;
    },
  };
});
jest.mock('../../src/modules/services/component/cart/DocumentUpload', () => {
  const { Text: DocumentText } = require('react-native');
  return {
    __esModule: true,
    default: (props: Record<string, any>) => {
      mockDocumentProps = props;
      return <DocumentText>Embedded document upload</DocumentText>;
    },
  };
});
jest.mock('react-native-keyboard-aware-scroll-view', () => {
  const ReactLib = require('react');
  const { ScrollView } = require('react-native');
  return {
    KeyboardAwareScrollView: ReactLib.forwardRef((props: object, ref: unknown) => {
      ReactLib.useImperativeHandle(ref, () => ({ scrollToPosition: jest.fn() }));
      return <ScrollView {...props} />;
    }),
  };
});
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('../../src/modules/services/api/BundleAPI', () => ({ getBundleDetail: jest.fn() }));
jest.mock('../../src/modules/services/api/DocumentAPI', () => ({ fetchParentOrderDocuments: jest.fn() }));
jest.mock('../../src/modules/services/api/ServiceBookingAPI', () => {
  class ServiceApiError extends Error {
    status: number; code: string | null; data: unknown;
    constructor(status: number, code: string | null, message: string, data?: unknown) {
      super(message); this.status = status; this.code = code; this.data = data;
    }
  }
  return {
    ServiceApiError,
    getBookingForm: jest.fn(),
    createBookingDetails: jest.fn(),
    updateBookingDetails: jest.fn(),
    getBookingDetails: jest.fn(),
    getBookingSummary: jest.fn(),
  };
});

const api = require('../../src/modules/services/api/ServiceBookingAPI');
const documentApi = require('../../src/modules/services/api/DocumentAPI');
const { clearBookingSession } = require('../../src/modules/services/utils/bookingSession');
const BookingDetailsScreen = require('../../src/modules/services/component/screens/BookingDetailsScreen').default;

const form = {
  service_id: 1, variant_id: 14, service_name: 'PAN Card Services', variant_title: 'New PAN Card', form_version: 1,
  settings: { address_requirement: 'billing', allow_someone_else: true },
  applicant: {
    options: ['self', 'someone_else'],
    relationships: ['spouse', 'parent', 'other'],
    self: { name: 'Booking Test Customer', mobile: '9999912345', email: 'test@example.invalid' },
  },
  fields: [
    { key: 'income_source', label: 'Main income source', input_type: 'radio', options: [{ value: 'salary', label: 'Salary' }, { value: 'business', label: 'Business' }], is_required: true, visible_when: null, required_when: null, validation: {}, placeholder: null, help_text: null, prefill: null, sort_order: 0 },
    { key: 'employer_name', label: 'Employer name', input_type: 'text', options: null, is_required: true, visible_when: { field: 'income_source', op: 'equals', value: 'salary' }, required_when: null, validation: {}, placeholder: null, help_text: null, prefill: null, sort_order: 1 },
  ],
  prefill: {},
  documents_preview: [{ document_key: 'aadhaar_card', document_name: 'Aadhaar Card', requirement: 'mandatory' }],
};

const draft = (status: 'complete' | 'invalid', extra: object = {}) => ({
  booking_ref: 'ref-1', source: 'buy_now', service_id: 1, variant_id: 14, cart_item_id: null, bundle_id: null, bundle_item_id: null,
  status, errors: {}, applicant: { applicant_type: 'self', name: 'Booking Test Customer', mobile: '9999912345', email: null, relationship: null },
  answers: {}, expires_at: '2026-12-04 11:27:11', form_version: 1, ...extra,
});

const mounted: ReactTestRenderer[] = [];
async function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<QueryClientProvider client={client}><BookingDetailsScreen /></QueryClientProvider>);
  });
  await act(async () => { await new Promise(r => setTimeout(r, 0)); });
  await act(async () => { await new Promise(r => setTimeout(r, 0)); });
  mounted.push(renderer);
  return renderer;
}
const texts = (r: ReactTestRenderer) => r.root.findAllByType(Text).map(n => {
  const c = n.props.children;
  const plain = (x: unknown) => typeof x === 'string' || typeof x === 'number';
  return Array.isArray(c) ? c.filter(plain).join('') : plain(c) ? String(c) : '';
}).filter(Boolean);
const press = async (r: ReactTestRenderer, label: string) => {
  const button = r.root.findAll(n => (n.type === TouchableOpacity || n.type === ServiceCardPressable) && (
    n.props.accessibilityLabel === label ||
    n.findAllByType(Text).some(t => t.props.children === label)
  ))[0];
  await act(async () => { await button.props.onPress(); });
  await act(async () => { await new Promise(res => setTimeout(res, 0)); });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockCheckoutProps = {};
  mockDocumentProps = {};
  clearBookingSession();
  mockParams = { mode: 'buy_now', serviceId: 1, variantId: 14, title: 'PAN Card Services' };
  api.getBookingForm.mockResolvedValue(form);
  documentApi.fetchParentOrderDocuments.mockResolvedValue({
    data: { parent_order_id: 'paid-order-2', documents: [] },
  });
});
afterEach(() => { mounted.splice(0).forEach(r => act(() => r.unmount())); });

describe('Booking Details (single service)', () => {
  it('shows the applicant choice, read-only account details, form and documents preview', async () => {
    const r = await render();
    const all = texts(r);
    expect(all).toEqual(expect.arrayContaining([
      'Booking Details', 'Who is this service for?', 'Myself', 'Someone else',
      'Booking Test Customer', '9999912345', 'Main income source', 'Documents after payment (1)', 'Aadhaar Card', 'Required',
    ]));
    // Employer name is hidden until "Salary" is chosen.
    expect(all).not.toContain('Employer name');
  });

  it('blocks saving with inline errors before calling the server', async () => {
    const r = await render();
    await press(r, 'Save & Continue');
    expect(api.createBookingDetails).not.toHaveBeenCalled();
    expect(texts(r)).toContain('Main income source is required.');
  });

  it('saves visible answers only and continues to Review & Pay with the booking reference', async () => {
    api.createBookingDetails.mockResolvedValue(draft('complete', {
      answers: { income_source: 'salary', employer_name: 'Acme Ltd' },
    }));
    const r = await render();
    await press(r, 'Salary');
    const employer = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Employer name')[0];
    await act(async () => { employer.props.onChangeText('Acme Ltd'); });
    await press(r, 'Save & Continue');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });

    expect(api.createBookingDetails).toHaveBeenCalledWith({
      source: 'buy_now', service_id: 1, variant_id: 14, applicant_type: 'self',
      answers: { income_source: 'salary', employer_name: 'Acme Ltd' },
    });
    expect(texts(r)).toContain('Embedded Review & Pay');
    expect(mockCheckoutProps.routeParams).toEqual({
      mode: 'buy_now', service_id: 1, variant_id: 14, booking_ref: 'ref-1',
    });
    expect(mockNavigate).not.toHaveBeenCalledWith('ServiceCheckoutScreen', expect.anything());
    await press(r, 'Return to details');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
    const restoredEmployer = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Employer name')[0];
    expect(restoredEmployer.props.value).toBe('Acme Ltd');
  });

  it('stays on the form and shows server errors when the draft is invalid', async () => {
    api.createBookingDetails.mockResolvedValue(draft('invalid', { errors: { employer_name: 'Employer name is required.' } }));
    const r = await render();
    await press(r, 'Salary');
    const employer = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Employer name')[0];
    await act(async () => { employer.props.onChangeText('x'); });
    await press(r, 'Save & Continue');
    expect(texts(r)).toContain('Employer name is required.');
    expect(mockNavigate).not.toHaveBeenCalledWith('ServiceCheckoutScreen', expect.anything());
  });

  it('requires the other applicant\'s details and never copies the customer\'s own', async () => {
    const r = await render();
    await press(r, 'Someone else');
    const nameInput = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Applicant full name')[0];
    expect(nameInput.props.value).toBe('');
    await press(r, 'Salary');
    const employer = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Employer name')[0];
    await act(async () => { employer.props.onChangeText('Acme Ltd'); });
    await press(r, 'Save & Continue');
    expect(api.createBookingDetails).not.toHaveBeenCalled();
    expect(texts(r)).toEqual(expect.arrayContaining([
      "Enter the applicant's full name.",
      "Choose the applicant's relationship to you.",
    ]));
  });

  it('keeps one header and stepper across steps, and Back on Review & Pay returns to Details in place', async () => {
    api.createBookingDetails.mockResolvedValue(draft('complete', {
      answers: { income_source: 'salary', employer_name: 'Acme Ltd' },
    }));
    const r = await render();
    const progressBefore = r.root.findAll(n => n.props.accessibilityRole === 'progressbar' && typeof n.type !== 'string')[0];
    await press(r, 'Salary');
    const employer = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Employer name')[0];
    await act(async () => { employer.props.onChangeText('Acme Ltd'); });
    await press(r, 'Save & Continue');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });

    expect(texts(r)).toContain('Embedded Review & Pay');
    expect(texts(r).filter(t => t === 'Booking Details')).toHaveLength(1);
    // Same stepper instance: it was never unmounted while the content changed.
    const progressAfter = r.root.findAll(n => n.props.accessibilityRole === 'progressbar' && typeof n.type !== 'string')[0];
    expect(progressAfter).toBe(progressBefore);
    expect(progressAfter.props.accessibilityLabel).toBe('Step 2 of 3: Review & Pay');

    await press(r, 'Header back');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(texts(r)).toContain('Save & Continue');
    const restored = r.root.findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'Employer name')[0];
    expect(restored.props.value).toBe('Acme Ltd');
    // Saved references survive the round trip.
    expect(mockCheckoutProps.routeParams).toEqual(expect.objectContaining({ booking_ref: 'ref-1' }));
  });

  it('shows a Documents step only when the booking asks for documents', async () => {
    const progressLabel = (r: ReactTestRenderer) =>
      r.root.findAll(n => n.props.accessibilityRole === 'progressbar')[0]?.props.accessibilityLabel;

    const withDocs = await render();
    expect(progressLabel(withDocs)).toBe('Step 1 of 3: Details');

    api.getBookingForm.mockResolvedValue({ ...form, documents_preview: [] });
    const withoutDocs = await render();
    expect(progressLabel(withoutDocs)).toBe('Step 1 of 2: Details');
    expect(texts(withoutDocs)).not.toContain('Documents');
  });

  it('lets the bill decide the Documents step once Review & Pay has loaded', async () => {
    api.createBookingDetails.mockResolvedValue(draft('complete', {
      answers: { income_source: 'business' },
    }));
    const r = await render();
    await press(r, 'Business');
    await press(r, 'Save & Continue');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
    expect(r.root.findAll(n => n.props.accessibilityLabel === 'Step 2 of 3: Review & Pay').length).toBeGreaterThan(0);

    await act(async () => { mockCheckoutProps.onDocumentsExpectedChange?.(false); });
    expect(r.root.findAll(n => n.props.accessibilityLabel === 'Step 2 of 2: Review & Pay').length).toBeGreaterThan(0);
  });

  it('explains an enquiry-only service instead of a form', async () => {
    api.getBookingForm.mockRejectedValue(new api.ServiceApiError(409, 'SERVICE_ENQUIRY_ONLY', 'Enquiry only'));
    const r = await render();
    expect(texts(r)).toEqual(expect.arrayContaining([
      'This service is available by enquiry only, so it cannot be booked and paid for here.',
      'Send an Enquiry',
    ]));
  });
});

describe('Booking Details (cart)', () => {
  it('uses the fetched document requirements without repeating the success lookup', async () => {
    mockParams = { mode: 'cart' };
    api.getBookingSummary.mockResolvedValue({
      enforced: true, ready: true, required_address_type: 'billing',
      items: [
        { key: 'c1', service_id: 1, variant_id: 14, cart_item_id: 11, bundle_item_id: null, service_name: 'PAN Card Services', form_version: 1, has_form_fields: true, status: 'complete', booking_ref: 'r-11', applicant: { applicant_type: 'self', name: 'Customer', mobile: '••••••2345', email: null, relationship: null }, errors: {}, code: null },
        { key: 'c2', service_id: 2, variant_id: 11, cart_item_id: 12, bundle_item_id: null, service_name: 'Aadhaar Update', form_version: null, has_form_fields: false, status: 'complete', booking_ref: 'r-12', applicant: { applicant_type: 'self', name: 'Customer', mobile: '••••••2345', email: null, relationship: null }, errors: {}, code: null },
      ],
    });

    const r = await render();
    const reviewStep = r.root.findAll(button => button.props.accessibilityLabel === 'Go to step 2: Review & Pay')[0];
    await act(async () => { reviewStep?.props.onPress(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
    await press(r, 'Simulate paid order without requirements');

    expect(documentApi.fetchParentOrderDocuments).toHaveBeenCalledTimes(1);
    expect(mockReset).toHaveBeenCalledWith(expect.objectContaining({
      routes: expect.arrayContaining([
        expect.objectContaining({
          name: 'BookingSuccess',
          params: expect.objectContaining({ next_action: 'track_service' }),
        }),
      ]),
    }));
    expect(texts(r)).not.toContain('Embedded document upload');
  });

  it('allows opening Review & Pay from the progress steps only when every service is complete', async () => {
    mockParams = { mode: 'cart' };
    api.getBookingSummary.mockResolvedValue({
      enforced: true, ready: true, required_address_type: 'billing',
      items: [
        { key: 'c1', service_id: 1, variant_id: 14, cart_item_id: 11, bundle_item_id: null, service_name: 'PAN Card Services', form_version: 1, has_form_fields: true, status: 'complete', booking_ref: 'r-11', applicant: { applicant_type: 'self', name: 'Customer', mobile: '••••••2345', email: null, relationship: null }, errors: {}, code: null },
        { key: 'c2', service_id: 2, variant_id: 11, cart_item_id: 12, bundle_item_id: null, service_name: 'Aadhaar Update', form_version: null, has_form_fields: false, status: 'complete', booking_ref: 'r-12', applicant: { applicant_type: 'self', name: 'Customer', mobile: '••••••2345', email: null, relationship: null }, errors: {}, code: null },
      ],
    });

    const r = await render();
    expect(texts(r)).toContain('2 of 2 services ready');
    const reviewStep = r.root.findAll(button => button.props.accessibilityLabel === 'Go to step 2: Review & Pay')[0];

    expect(reviewStep).toBeTruthy();
    expect(reviewStep?.props.disabled).toBe(false);
    await act(async () => { reviewStep?.props.onPress(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
    expect(texts(r)).toContain('Embedded Review & Pay');
    expect(mockNavigate).not.toHaveBeenCalledWith('ServiceCheckoutScreen', expect.anything());

    await press(r, 'Simulate verified payment');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
    expect(texts(r)).toContain('Embedded document upload');
    expect(mockDocumentProps.routeParams).toEqual({ order_id: 17, parent_order_id: 'paid-order-1' });
    expect(r.root.findAll(node => node.props.accessibilityLabel === 'Step 3 of 3: Documents').length).toBeGreaterThan(0);
  });

  it('lists every cart line with its status and blocks continuing until all are complete', async () => {
    mockParams = { mode: 'cart' };
    api.getBookingSummary.mockResolvedValue({
      enforced: false, ready: false, required_address_type: 'billing',
      items: [
        { key: 'c1', service_id: 1, variant_id: 14, cart_item_id: 11, bundle_item_id: null, service_name: 'PAN Card Services', form_version: 1, has_form_fields: true, status: 'complete', booking_ref: 'r-11', applicant: { applicant_type: 'self', name: 'Booking Test Customer', mobile: '••••••2345', email: null, relationship: null }, errors: {}, code: null },
        { key: 'c2', service_id: 2, variant_id: 11, cart_item_id: 12, bundle_item_id: null, service_name: 'Aadhaar Update', form_version: null, has_form_fields: false, status: 'missing', booking_ref: null, applicant: null, errors: {}, code: null },
      ],
    });
    const r = await render();
    const all = texts(r);
    expect(api.getBookingSummary).toHaveBeenCalledWith({ source: 'cart' });
    expect(all).toEqual(expect.arrayContaining([
      '1 of 2 services ready', 'PAN Card Services', 'Completed', 'Aadhaar Update', 'Not started', 'Complete 1 more',
    ]));
    const cta = r.root.findAll(n => n.type === ServiceCardPressable && n.props.accessibilityState?.disabled === true)[0];
    expect(cta).toBeTruthy();
    const reviewStep = r.root.findAll(button => button.props.accessibilityLabel === 'Step 2: Review & Pay')[0];
    expect(reviewStep?.props.disabled).toBe(true);
  });
});
