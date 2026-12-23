export type DoctorDetailsRouteItem = {
  name: string;
  specialty: string;
  timeSlot: string;
  rating: string;
  avatarType?: 'james' | 'aarav' | 'priya';
};

export type FullBodyPackageId = 'comprehensive' | 'basic';

export type FullBodyPackageRouteItem = {
  id: FullBodyPackageId;
  headerTitle: string;
  title: string;
  includedLabel: string;
  containsLabel: string;
  price: number;
  originalPrice: number;
  rpPrice: number;
  discountBadge: string;
  description: string;
  reasons: string[];
};

export type HealthStackParamList = {
  LabSectionScreen: undefined;
  Home: undefined;
  ProvidersScreen: undefined;
  EventsScreen: undefined;
  AppointmentsScreen: undefined;
  DoctorDetailsScreen?: {
    doctor?: DoctorDetailsRouteItem;
  };
  FullBodyScreen: undefined;
  MenCheckupScreen: undefined;
  WomenCheckupScreen: undefined;
  KidsCheckupScreen: undefined;
  SeniorsCheckupScreen: undefined;
  SexualCheckupScreen: undefined;
  DiabetesCheckupScreen: undefined;
  MostBookedTestsScreen: undefined;
  VitalBodyPartScreen: {
    partId: string;
    title?: string;
  };
  FullBodyDetailsScreen?: {
    pkg?: FullBodyPackageRouteItem;
  };
  LabTestsPackagesScreen?: {
    initialCategory?: string;
  };
  BookAppointment?: {
    cartItems?: string[];
    patientCounts?: Record<string, number>;
    customTestDefs?: Record<
      string,
      {
        id: string;
        title: string;
        reportTimeText: string;
        reportHrs: string;
        price: number;
        originalPrice: number;
      }
    >;
  };
  UploadPrescription: undefined;
  ComingSoonScreen: undefined;
};
