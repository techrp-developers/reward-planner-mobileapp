// Request shapes sent to the booking, checkout and document endpoints.
const mockApi = { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() };
jest.mock('../../src/modules/common/auth/api/axios', () => ({ __esModule: true, default: mockApi }));
jest.mock('../../src/modules/common/auth/api/AuthAPI', () => ({
  getAuthHeaders: jest.fn(async () => ({ Authorization: 'Bearer t' })),
  clearAuthToken: jest.fn(),
}));
jest.mock('axios', () => {
  const instance = { get: jest.fn(), post: jest.fn(), delete: jest.fn(), interceptors: { request: { use: jest.fn() }, response: { use: jest.fn() } } };
  return { __esModule: true, default: { ...instance, create: () => instance }, ...instance };
});

const axios = require('axios').default;
const booking = require('../../src/modules/services/api/ServiceBookingAPI');
const cart = require('../../src/modules/services/api/CartAPI');
const bundle = require('../../src/modules/services/api/BundleAPI');
const documents = require('../../src/modules/services/api/DocumentAPI');
const { resolveNotificationTarget } = require('../../src/modules/common/notifications/notificationRouting');

beforeEach(() => jest.clearAllMocks());

describe('ServiceBookingAPI', () => {
  it('loads the effective form for a variant', async () => {
    mockApi.get.mockResolvedValueOnce({ data: { success: true, data: { service_id: 1, variant_id: 14, fields: [] } } });
    await booking.getBookingForm(1, 14);
    expect(mockApi.get).toHaveBeenCalledWith('/v1/service-booking/form', { params: { service_id: 1, variant_id: 14 } });
  });

  it('creates with POST and edits with PUT on the booking_ref', async () => {
    const body = { source: 'buy_now', service_id: 1, variant_id: 14, applicant_type: 'self', answers: {} };
    mockApi.post.mockResolvedValueOnce({ data: { success: true, data: { booking_ref: 'r1', status: 'complete' } } });
    mockApi.put.mockResolvedValueOnce({ data: { success: true, data: { booking_ref: 'r1', status: 'complete' } } });
    await booking.createBookingDetails(body);
    await booking.updateBookingDetails('r1', body);
    expect(mockApi.post).toHaveBeenCalledWith('/v1/service-booking/details', body);
    expect(mockApi.put).toHaveBeenCalledWith('/v1/service-booking/details/r1', body);
  });

  it('asks for cart or reference summaries', async () => {
    mockApi.get.mockResolvedValue({ data: { success: true, data: { ready: true, items: [] } } });
    await booking.getBookingSummary({ source: 'cart' });
    await booking.getBookingSummary({ bookingRefs: ['a', 'b'] });
    expect(mockApi.get).toHaveBeenNthCalledWith(1, '/v1/service-booking/summary', { params: { source: 'cart' } });
    expect(mockApi.get).toHaveBeenNthCalledWith(2, '/v1/service-booking/summary', { params: { booking_refs: 'a,b' } });
  });

  it('keeps the backend error code', async () => {
    mockApi.get.mockRejectedValueOnce({ response: { status: 409, data: { code: 'SERVICE_ENQUIRY_ONLY', message: 'Enquiry only' } } });
    await expect(booking.getBookingForm(5, 7)).rejects.toMatchObject({ status: 409, code: 'SERVICE_ENQUIRY_ONLY', message: 'Enquiry only' });
  });
});

describe('Place Order and previews carry booking references and the accepted total', () => {
  it('buy-now preview and order', async () => {
    axios.get.mockResolvedValueOnce({ data: { success: true } });
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    await cart.getBuyNowPreview({ service_id: 1, variant_id: 14, booking_ref: 'r1' });
    await cart.placeBuyNowOrder({ service_id: 1, variant_id: 14, address_id: 9, booking_ref: 'r1', expected_payable: 250.6 });
    expect(axios.get.mock.calls[0][1].params).toEqual({ service_id: 1, variant_id: 14, redeem_coins: 0, booking_ref: 'r1' });
    expect(axios.post.mock.calls[0][1]).toEqual({ service_id: 1, variant_id: 14, address_id: 9, redeem_coins: 0, booking_ref: 'r1', expected_payable: 250.6 });
  });

  it('cart order sends expected_payable (drafts are matched by cart item on the server)', async () => {
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    await cart.placeCartOrder({ address_id: 9, expected_payable: 3800 });
    expect(axios.post.mock.calls[0][1]).toEqual({ address_id: 9, redeem_coins: 0, expected_payable: 3800 });
  });

  it('bundle preview and order send booking_refs', async () => {
    axios.get.mockResolvedValueOnce({ data: { success: true } });
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    await bundle.getBuyNowBundlePreview({ bundle_id: 1, selected_items: [4, 5], booking_refs: ['a', 'b'] });
    await bundle.buyNowBundle({ bundle_id: 1, selected_items: [4, 5], address_id: 9, booking_refs: ['a', 'b'], expected_payable: 3800 });
    expect(axios.get.mock.calls[0][1].params).toEqual({ bundle_id: 1, selected_items: '4,5', redeem_coins: 0, booking_refs: 'a,b' });
    expect(axios.post.mock.calls[0][1]).toMatchObject({ booking_refs: ['a', 'b'], expected_payable: 3800 });
  });
});

describe('document submission', () => {
  // React Native's FormData records appended parts; Node's doesn't expose them.
  class RecordingFormData {
    _parts: Array<[string, unknown]> = [];
    append(key: string, value: unknown) { this._parts.push([key, value]); }
  }
  const realFormData = global.FormData;
  beforeAll(() => { (global as { FormData: unknown }).FormData = RecordingFormData; });
  afterAll(() => { (global as { FormData: unknown }).FormData = realFormData; });

  const appended = () => {
    const form = (axios.post.mock.calls[0][1] as { _parts?: Array<[string, unknown]> })._parts ?? [];
    return Object.fromEntries(form.map(([key, value]) => [key, typeof value === 'object' ? 'FILE' : value]));
  };

  it('uses the server field names document_number_<key> / expiry_date_<key>', async () => {
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    await documents.submitParentOrderDocuments('p1', [
      { field: 'pan_card', document_number: 'ABCDE1234F', expiry_date: '2030-01-31', file: { uri: 'file://x', name: 'pan.jpg', type: 'image/jpeg' } },
    ]);
    expect(appended()).toEqual({
      pan_card: 'FILE',
      document_number_pan_card: 'ABCDE1234F',
      expiry_date_pan_card: '2030-01-31',
    });
  });

  it('sends partial=true for Save & Upload Later', async () => {
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    await documents.submitParentOrderDocuments('p1', [
      { field: 'bt_form16', file: { uri: 'file://y', name: 'f.pdf', type: 'application/pdf' } },
    ], { partial: true });
    expect(appended()).toEqual({ bt_form16: 'FILE', partial: 'true' });
  });

  it('keys files and metadata by slot_ref on multi-applicant orders', async () => {
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    const you = '11111111-1111-4111-8111-111111111111';
    const father = '22222222-2222-4222-8222-222222222222';
    await documents.submitParentOrderDocuments('p1', [
      { field: you, document_number: 'ABCDE1234F', file: { uri: 'file://a', name: 'a.jpg', type: 'image/jpeg' } },
      { field: father, document_number: 'PQRSX9876Z', file: { uri: 'file://b', name: 'b.jpg', type: 'image/jpeg' } },
    ]);
    expect(appended()).toEqual({
      [you]: 'FILE', [`document_number_${you}`]: 'ABCDE1234F',
      [father]: 'FILE', [`document_number_${father}`]: 'PQRSX9876Z',
    });
  });
});

describe('service booking notifications', () => {
  const base = { actionUrl: '', module: 'service', screen: '', referenceType: '', destinationType: '', destinationId: '', metadata: null };
  it.each(['service_order_paid', 'service_documents_submitted', 'service_documents_required', 'service_order_in_progress', 'service_order_completed'])(
    '%s opens the order',
    type => {
      const result = resolveNotificationTarget({ ...base, type, referenceId: 'efa4e94c-7abe' });
      expect(result.route).toBe('ServiceStack');
      expect(result.params).toEqual({ screen: 'ServiceOrderDetail', params: { parent_order_id: 'efa4e94c-7abe' } });
    },
  );
});
