import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../../common/auth/context/AuthContext';
import { fetchUserInfo } from '../../common/auth/api/AuthAPI';
import { fetchWalletBalance } from '../../ecommerce/api/WalleteAPI';
import {
  COUNSELLORS,
  DEFAULT_PREVIEW_POINTS,
  TIME_SLOTS,
  WELLNESS_SERVICES,
  buildUpcomingBookingDates,
  createBookingDateOptionFromIso,
  createInitialSeedBookings,
  createInitialSeedRefunds,
  type BookingDateOption,
  type Counsellor,
  type WellnessBooking,
  type WellnessComplaint,
  type WellnessEnquiry,
  type WellnessRefund,
  type WellnessService,
} from '../constants/wellnessData';
import type { SessionMode } from '../navigation/types';
import {
  computeRefundBreakdown,
  generateBookingId,
  generateComplaintId,
  generateEnquiryId,
  generateRefundId,
} from '../utils/wellnessFormat';

export interface BookingDraft {
  serviceId: string;
  counsellorId: string;
  mode: SessionMode;
  dateOption: BookingDateOption;
  timeSlot: string;
  usePoints: boolean;
  paymentMethod: 'upi_card_netbanking';
  rescheduleBookingId: string | null;
}

interface WellnessContextValue {
  employeeName: string;
  employeeFirstName: string;
  availablePoints: number;
  upcomingDates: BookingDateOption[];
  services: WellnessService[];
  counsellors: Counsellor[];
  bookings: WellnessBooking[];
  upcomingBookings: WellnessBooking[];
  pastBookings: WellnessBooking[];
  nextUpcomingBooking: WellnessBooking | null;
  refunds: WellnessRefund[];
  complaints: WellnessComplaint[];
  enquiries: WellnessEnquiry[];
  draft: BookingDraft;
  startBookingDraft: (options?: {
    serviceId?: string;
    rescheduleBookingId?: string;
    dateIso?: string;
  }) => void;
  updateDraft: (patch: Partial<BookingDraft>) => void;
  confirmBooking: (options: {
    usePoints: boolean;
  }) => { booking: WellnessBooking; rescheduled: boolean };
  cancelBooking: (bookingId: string) => WellnessRefund | null;
  markCalendarAdded: (bookingId: string) => void;
  submitComplaint: (payload: {
    bookingId?: string;
    category: string;
    details: string;
  }) => WellnessComplaint;
  submitEnquiry: (payload: {
    fullName: string;
    phone: string;
    email: string;
    location?: string;
    topic: string;
  }) => WellnessEnquiry;
  getServiceById: (id: string) => WellnessService;
  getCounsellorById: (id: string) => Counsellor;
  getBookingById: (id: string) => WellnessBooking | undefined;
}

const WellnessContext = createContext<WellnessContextValue | null>(null);

export function WellnessProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const upcomingDates = useMemo(() => buildUpcomingBookingDates(new Date(), 5), []);

  const [employeeName, setEmployeeName] = useState<string>(
    () => user?.name?.trim() || 'Ananya Verma',
  );
  const [availablePoints, setAvailablePoints] = useState<number>(
    DEFAULT_PREVIEW_POINTS,
  );
  const [bookings, setBookings] = useState<WellnessBooking[]>(() =>
    createInitialSeedBookings(new Date()),
  );
  const [refunds, setRefunds] = useState<WellnessRefund[]>(() =>
    createInitialSeedRefunds(),
  );
  const [complaints, setComplaints] = useState<WellnessComplaint[]>([]);
  const [enquiries, setEnquiries] = useState<WellnessEnquiry[]>([]);

  const [draft, setDraft] = useState<BookingDraft>(() => ({
    serviceId: WELLNESS_SERVICES[0].id,
    counsellorId: COUNSELLORS[0].id,
    mode: 'online',
    dateOption: upcomingDates[1] ?? upcomingDates[0],
    timeSlot: TIME_SLOTS[2], // 13:00
    usePoints: true,
    paymentMethod: 'upi_card_netbanking',
    rescheduleBookingId: null,
  }));

  useEffect(() => {
    if (user?.name?.trim()) {
      setEmployeeName(user.name.trim());
    }
  }, [user?.name]);

  useEffect(() => {
    let active = true;
    async function hydrateUserAndWallet() {
      if (!isAuthenticated) return;
      try {
        const info = await fetchUserInfo();
        const apiName =
          info?.name?.trim() ||
          info?.user?.name?.trim() ||
          info?.user?.first_name?.trim();
        if (active && apiName) {
          setEmployeeName(apiName);
        }
      } catch {
        // Keep fallback name
      }

      try {
        const wallet = await fetchWalletBalance();
        if (
          active &&
          wallet?.success &&
          typeof wallet?.data?.balance === 'number'
        ) {
          setAvailablePoints(Math.max(0, Math.round(wallet.data.balance)));
        }
      } catch {
        // Keep preview points fallback
      }
    }
    hydrateUserAndWallet();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const getServiceById = useCallback((id: string): WellnessService => {
    return (
      WELLNESS_SERVICES.find(item => item.id === id) ?? WELLNESS_SERVICES[0]
    );
  }, []);

  const getCounsellorById = useCallback((id: string): Counsellor => {
    return COUNSELLORS.find(item => item.id === id) ?? COUNSELLORS[0];
  }, []);

  const getBookingById = useCallback(
    (id: string): WellnessBooking | undefined => {
      return bookings.find(item => item.id === id);
    },
    [bookings],
  );

  const startBookingDraft = useCallback(
    (options?: {
      serviceId?: string;
      rescheduleBookingId?: string;
      dateIso?: string;
    }) => {
      if (options?.rescheduleBookingId) {
        const existing = bookings.find(
          item => item.id === options.rescheduleBookingId,
        );
        if (existing) {
          const service = getServiceById(existing.serviceId);
          const matchedDate =
            upcomingDates.find(d => d.isoDate === existing.isoDate) ??
            upcomingDates[1] ??
            upcomingDates[0];
          const supportedMode: SessionMode = service.modes.includes(existing.mode)
            ? existing.mode
            : service.modes[0];
          setDraft({
            serviceId: service.id,
            counsellorId: existing.counsellorId,
            mode: supportedMode,
            dateOption: matchedDate,
            timeSlot: TIME_SLOTS.includes(existing.timeSlot)
              ? existing.timeSlot
              : TIME_SLOTS[2],
            usePoints: existing.pointsUsed > 0,
            paymentMethod: 'upi_card_netbanking',
            rescheduleBookingId: existing.id,
          });
          return;
        }
      }

      const service = getServiceById(
        options?.serviceId ?? WELLNESS_SERVICES[0].id,
      );
      const defaultCounsellorId =
        service.counsellorIds[0] ?? COUNSELLORS[0].id;
      const defaultMode: SessionMode = service.modes.includes('online')
        ? 'online'
        : service.modes[0];

      const resolvedDate =
        (options?.dateIso
          ? upcomingDates.find(item => item.isoDate === options.dateIso) ??
            createBookingDateOptionFromIso(options.dateIso)
          : null) ??
        upcomingDates[1] ??
        upcomingDates[0];

      setDraft({
        serviceId: service.id,
        counsellorId: defaultCounsellorId,
        mode: defaultMode,
        dateOption: resolvedDate,
        timeSlot: TIME_SLOTS[2],
        usePoints: true,
        paymentMethod: 'upi_card_netbanking',
        rescheduleBookingId: null,
      });
    },
    [bookings, getServiceById, upcomingDates],
  );

  const updateDraft = useCallback((patch: Partial<BookingDraft>) => {
    setDraft(prev => ({ ...prev, ...patch }));
  }, []);

  const confirmBooking = useCallback(
    ({ usePoints }: { usePoints: boolean }) => {
      const service = getServiceById(draft.serviceId);
      const counsellor = getCounsellorById(draft.counsellorId);

      if (draft.rescheduleBookingId) {
        let updatedBooking: WellnessBooking | null = null;
        setBookings(prev =>
          prev.map(item => {
            if (item.id !== draft.rescheduleBookingId) return item;
            updatedBooking = {
              ...item,
              counsellorId: counsellor.id,
              counsellorName: counsellor.name,
              counsellorInitials: counsellor.initials,
              mode: draft.mode,
              dateLabel: draft.dateOption.fullDateLabel,
              dayShort: draft.dateOption.dayShort,
              isoDate: draft.dateOption.isoDate,
              timeSlot: draft.timeSlot,
              daysFromNow: draft.dateOption.daysFromNow,
              hoursUntilSession: draft.dateOption.hoursFromNow,
              status: 'upcoming',
            };
            return updatedBooking;
          }),
        );

        if (updatedBooking) {
          return { booking: updatedBooking, rescheduled: true };
        }
      }

      const pointsUsed = usePoints
        ? Math.min(availablePoints, service.price)
        : 0;
      const amountPaid = Math.max(0, service.price - pointsUsed);

      if (pointsUsed > 0) {
        setAvailablePoints(prev => Math.max(0, prev - pointsUsed));
      }

      const newBooking: WellnessBooking = {
        id: generateBookingId(),
        serviceId: service.id,
        serviceTitle: service.title,
        shortTitle: service.shortTitle,
        durationMinutes: service.durationMinutes,
        sessionsCount: service.sessionsCount,
        counsellorId: counsellor.id,
        counsellorName: counsellor.name,
        counsellorInitials: counsellor.initials,
        partnerName: counsellor.partnerName,
        mode: draft.mode,
        dateLabel: draft.dateOption.fullDateLabel,
        dayShort: draft.dateOption.dayShort,
        isoDate: draft.dateOption.isoDate,
        timeSlot: draft.timeSlot,
        daysFromNow: draft.dateOption.daysFromNow,
        hoursUntilSession: draft.dateOption.hoursFromNow,
        sessionFee: service.price,
        pointsUsed,
        amountPaid,
        paymentMethodLabel:
          amountPaid === 0
            ? 'RewardPlanners points'
            : pointsUsed > 0
            ? 'UPI + RewardPlanners points'
            : 'UPI / card / net banking',
        status: 'upcoming',
        createdAt: new Date().toISOString(),
        calendarAdded: false,
      };

      setBookings(prev => [newBooking, ...prev]);
      return { booking: newBooking, rescheduled: false };
    },
    [availablePoints, draft, getCounsellorById, getServiceById],
  );

  const cancelBooking = useCallback(
    (bookingId: string): WellnessRefund | null => {
      const target = bookings.find(
        item => item.id === bookingId && item.status === 'upcoming',
      );
      if (!target) return null;

      const breakdown = computeRefundBreakdown(
        target.amountPaid,
        target.pointsUsed,
        target.hoursUntilSession,
      );

      setBookings(prev =>
        prev.map(item =>
          item.id === bookingId ? { ...item, status: 'cancelled' } : item,
        ),
      );

      if (breakdown.pointsRestored > 0) {
        setAvailablePoints(prev => prev + breakdown.pointsRestored);
      }

      const newRefund: WellnessRefund = {
        id: generateRefundId(),
        bookingId: target.id,
        serviceTitle: target.serviceTitle,
        counsellorName: target.counsellorName,
        refundAmount: breakdown.refundAmount,
        pointsRestored: breakdown.pointsRestored,
        requestedDateLabel: 'Today',
        expectedTimeline: '5–7 working days to original payment method',
        status: 'In progress',
        reason: `Cancelled ${target.hoursUntilSession} hours before session`,
      };

      setRefunds(prev => [newRefund, ...prev]);
      return newRefund;
    },
    [bookings],
  );

  const markCalendarAdded = useCallback((bookingId: string) => {
    setBookings(prev =>
      prev.map(item =>
        item.id === bookingId ? { ...item, calendarAdded: true } : item,
      ),
    );
  }, []);

  const submitComplaint = useCallback(
    ({
      bookingId,
      category,
      details,
    }: {
      bookingId?: string;
      category: string;
      details: string;
    }): WellnessComplaint => {
      const entry: WellnessComplaint = {
        id: generateComplaintId(),
        bookingId,
        category,
        details: details.trim(),
        createdAtLabel: 'Just now',
      };
      setComplaints(prev => [entry, ...prev]);
      return entry;
    },
    [],
  );

  const submitEnquiry = useCallback(
    ({
      fullName,
      phone,
      email,
      location,
      topic,
    }: {
      fullName: string;
      phone: string;
      email: string;
      location?: string;
      topic: string;
    }): WellnessEnquiry => {
      const entry: WellnessEnquiry = {
        id: generateEnquiryId(),
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        location: location?.trim() ? location.trim() : undefined,
        topic: topic.trim(),
        createdAtLabel: 'Just now',
      };
      setEnquiries(prev => [entry, ...prev]);
      return entry;
    },
    [],
  );

  const upcomingBookings = useMemo(
    () =>
      bookings
        .filter(item => item.status === 'upcoming')
        .slice()
        .sort((a, b) => a.daysFromNow - b.daysFromNow),
    [bookings],
  );

  const pastBookings = useMemo(
    () => bookings.filter(item => item.status !== 'upcoming'),
    [bookings],
  );

  const nextUpcomingBooking = upcomingBookings[0] ?? null;
  const employeeFirstName = useMemo(
    () => employeeName.trim().split(/\s+/)[0] || 'Friend',
    [employeeName],
  );

  const value = useMemo<WellnessContextValue>(
    () => ({
      employeeName,
      employeeFirstName,
      availablePoints,
      upcomingDates,
      services: WELLNESS_SERVICES,
      counsellors: COUNSELLORS,
      bookings,
      upcomingBookings,
      pastBookings,
      nextUpcomingBooking,
      refunds,
      complaints,
      enquiries,
      draft,
      startBookingDraft,
      updateDraft,
      confirmBooking,
      cancelBooking,
      markCalendarAdded,
      submitComplaint,
      submitEnquiry,
      getServiceById,
      getCounsellorById,
      getBookingById,
    }),
    [
      employeeName,
      employeeFirstName,
      availablePoints,
      upcomingDates,
      bookings,
      upcomingBookings,
      pastBookings,
      nextUpcomingBooking,
      refunds,
      complaints,
      enquiries,
      draft,
      startBookingDraft,
      updateDraft,
      confirmBooking,
      cancelBooking,
      markCalendarAdded,
      submitComplaint,
      submitEnquiry,
      getServiceById,
      getCounsellorById,
      getBookingById,
    ],
  );

  return (
    <WellnessContext.Provider value={value}>{children}</WellnessContext.Provider>
  );
}

export function useWellness(): WellnessContextValue {
  const ctx = useContext(WellnessContext);
  if (!ctx) {
    throw new Error('useWellness must be used inside WellnessProvider');
  }
  return ctx;
}
