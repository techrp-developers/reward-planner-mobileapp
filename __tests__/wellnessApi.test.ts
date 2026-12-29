jest.mock('../src/modules/common/auth/api/axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

import api from '../src/modules/common/auth/api/axios';
import {
  cancelWellnessBooking,
  createWellnessBooking,
  fetchMyWellnessBookings,
  fetchWellnessCounsellors,
  fetchWellnessHome,
  fetchWellnessServices,
  fetchWellnessSlots,
  markWellnessCalendarAdded,
  rescheduleWellnessBooking,
  submitWellnessComplaint,
  submitWellnessEnquiry,
} from '../src/modules/wellness/api/wellnessApi';

const mockApi = api as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  patch: jest.Mock;
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('wellnessApi HTTP endpoints', () => {
  it('calls GET endpoints for home catalog, services, counsellors, and live slots', async () => {
    mockApi.get.mockResolvedValue({ data: { success: true, data: { quotes: [] } } });
    await fetchWellnessHome();
    expect(mockApi.get).toHaveBeenCalledWith('/v1/wellness/home');

    mockApi.get.mockResolvedValue({ data: { success: true, data: [] } });
    await fetchWellnessServices({ kind: 'package', q: 'care' });
    expect(mockApi.get).toHaveBeenCalledWith('/v1/wellness/services', {
      params: { kind: 'package', q: 'care' },
    });

    await fetchWellnessCounsellors('care-for-her');
    expect(mockApi.get).toHaveBeenCalledWith('/v1/wellness/counsellors', {
      params: { serviceCode: 'care-for-her' },
    });

    await fetchWellnessSlots('dr-meera', 5);
    expect(mockApi.get).toHaveBeenCalledWith('/v1/wellness/slots', {
      params: { counsellorCode: 'dr-meera', days: 5 },
    });
  });

  it('calls POST/PATCH endpoints for enquiries, bookings, reschedule, cancel, and complaints', async () => {
    mockApi.post.mockResolvedValue({ data: { success: true, data: { enquiry_code: 'WE-10001' } } });
    await submitWellnessEnquiry({
      fullName: 'Riya',
      phone: '9876543210',
      email: 'riya@corp.in',
      topic: 'CareForHER',
    });
    expect(mockApi.post).toHaveBeenCalledWith('/v1/wellness/enquiries', {
      fullName: 'Riya',
      phone: '9876543210',
      email: 'riya@corp.in',
      topic: 'CareForHER',
    });

    mockApi.post.mockResolvedValue({ data: { success: true, data: { booking: {}, isFirstTimeUser: false } } });
    await createWellnessBooking({
      serviceCode: 'one-on-one',
      counsellorCode: 'dr-meera',
      mode: 'online',
      sessionDate: '2026-12-23',
      timeSlot: '11:30',
    });
    expect(mockApi.post).toHaveBeenCalledWith('/v1/wellness/bookings', {
      serviceCode: 'one-on-one',
      counsellorCode: 'dr-meera',
      mode: 'online',
      sessionDate: '2026-12-23',
      timeSlot: '11:30',
    });

    mockApi.get.mockResolvedValue({ data: { success: true, data: { upcoming: [], past: [], refunds: [], walletBalance: 100 } } });
    await fetchMyWellnessBookings();
    expect(mockApi.get).toHaveBeenCalledWith('/v1/wellness/bookings');

    mockApi.patch.mockResolvedValue({ data: { success: true, data: {} } });
    await rescheduleWellnessBooking('RP-480001', {
      sessionDate: '2026-12-24',
      timeSlot: '15:00',
    });
    expect(mockApi.patch).toHaveBeenCalledWith(
      '/v1/wellness/bookings/RP-480001/reschedule',
      { sessionDate: '2026-12-24', timeSlot: '15:00' },
    );

    mockApi.post.mockResolvedValue({ data: { success: true, data: {} } });
    await cancelWellnessBooking('RP-480001');
    expect(mockApi.post).toHaveBeenCalledWith('/v1/wellness/bookings/RP-480001/cancel');

    mockApi.patch.mockResolvedValue({ data: { success: true } });
    await markWellnessCalendarAdded('RP-480001');
    expect(mockApi.patch).toHaveBeenCalledWith('/v1/wellness/bookings/RP-480001/calendar');

    await submitWellnessComplaint({
      bookingCode: 'RP-480001',
      category: 'Audio issue',
      details: 'Audio broke during session',
    });
    expect(mockApi.post).toHaveBeenCalledWith('/v1/wellness/complaints', {
      bookingCode: 'RP-480001',
      category: 'Audio issue',
      details: 'Audio broke during session',
    });
  });
});
