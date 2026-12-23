import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '../../common/auth/context/AuthContext';
import { fetchUserInfo } from '../../common/auth/api/AuthAPI';
import {
  AASRA_NUMBER,
  COUNSELLORS,
  EMERGENCY_CALL_NUMBER,
  MIND_TOPICS,
  MOOD_CHECKINS,
  MPOWER_MINDS_NUMBER,
  SUPPORT_HELPLINES,
  TELE_MANAS_NUMBER,
  TIME_SLOTS,
  WELLNESS_QUOTES,
  WELLNESS_SERVICES,
  buildUpcomingBookingDates,
  createBookingDateOptionFromIso,
  createInitialSeedBookings,
  createInitialSeedRefunds,
  getServicePriceForMode,
  type BookingDateOption,
  type Counsellor,
  type MindTopic,
  type MoodCheckinOption,
  type WellnessBooking,
  type WellnessComplaint,
  type WellnessEnquiry,
  type WellnessHelpline,
  type WellnessQuote,
  type WellnessRefund,
  type WellnessService,
} from '../constants/wellnessData';
import type { SessionMode } from '../navigation/types';
import {
  cancelWellnessBooking,
  createWellnessBooking,
  extractApiErrorMessage,
  fetchMyWellnessBookings,
  fetchMyWellnessComplaints,
  fetchMyWellnessEnquiries,
  fetchWellnessHome,
  fetchWellnessSlots,
  markWellnessCalendarAdded,
  rescheduleWellnessBooking,
  submitWellnessComplaint,
  submitWellnessEnquiry,
  type WellnessSlotDay,
} from '../api/wellnessApi';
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
  paymentMethod: 'upi_card_netbanking';
  rescheduleBookingId: string | null;
}

const DEFAULT_HELPLINES: WellnessHelpline[] = [
  {
    id: 'emergency-112',
    label: 'Emergency',
    subtitle: 'Immediate crisis & emergency response',
    phone: `Call ${EMERGENCY_CALL_NUMBER}`,
    phoneDial: EMERGENCY_CALL_NUMBER,
    kind: 'emergency',
  },
  {
    id: 'tele-manas',
    label: 'Tele-MANAS mental health line',
    subtitle: '24×7 Govt. of India mental health support',
    phone: TELE_MANAS_NUMBER,
    phoneDial: TELE_MANAS_NUMBER,
    kind: 'primary',
  },
  ...SUPPORT_HELPLINES.map(h => ({
    ...h,
    phoneDial: h.id === 'mpower-minds' ? MPOWER_MINDS_NUMBER : AASRA_NUMBER,
    kind: 'partner' as const,
  })),
];

interface WellnessContextValue {
  employeeName: string;
  employeeFirstName: string;
  isFirstTimeUser: boolean;
  upcomingDates: BookingDateOption[];
  quotes: WellnessQuote[];
  mindTopics: MindTopic[];
  moodOptions: MoodCheckinOption[];
  services: WellnessService[];
  counsellors: Counsellor[];
  helplines: WellnessHelpline[];
  slotsByCounsellor: Record<string, WellnessSlotDay[]>;
  bookings: WellnessBooking[];
  upcomingBookings: WellnessBooking[];
  pastBookings: WellnessBooking[];
  nextUpcomingBooking: WellnessBooking | null;
  refunds: WellnessRefund[];
  complaints: WellnessComplaint[];
  enquiries: WellnessEnquiry[];
  isLoadingData: boolean;
  draft: BookingDraft;
  refreshWellnessData: () => Promise<void>;
  loadSlotsForCounsellor: (counsellorCode: string) => Promise<void>;
  startBookingDraft: (options?: {
    serviceId?: string;
    rescheduleBookingId?: string;
    dateIso?: string;
  }) => void;
  updateDraft: (patch: Partial<BookingDraft>) => void;
  confirmBooking: () => Promise<{ booking: WellnessBooking; rescheduled: boolean }>;
  cancelBooking: (bookingId: string) => Promise<WellnessRefund | null>;
  markCalendarAdded: (bookingId: string) => Promise<void>;
  submitComplaint: (payload: {
    bookingId?: string;
    category: string;
    details: string;
  }) => Promise<WellnessComplaint>;
  submitEnquiry: (payload: {
    fullName: string;
    phone: string;
    email: string;
    location?: string;
    topic: string;
  }) => Promise<WellnessEnquiry>;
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
  const [isFirstTimeUser, setIsFirstTimeUser] = useState<boolean>(true);
  const [quotes, setQuotes] = useState<WellnessQuote[]>(WELLNESS_QUOTES);
  const [mindTopics, setMindTopics] = useState<MindTopic[]>(MIND_TOPICS);
  const [moodOptions, setMoodOptions] =
    useState<MoodCheckinOption[]>(MOOD_CHECKINS);
  const [services, setServices] = useState<WellnessService[]>(WELLNESS_SERVICES);
  const [counsellors, setCounsellors] = useState<Counsellor[]>(COUNSELLORS);
  const [helplines, setHelplines] =
    useState<WellnessHelpline[]>(DEFAULT_HELPLINES);
  const [slotsByCounsellor, setSlotsByCounsellor] = useState<
    Record<string, WellnessSlotDay[]>
  >({});

  const [bookings, setBookings] = useState<WellnessBooking[]>(() =>
    createInitialSeedBookings(new Date()),
  );
  const [refunds, setRefunds] = useState<WellnessRefund[]>(() =>
    createInitialSeedRefunds(),
  );
  const [complaints, setComplaints] = useState<WellnessComplaint[]>([]);
  const [enquiries, setEnquiries] = useState<WellnessEnquiry[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const defaultPaidServiceId =
    WELLNESS_SERVICES.find(item => item.id === 'one-on-one')?.id ??
    WELLNESS_SERVICES[0].id;

  const [draft, setDraft] = useState<BookingDraft>(() => ({
    serviceId: defaultPaidServiceId,
    counsellorId: COUNSELLORS[0].id,
    mode: 'online',
    dateOption: upcomingDates[1] ?? upcomingDates[0],
    timeSlot: TIME_SLOTS[2],
    paymentMethod: 'upi_card_netbanking',
    rescheduleBookingId: null,
  }));

  useEffect(() => {
    if (user?.name?.trim()) {
      setEmployeeName(user.name.trim());
    }
  }, [user?.name]);

  const refreshWellnessData = useCallback(async () => {
    if (!mountedRef.current) return;
    setIsLoadingData(true);
    try {
      const home = await fetchWellnessHome();
      if (!mountedRef.current) return;
      if (home?.quotes?.length) setQuotes(home.quotes);
      if (home?.topics?.length) setMindTopics(home.topics);
      if (home?.moods?.length) setMoodOptions(home.moods);
      if (home?.services?.length) setServices(home.services);
      if (home?.counsellors?.length) setCounsellors(home.counsellors);
      if (home?.helplines?.length) setHelplines(home.helplines);
      const eligibleHome =
        typeof home?.freeIntroEligible === 'boolean'
          ? home.freeIntroEligible
          : home?.isFirstTimeUser;
      if (typeof eligibleHome === 'boolean') {
        setIsFirstTimeUser(eligibleHome);
      }
    } catch {
      // Keep fallback data seamlessly when offline or unconfigured
    }

    if (isAuthenticated && mountedRef.current) {
      try {
        const [sessionRes, enquiriesRes, complaintsRes] = await Promise.all([
          fetchMyWellnessBookings(),
          fetchMyWellnessEnquiries(),
          fetchMyWellnessComplaints(),
        ]);
        if (!mountedRef.current) return;

        if (sessionRes) {
          setBookings([...(sessionRes.upcoming || []), ...(sessionRes.past || [])]);
          setRefunds(sessionRes.refunds || []);
          const eligibleBookings =
            typeof sessionRes.freeIntroEligible === 'boolean'
              ? sessionRes.freeIntroEligible
              : sessionRes.isFirstTimeUser;
          if (typeof eligibleBookings === 'boolean') {
            setIsFirstTimeUser(eligibleBookings);
          }
        }
        if (Array.isArray(enquiriesRes)) {
          setEnquiries(
            enquiriesRes.map(item => ({
              id: item.enquiry_code || `WE-${item.id}`,
              fullName: item.full_name,
              phone: item.phone,
              email: item.email,
              location: item.location || undefined,
              topic: item.topic,
              createdAtLabel: item.created_at
                ? String(item.created_at).slice(0, 10)
                : 'Recent',
            })),
          );
        }
        if (Array.isArray(complaintsRes)) {
          setComplaints(complaintsRes);
        }
      } catch {
        // Ignore silent hydration failures
      }
    }

    if (mountedRef.current) {
      setIsLoadingData(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;

    async function hydrateUserAndWellness() {
      await refreshWellnessData();
      if (!isAuthenticated || !active) return;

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
        // Keep user name
      }
    }

    hydrateUserAndWellness();
    return () => {
      active = false;
    };
  }, [isAuthenticated, refreshWellnessData]);

  const loadSlotsForCounsellor = useCallback(async (counsellorCode: string) => {
    if (!counsellorCode) return;
    try {
      const days = await fetchWellnessSlots(counsellorCode, 5);
      if (Array.isArray(days) && days.length > 0) {
        setSlotsByCounsellor(prev => ({
          ...prev,
          [counsellorCode]: days,
        }));
      }
    } catch {
      // Fallback to default TIME_SLOTS + upcomingDates
    }
  }, []);

  const getServiceById = useCallback(
    (id: string): WellnessService => {
      return services.find(item => item.id === id) ?? services[0];
    },
    [services],
  );

  const getCounsellorById = useCallback(
    (id: string): Counsellor => {
      return counsellors.find(item => item.id === id) ?? counsellors[0];
    },
    [counsellors],
  );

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
            createBookingDateOptionFromIso(existing.isoDate) ??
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
            paymentMethod: 'upi_card_netbanking',
            rescheduleBookingId: existing.id,
          });
          return;
        }
      }

      const fallbackId =
        services.find(item => item.id === 'one-on-one')?.id ?? services[0].id;
      const service = getServiceById(options?.serviceId ?? fallbackId);
      const defaultCounsellorId =
        service.counsellorIds[0] ?? counsellors[0].id;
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
        paymentMethod: 'upi_card_netbanking',
        rescheduleBookingId: null,
      });
    },
    [bookings, counsellors, getServiceById, services, upcomingDates],
  );

  const updateDraft = useCallback((patch: Partial<BookingDraft>) => {
    setDraft(prev => ({ ...prev, ...patch }));
  }, []);

  const confirmBooking = useCallback(
    async () => {
      const service = getServiceById(draft.serviceId);
      const counsellor = getCounsellorById(draft.counsellorId);
      const fee = getServicePriceForMode(service, draft.mode);

      if (draft.rescheduleBookingId) {
        if (isAuthenticated) {
          try {
            const updated = await rescheduleWellnessBooking(
              draft.rescheduleBookingId,
              {
                sessionDate: draft.dateOption.isoDate,
                timeSlot: draft.timeSlot,
                mode: draft.mode,
                counsellorCode: draft.counsellorId,
              },
            );
            setBookings(prev =>
              prev.map(item => (item.id === updated.id ? updated : item)),
            );
            void loadSlotsForCounsellor(counsellor.id);
            return { booking: updated, rescheduled: true };
          } catch (error: any) {
            throw new Error(
              extractApiErrorMessage(error, 'Unable to reschedule session right now.'),
            );
          }
        }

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

      if (isAuthenticated) {
        try {
          const result = await createWellnessBooking({
            serviceCode: service.id,
            counsellorCode: counsellor.id,
            mode: draft.mode,
            sessionDate: draft.dateOption.isoDate,
            timeSlot: draft.timeSlot,
          });
          setBookings(prev => [result.booking, ...prev]);
          const nextEligible =
            typeof result.freeIntroEligible === 'boolean'
              ? result.freeIntroEligible
              : typeof result.isFirstTimeUser === 'boolean'
              ? result.isFirstTimeUser
              : service.id === 'free-intro-15'
              ? false
              : isFirstTimeUser;
          setIsFirstTimeUser(nextEligible);
          void loadSlotsForCounsellor(counsellor.id);
          return { booking: result.booking, rescheduled: false };
        } catch (error: any) {
          throw new Error(
            extractApiErrorMessage(error, 'Unable to complete wellness booking right now.'),
          );
        }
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
        sessionFee: fee,
        pointsUsed: 0,
        amountPaid: fee,
        paymentMethodLabel:
          fee === 0
            ? 'Complimentary 15-min session'
            : 'UPI / card / net banking',
        status: 'upcoming',
        createdAt: new Date().toISOString(),
        calendarAdded: false,
      };

      setBookings(prev => [newBooking, ...prev]);
      if (service.id === 'free-intro-15') {
        setIsFirstTimeUser(false);
      }
      return { booking: newBooking, rescheduled: false };
    },
    [
      draft,
      getCounsellorById,
      getServiceById,
      isAuthenticated,
      isFirstTimeUser,
      loadSlotsForCounsellor,
    ],
  );

  const cancelBooking = useCallback(
    async (bookingId: string): Promise<WellnessRefund | null> => {
      const target = bookings.find(
        item => item.id === bookingId && item.status === 'upcoming',
      );
      if (!target) return null;

      if (isAuthenticated) {
        try {
          const result = await cancelWellnessBooking(bookingId);
          setBookings(prev =>
            prev.map(item => (item.id === bookingId ? result.booking : item)),
          );
          if (typeof result.freeIntroEligible === 'boolean') {
            setIsFirstTimeUser(result.freeIntroEligible);
          } else if (target.serviceId === 'free-intro-15') {
            setIsFirstTimeUser(true);
          }
          if (result.refund) {
            setRefunds(prev => [result.refund!, ...prev]);
          }
          void loadSlotsForCounsellor(target.counsellorId);
          return result.refund;
        } catch (error: any) {
          throw new Error(
            extractApiErrorMessage(error, 'Unable to cancel session right now.'),
          );
        }
      }

      const breakdown = computeRefundBreakdown(
        target.amountPaid,
        0,
        target.hoursUntilSession,
      );

      setBookings(prev =>
        prev.map(item =>
          item.id === bookingId ? { ...item, status: 'cancelled' } : item,
        ),
      );
      if (target.serviceId === 'free-intro-15') {
        setIsFirstTimeUser(true);
      }

      if (breakdown.refundAmount <= 0) {
        return null;
      }

      const newRefund: WellnessRefund = {
        id: generateRefundId(),
        bookingId: target.id,
        serviceTitle: target.serviceTitle,
        counsellorName: target.counsellorName,
        refundAmount: breakdown.refundAmount,
        pointsRestored: 0,
        requestedDateLabel: 'Today',
        expectedTimeline: '5–7 working days to original payment method',
        status: 'In progress',
        reason: `Cancelled ${target.hoursUntilSession} hours before session`,
      };

      setRefunds(prev => [newRefund, ...prev]);
      return newRefund;
    },
    [bookings, isAuthenticated, loadSlotsForCounsellor],
  );

  const markCalendarAdded = useCallback(
    async (bookingId: string) => {
      setBookings(prev =>
        prev.map(item =>
          item.id === bookingId ? { ...item, calendarAdded: true } : item,
        ),
      );
      if (isAuthenticated) {
        try {
          await markWellnessCalendarAdded(bookingId);
        } catch {
          // Keep optimistic calendar flag
        }
      }
    },
    [isAuthenticated],
  );

  const submitComplaint = useCallback(
    async ({
      bookingId,
      category,
      details,
    }: {
      bookingId?: string;
      category: string;
      details: string;
    }): Promise<WellnessComplaint> => {
      if (isAuthenticated) {
        try {
          const saved = await submitWellnessComplaint({
            bookingCode: bookingId,
            category,
            details: details.trim(),
          });
          setComplaints(prev => [saved, ...prev]);
          return saved;
        } catch (error: any) {
          throw new Error(
            extractApiErrorMessage(error, 'Unable to submit complaint right now.'),
          );
        }
      }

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
    [isAuthenticated],
  );

  const submitEnquiry = useCallback(
    async ({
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
    }): Promise<WellnessEnquiry> => {
      try {
        const saved = await submitWellnessEnquiry({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          location: location?.trim() ? location.trim() : undefined,
          topic: topic.trim(),
        });
        const entry: WellnessEnquiry = {
          id: saved?.enquiry_code || generateEnquiryId(),
          fullName: saved?.full_name || fullName.trim(),
          phone: saved?.phone || phone.trim(),
          email: saved?.email || email.trim(),
          location: saved?.location || (location?.trim() || undefined),
          topic: saved?.topic || topic.trim(),
          createdAtLabel: 'Just now',
        };
        setEnquiries(prev => [entry, ...prev]);
        return entry;
      } catch (error: any) {
        if (error?.response) {
          throw new Error(
            extractApiErrorMessage(error, 'Please review your enquiry details.'),
          );
        }
        // Offline / local preview fallback when server is unreachable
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
      }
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
      isFirstTimeUser,
      upcomingDates,
      quotes,
      mindTopics,
      moodOptions,
      services,
      counsellors,
      helplines,
      slotsByCounsellor,
      bookings,
      upcomingBookings,
      pastBookings,
      nextUpcomingBooking,
      refunds,
      complaints,
      enquiries,
      isLoadingData,
      draft,
      refreshWellnessData,
      loadSlotsForCounsellor,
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
      isFirstTimeUser,
      upcomingDates,
      quotes,
      mindTopics,
      moodOptions,
      services,
      counsellors,
      helplines,
      slotsByCounsellor,
      bookings,
      upcomingBookings,
      pastBookings,
      nextUpcomingBooking,
      refunds,
      complaints,
      enquiries,
      isLoadingData,
      draft,
      refreshWellnessData,
      loadSlotsForCounsellor,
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
