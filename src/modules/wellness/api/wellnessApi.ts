import api from '../../common/auth/api/axios';
import type {
  BookingDateOption,
  Counsellor,
  MindTopic,
  MoodCheckinOption,
  WellnessBooking,
  WellnessComplaint,
  WellnessHelpline,
  WellnessQuote,
  WellnessRefund,
  WellnessService,
} from '../constants/wellnessData';
import type { SessionMode } from '../navigation/types';

export interface WellnessSlotDay extends BookingDateOption {
  slots: string[];
}

export interface WellnessHomeResponse {
  quotes: WellnessQuote[];
  topics: MindTopic[];
  moods: MoodCheckinOption[];
  services: WellnessService[];
  counsellors: Counsellor[];
  helplines: WellnessHelpline[];
  freeIntroEligible?: boolean;
  isFirstTimeUser?: boolean;
}

export interface WellnessEnquiryRecord {
  id: number;
  enquiry_code: string;
  full_name: string;
  phone: string;
  email: string;
  location: string | null;
  topic: string;
  status: string;
  created_at: string;
}

export interface WellnessBookingsListResponse {
  upcoming: WellnessBooking[];
  past: WellnessBooking[];
  refunds: WellnessRefund[];
  freeIntroEligible?: boolean;
  isFirstTimeUser?: boolean;
}

export function extractApiErrorMessage(error: any, fallback: string): string {
  const apiMessage = error?.response?.data?.message;
  if (typeof apiMessage === 'string' && apiMessage.trim().length > 0) {
    return apiMessage.trim();
  }
  if (typeof error?.message === 'string' && error.message.trim().length > 0) {
    return error.message.trim();
  }
  return fallback;
}

export async function fetchWellnessHome(): Promise<WellnessHomeResponse> {
  const res = await api.get<{ success: boolean; data: WellnessHomeResponse }>(
    '/v1/wellness/home',
  );
  return res.data.data;
}

export async function fetchWellnessServices(params?: {
  kind?: 'single' | 'package';
  q?: string;
}): Promise<WellnessService[]> {
  const res = await api.get<{ success: boolean; data: WellnessService[] }>(
    '/v1/wellness/services',
    { params },
  );
  return res.data.data;
}

export async function fetchWellnessCounsellors(
  serviceCode?: string,
): Promise<Counsellor[]> {
  const res = await api.get<{ success: boolean; data: Counsellor[] }>(
    '/v1/wellness/counsellors',
    { params: serviceCode ? { serviceCode } : undefined },
  );
  return res.data.data;
}

export async function fetchWellnessSlots(
  counsellorCode: string,
  days = 5,
): Promise<WellnessSlotDay[]> {
  const res = await api.get<{ success: boolean; data: WellnessSlotDay[] }>(
    '/v1/wellness/slots',
    { params: { counsellorCode, days } },
  );
  return res.data.data;
}

export async function submitWellnessEnquiry(payload: {
  fullName: string;
  phone: string;
  email: string;
  location?: string;
  topic: string;
}): Promise<WellnessEnquiryRecord> {
  const res = await api.post<{
    success: boolean;
    message?: string;
    data: WellnessEnquiryRecord;
  }>('/v1/wellness/enquiries', payload);
  return res.data.data;
}

export async function fetchMyWellnessEnquiries(): Promise<WellnessEnquiryRecord[]> {
  const res = await api.get<{ success: boolean; data: WellnessEnquiryRecord[] }>(
    '/v1/wellness/enquiries',
  );
  return res.data.data;
}

export async function createWellnessBooking(payload: {
  serviceCode: string;
  counsellorCode: string;
  mode: SessionMode;
  sessionDate: string;
  timeSlot: string;
}): Promise<{
  booking: WellnessBooking;
  freeIntroEligible?: boolean;
  isFirstTimeUser: boolean;
}> {
  const res = await api.post<{
    success: boolean;
    data: {
      booking: WellnessBooking;
      freeIntroEligible?: boolean;
      isFirstTimeUser: boolean;
    };
  }>('/v1/wellness/bookings', payload);
  return res.data.data;
}

export async function fetchMyWellnessBookings(): Promise<WellnessBookingsListResponse> {
  const res = await api.get<{
    success: boolean;
    data: WellnessBookingsListResponse;
  }>('/v1/wellness/bookings');
  return res.data.data;
}

export async function rescheduleWellnessBooking(
  bookingCode: string,
  payload: {
    sessionDate: string;
    timeSlot: string;
    mode?: SessionMode;
    counsellorCode?: string;
  },
): Promise<WellnessBooking> {
  const res = await api.patch<{ success: boolean; data: WellnessBooking }>(
    `/v1/wellness/bookings/${encodeURIComponent(bookingCode)}/reschedule`,
    payload,
  );
  return res.data.data;
}

export async function cancelWellnessBooking(bookingCode: string): Promise<{
  booking: WellnessBooking;
  refund: WellnessRefund | null;
  freeIntroEligible?: boolean;
}> {
  const res = await api.post<{
    success: boolean;
    data: {
      booking: WellnessBooking;
      refund: WellnessRefund | null;
      freeIntroEligible?: boolean;
    };
  }>(`/v1/wellness/bookings/${encodeURIComponent(bookingCode)}/cancel`);
  return res.data.data;
}

export async function markWellnessCalendarAdded(bookingCode: string): Promise<void> {
  await api.patch(
    `/v1/wellness/bookings/${encodeURIComponent(bookingCode)}/calendar`,
  );
}

export async function submitWellnessComplaint(payload: {
  bookingCode?: string;
  category: string;
  details: string;
}): Promise<WellnessComplaint> {
  const res = await api.post<{ success: boolean; data: WellnessComplaint }>(
    '/v1/wellness/complaints',
    payload,
  );
  return res.data.data;
}

export async function fetchMyWellnessComplaints(): Promise<WellnessComplaint[]> {
  const res = await api.get<{ success: boolean; data: WellnessComplaint[] }>(
    '/v1/wellness/complaints',
  );
  return res.data.data;
}
