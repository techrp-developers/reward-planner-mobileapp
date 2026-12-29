export type WellnessTabKey = 'Home' | 'Explore' | 'Sessions' | 'Help';

export type SessionMode = 'online' | 'in_person';

export type SessionsSubTab = 'Upcoming' | 'Past' | 'Refunds';

export type ExploreFilterKey = 'All' | 'Online' | 'In person' | 'Packages';

export type WellnessStackParamList = {
  WellnessHome: undefined;
  WellnessExplore:
    | {
        initialFilter?: ExploreFilterKey;
        initialConcern?: string;
        highlightServiceId?: string;
      }
    | undefined;
  BookSession:
    | {
        serviceId?: string;
        rescheduleBookingId?: string;
        concernTag?: string;
      }
    | undefined;
  ReviewAndPay: undefined;
  BookingConfirmed: {
    bookingId: string;
    rescheduled?: boolean;
  };
  MySessions:
    | {
        initialTab?: SessionsSubTab;
        highlightBookingId?: string;
      }
    | undefined;
  WellnessHelp: undefined;
};
