import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type TextStyle,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Circle } from 'react-native-svg';

import { fs, rs } from '../../../utils/responsive';
import { getAuthHeaders } from '../../common/auth/api/AuthAPI';
import { subscribeActiveAuthUserId } from '../../common/auth/utils/activeUserId';
import { getNotificationBadge } from '../../dashboard/notification/NotificationAPI';
import { fetchWalletBalance } from '../../ecommerce/api/WalleteAPI';
import {
  fetchDashboard,
  fetchFitnessStreak,
  fetchTodaySummary,
} from '../../step_counter/api/DashboardAPI';
import {
  fetchMyWellnessBookings,
  fetchWellnessHome,
  type WellnessBookingsListResponse,
  type WellnessHomeResponse,
} from '../../wellness/api/wellnessApi';
import type { Counsellor, WellnessService } from '../../wellness/constants/wellnessData';
import { getLabWidgetConfig, type LabWidgetConfig } from '../api/labApi';

/**
 * Health Home Screen inside `lab`.
 *
 * Uses the exact `Navbar` curved header design from Services & Products
 * (`Reward Planners`, utility icons, Search pill, and `Services` / `Products` /
 * `Bus Booking` tabs) recolored with Health's button teal (`#00838F`), followed
 * directly below the header by the Step Counter & Offer cards carousel, then
 * transparent-background 3D category options (`Labs`, `Wellness`, `Gym`,
 * `Consultancy`), and matching standard app typography across all sections
 * down to the Services/Products bottom tab bar.
 *
 * Fetches live step stats, fitness streak, wallet balance, notification badge,
 * wellness bookings/counsellors, and LabStack widget config while wiring
 * section, offer, expert, glance, gym, and dock navigations cleanly.
 */

const APP_TEXT_BASE: TextStyle = {
  ...Platform.select({
    android: { includeFontPadding: false },
  }),
};

const GYM_ICON_IMAGE_STYLE: ImageStyle = {
  transform: [{ rotate: '-24.97deg' }, { scale: 1.22 }],
};

const LABS_ICON_3D = require('../../dashboard/explore/assets/health_labs.png');
const WELLNESS_ICON_3D = require('../../dashboard/explore/assets/health_wellness.png');
const GYM_ICON_3D = require('../../dashboard/explore/assets/health_gym.png');
const CONSULTANCY_ICON_3D = require('../../dashboard/explore/assets/health_consultancy.png');

const HEALTH_COLORS = {
  headerDark: '#006064',
  primary: '#00838F',
  primaryLight: '#0097A7',
  canvas: '#FFFFFF',
  surface: '#FFFFFF',
  sectionGray: '#E5E7EB',
  sectionGrayMuted: '#4B5563',
  text: '#171923',
  muted: '#667085',
  iconNeutral: '#334155',
  border: '#ECECF2',
  borderSoft: '#E2E8F0',
  bellDot: '#EF4444',
  star: '#F59E0B',
  inactiveDot: '#CBD5E1',
  metricCalorie: '#EA580C',
  metricDistance: '#0F766E',
  metricTime: '#2563EB',
  navbarFg: '#FFFFFF',
  navbarTabMuted: 'rgba(255, 255, 255, 0.72)',
  searchIcon: '#111827',
  searchBorder: 'rgba(0, 0, 0, 0.08)',
  bottomStrong: '#000000',
  bottomInactive: '#5B5B60',
  bottomBorder: 'rgba(17, 24, 39, 0.08)',
  trackLight: 'rgba(0, 131, 143, 0.16)',
} as const;

const BOTTOM_BAR_HEIGHT = 56;

type HealthOptionKey = 'labs' | 'wellness' | 'gym' | 'consultancy';
type ExpertCategory = 'All' | 'Nutrition' | 'Mind' | 'Physio' | 'Fitness';
type BottomTabKey = 'Home' | 'Search' | 'Cart' | 'Profile';

type NavbarModuleTab = {
  key: 'service' | 'product' | 'dineout';
  label: string;
  icon: string;
  screenName: 'ServicesModule' | 'ProductModule' | 'DineOutModule';
  moduleName: 'Services' | 'Product' | 'DineOut';
};

type BottomTabConfig = {
  key: BottomTabKey;
  label: string;
  icon: string;
};

type HealthSubOption = {
  key: HealthOptionKey;
  label: string;
  iconImage: ImageSourcePropType;
  bannerIndex: number;
};

type ServiceTileItem = {
  id: string;
  title: string;
  tag: string;
  icon: string;
  subOption: HealthOptionKey;
};

type BannerSlide = {
  id: string;
  kind: 'steps' | 'offer';
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  badgeText?: string;
  icon?: string;
};

type ExpertItem = {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  category: Exclude<ExpertCategory, 'All'>;
  rating?: string;
  experience: string;
  fee: string;
  slot: string;
  serviceId?: string;
};

type GlanceCardItem = {
  id: 'appointments' | 'records' | 'streak' | 'credit';
  title: string;
  value: string;
  caption: string;
  status: string;
  icon: string;
};

type LiveStepStats = {
  steps: number;
  goalSteps: number;
  progressPercent?: number;
  distanceKm?: number;
  calories?: number;
  activeMinutes?: number;
};

type LiveStreakStats = {
  currentStreak: number;
  longestStreak: number;
};

type LiveWalletStats = {
  balance: number;
  expiringCoins: number;
};

const NAVBAR_MODULE_TABS: NavbarModuleTab[] = [
  {
    key: 'service',
    label: 'Services',
    icon: 'briefcase-outline',
    screenName: 'ServicesModule',
    moduleName: 'Services',
  },
  {
    key: 'product',
    label: 'Products',
    icon: 'shopping-outline',
    screenName: 'ProductModule',
    moduleName: 'Product',
  },
  {
    key: 'dineout',
    label: 'Bus Booking',
    icon: 'bus',
    screenName: 'DineOutModule',
    moduleName: 'DineOut',
  },
];

const BOTTOM_TABS: BottomTabConfig[] = [
  { key: 'Home', label: 'Home', icon: 'home-outline' },
  { key: 'Search', label: 'Search', icon: 'magnify' },
  { key: 'Cart', label: 'Cart', icon: 'shopping-outline' },
  { key: 'Profile', label: 'Profile', icon: 'account-outline' },
];

const HEALTH_SUB_OPTIONS: HealthSubOption[] = [
  { key: 'labs', label: 'Labs', iconImage: LABS_ICON_3D, bannerIndex: 1 },
  { key: 'wellness', label: 'Wellness', iconImage: WELLNESS_ICON_3D, bannerIndex: 2 },
  { key: 'gym', label: 'Gym', iconImage: GYM_ICON_3D, bannerIndex: 3 },
  { key: 'consultancy', label: 'Consultancy', iconImage: CONSULTANCY_ICON_3D, bannerIndex: 2 },
];

const POPULAR_HEALTH_SERVICES: ServiceTileItem[] = [
  {
    id: 'pathology',
    title: 'Pathology Checkups',
    tag: 'From ₹299',
    icon: 'microscope',
    subOption: 'labs',
  },
  {
    id: 'mental-care',
    title: 'Mental & Sleep Care',
    tag: 'Free 15m Demo',
    icon: 'meditation',
    subOption: 'wellness',
  },
  {
    id: 'fitness-studio',
    title: 'Fitness Studios',
    tag: 'Save 30%',
    icon: 'weight-lifter',
    subOption: 'gym',
  },
  {
    id: 'specialist-call',
    title: 'Doctor Consultation',
    tag: 'From ₹199',
    icon: 'doctor',
    subOption: 'consultancy',
  },
  {
    id: 'full-body',
    title: 'Full Body Package',
    tag: '70+ Tests',
    icon: 'clipboard-pulse-outline',
    subOption: 'labs',
  },
  {
    id: 'physio-rehab',
    title: 'Posture & Physio',
    tag: 'Video / Home',
    icon: 'arm-flex-outline',
    subOption: 'consultancy',
  },
];

const EXPERT_CATEGORIES: ExpertCategory[] = ['All', 'Nutrition', 'Mind', 'Physio', 'Fitness'];

const DEFAULT_EXPERTS: ExpertItem[] = [
  {
    id: 'priya',
    name: 'Dr. Priya Sharma',
    initials: 'PS',
    specialty: 'Clinical Nutritionist',
    category: 'Nutrition',
    rating: '4.9',
    experience: '8 yrs exp',
    fee: 'Free 15m / ₹499',
    slot: 'Today, 4:30 PM',
  },
  {
    id: 'arjun',
    name: 'Arjun Mehta',
    initials: 'AM',
    specialty: 'Mindfulness Coach',
    category: 'Mind',
    rating: '4.8',
    experience: '6 yrs exp',
    fee: 'Free 15m / ₹399',
    slot: 'Today, 6:00 PM',
  },
  {
    id: 'neha',
    name: 'Neha Menon',
    initials: 'NM',
    specialty: 'Sports Physiotherapist',
    category: 'Physio',
    rating: '4.9',
    experience: '10 yrs exp',
    fee: '₹599 session',
    slot: 'Tomorrow, 10:30 AM',
  },
  {
    id: 'vikram',
    name: 'Dr. Vikram Joshi',
    initials: 'VJ',
    specialty: 'Spine & Posture Specialist',
    category: 'Physio',
    rating: '4.8',
    experience: '9 yrs exp',
    fee: '₹649 session',
    slot: 'Tomorrow, 12:00 PM',
  },
  {
    id: 'sneha',
    name: 'Sneha Kapoor',
    initials: 'SK',
    specialty: 'Strength & Mobility Coach',
    category: 'Fitness',
    rating: '4.7',
    experience: '7 yrs exp',
    fee: '₹449 session',
    slot: 'Tomorrow, 7:00 AM',
  },
];

const STEP_RING_SIZE = 100;
const STEP_RING_STROKE = 10;
const STEP_RING_RADIUS = (STEP_RING_SIZE - STEP_RING_STROKE) / 2;
const STEP_RING_CIRCUMFERENCE = 2 * Math.PI * STEP_RING_RADIUS;
const DEFAULT_STEP_GOAL = 8000;

function inferExpertCategory(
  counsellor: Counsellor,
): Exclude<ExpertCategory, 'All'> {
  const combined = [
    ...(counsellor.specialties ?? []),
    counsellor.qualification ?? '',
    counsellor.partnerName ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (/nutri|diet|food|gut|weight/.test(combined)) {
    return 'Nutrition';
  }
  if (/physio|spine|posture|ortho|rehab|pain/.test(combined)) {
    return 'Physio';
  }
  if (/fit|strength|yoga|gym|mobility|cardio/.test(combined)) {
    return 'Fitness';
  }
  return 'Mind';
}

function mapCounsellorToExpert(
  counsellor: Counsellor,
  services: WellnessService[],
  freeIntroEligible: boolean,
): ExpertItem {
  const matchingServices = services.filter(service =>
    service.counsellorIds?.includes(counsellor.id),
  );
  const singlePaidServices = matchingServices
    .filter(service => service.kind === 'single' && service.price > 0)
    .sort((a, b) => a.price - b.price);
  const paidServices = matchingServices
    .filter(service => service.price > 0)
    .sort((a, b) => a.price - b.price);
  const primaryService =
    singlePaidServices[0] ?? paidServices[0] ?? matchingServices[0] ?? services[0];

  const basePrice = primaryService?.onlinePrice ?? primaryService?.price;
  let fee = 'Book session';
  if (typeof basePrice === 'number' && basePrice > 0) {
    fee = freeIntroEligible
      ? `Free 15m / ₹${basePrice.toLocaleString('en-IN')}`
      : `₹${basePrice.toLocaleString('en-IN')} session`;
  } else if (freeIntroEligible) {
    fee = 'Free 15m Demo';
  }

  return {
    id: counsellor.id,
    name: counsellor.name,
    initials: counsellor.initials || counsellor.name.slice(0, 2).toUpperCase(),
    specialty:
      counsellor.specialties?.[0] ||
      counsellor.qualification ||
      'Wellness Specialist',
    category: inferExpertCategory(counsellor),
    experience:
      typeof counsellor.experienceYears === 'number' &&
      counsellor.experienceYears > 0
        ? `${counsellor.experienceYears} yrs exp`
        : counsellor.qualification || counsellor.partnerName,
    fee,
    slot: counsellor.timeSlots?.[0] || 'Available today',
    serviceId: primaryService?.id,
  };
}

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  onGrayBand?: boolean;
};

function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  onGrayBand = false,
}: SectionHeaderProps) {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={
              onGrayBand ? styles.sectionSubtitleGrayBand : styles.sectionSubtitle
            }
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel ? (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onActionPress}
          disabled={!onActionPress}
          style={styles.sectionActionBtn}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text style={styles.sectionActionText}>{actionLabel}</Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={16}
            color={HEALTH_COLORS.text}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function HealthHomeScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const scrollRef = useRef<ScrollView>(null);
  const bannerScrollRef = useRef<ScrollView>(null);
  const searchInputRef = useRef<TextInput>(null);

  const [selectedSubOption, setSelectedSubOption] = useState<HealthOptionKey | null>(null);
  const [activeBottomTab, setActiveBottomTab] = useState<BottomTabKey>('Home');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<ExpertCategory>('All');

  const [stepStats, setStepStats] = useState<LiveStepStats | null>(null);
  const [streakStats, setStreakStats] = useState<LiveStreakStats | null>(null);
  const [walletStats, setWalletStats] = useState<LiveWalletStats | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [wellnessData, setWellnessData] = useState<WellnessHomeResponse | null>(null);
  const [bookingsData, setBookingsData] = useState<WellnessBookingsListResponse | null>(
    null,
  );
  const [labConfig, setLabConfig] = useState<LabWidgetConfig | null>(null);

  useEffect(() => {
    let active = true;

    const loadHealthData = async () => {
      try {
        const headers = await getAuthHeaders();
        const hasAuth = Boolean(
          (headers as { Authorization?: string } | undefined)?.Authorization,
        );
        if (!hasAuth) {
          if (!active) {
            return;
          }
          setStepStats(null);
          setStreakStats(null);
          setWalletStats(null);
          setUnreadNotifications(0);
          setWellnessData(null);
          setBookingsData(null);
          setLabConfig(null);
          return;
        }

        const [
          summaryRes,
          dashboardRes,
          streakRes,
          walletRes,
          badgeRes,
          wellnessRes,
          bookingsRes,
          labConfigRes,
        ] = await Promise.allSettled([
          fetchTodaySummary(),
          fetchDashboard(),
          fetchFitnessStreak(),
          fetchWalletBalance(),
          getNotificationBadge(),
          fetchWellnessHome(),
          fetchMyWellnessBookings(),
          getLabWidgetConfig(),
        ]);

        if (!active) {
          return;
        }

        if (
          summaryRes.status === 'fulfilled' &&
          summaryRes.value?.success &&
          summaryRes.value.data
        ) {
          const d = summaryRes.value.data;
          setStepStats({
            steps: Number(d.steps) || 0,
            goalSteps: Number(d.goal_steps) || DEFAULT_STEP_GOAL,
            progressPercent:
              typeof d.progress_percent === 'number'
                ? d.progress_percent
                : undefined,
            distanceKm:
              typeof d.distance_km === 'number' ? d.distance_km : undefined,
            calories: typeof d.calories === 'number' ? d.calories : undefined,
            activeMinutes:
              typeof d.active_minutes === 'number'
                ? d.active_minutes
                : undefined,
          });
        } else if (
          dashboardRes.status === 'fulfilled' &&
          dashboardRes.value?.success &&
          dashboardRes.value.data
        ) {
          const d = dashboardRes.value.data;
          setStepStats({
            steps: Number(d.today_steps) || 0,
            goalSteps: Number(d.goal_steps) || DEFAULT_STEP_GOAL,
          });
        }

        if (
          streakRes.status === 'fulfilled' &&
          streakRes.value?.success &&
          streakRes.value.data
        ) {
          setStreakStats({
            currentStreak: Number(streakRes.value.data.current_streak) || 0,
            longestStreak: Number(streakRes.value.data.longest_streak) || 0,
          });
        }

        if (
          walletRes.status === 'fulfilled' &&
          walletRes.value?.success &&
          walletRes.value.data
        ) {
          setWalletStats({
            balance: Number(walletRes.value.data.balance) || 0,
            expiringCoins: Number(walletRes.value.data.expiring_coins) || 0,
          });
        }

        if (badgeRes.status === 'fulfilled' && badgeRes.value?.success) {
          setUnreadNotifications(Math.max(0, Number(badgeRes.value.count) || 0));
        }

        if (wellnessRes.status === 'fulfilled' && wellnessRes.value) {
          setWellnessData(wellnessRes.value);
        }

        if (bookingsRes.status === 'fulfilled' && bookingsRes.value) {
          setBookingsData(bookingsRes.value);
        }

        if (labConfigRes.status === 'fulfilled' && labConfigRes.value) {
          setLabConfig(labConfigRes.value);
        }
      } catch {
        // Keep offline fallback values if network or auth hydration fails.
      }
    };

    loadHealthData().catch(() => undefined);
    const unsubscribeAuthUser = subscribeActiveAuthUserId(() => {
      loadHealthData().catch(() => undefined);
    });
    const unsubscribeFocus = navigation.addListener?.('focus', () => {
      loadHealthData().catch(() => undefined);
    });

    return () => {
      active = false;
      unsubscribeAuthUser();
      unsubscribeFocus?.();
    };
  }, [navigation]);

  const layoutStyles = useMemo(() => {
    const horizontalPadding = 16;
    const contentWidth = Math.max(280, width - horizontalPadding * 2);
    const serviceCellWidth = Math.floor((contentWidth - 20) / 3);
    const glanceCellWidth = Math.floor((contentWidth - 12) / 2);
    const expertCardWidth = Math.min(280, Math.round(contentWidth * 0.78));
    const navTabCount = NAVBAR_MODULE_TABS.length;
    const navTabWidth = Math.max(
      rs(64),
      Math.min(
        Math.floor((width - rs(16) * 2 - rs(10) * (navTabCount - 1)) / navTabCount),
        rs(110),
      ),
    );
    const bottomInset = Math.max(insets.bottom, 0);
    return StyleSheet.create({
      headerSafeTop: {
        paddingTop: insets.top,
      },
      navTabItem: {
        width: navTabWidth,
      },
      bannerCardWidth: {
        width: contentWidth,
      },
      serviceCell: {
        width: serviceCellWidth,
      },
      glanceCell: {
        width: glanceCellWidth,
      },
      expertCard: {
        width: expertCardWidth,
      },
      bottomBarSafe: {
        height: BOTTOM_BAR_HEIGHT + bottomInset,
        paddingBottom: bottomInset,
      },
    });
  }, [insets.bottom, insets.top, width]);

  const isFreeDemoEligible =
    wellnessData?.freeIntroEligible ?? bookingsData?.freeIntroEligible ?? true;

  const freeDemoService = useMemo(() => {
    const services = wellnessData?.services ?? [];
    return (
      services.find(s => s.price === 0 || s.durationMinutes === 15) ??
      services.find(s => s.kind === 'single') ??
      null
    );
  }, [wellnessData?.services]);

  const lowestPaidWellnessService = useMemo(() => {
    const paid = (wellnessData?.services ?? [])
      .filter(s => s.price > 0)
      .sort((a, b) => a.price - b.price);
    return paid[0] ?? null;
  }, [wellnessData?.services]);

  const bannerSlides = useMemo<BannerSlide[]>(() => {
    const paidLabel = lowestPaidWellnessService
      ? `From ₹${lowestPaidWellnessService.price.toLocaleString('en-IN')}`
      : 'Wellness Plans';
    const wellnessSlide: BannerSlide = isFreeDemoEligible
      ? {
          id: 'wellness-offer',
          kind: 'offer',
          eyebrow: 'WELLNESS DEMO',
          title: 'Free Demo for 15 Min',
          subtitle: 'Certified nutrition, mindfulness & sleep coaches',
          ctaLabel: 'Claim Free Demo',
          badgeText: 'FREE',
          icon: 'heart-circle-outline',
        }
      : {
          id: 'wellness-offer',
          kind: 'offer',
          eyebrow: '1-ON-1 WELLNESS CARE',
          title: lowestPaidWellnessService
            ? `Book 1-on-1 Coaching (${paidLabel})`
            : '1-on-1 Wellness Coaching',
          subtitle: 'Certified nutrition, mindfulness & sleep coaches',
          ctaLabel: 'Book Session',
          badgeText: lowestPaidWellnessService ? paidLabel.toUpperCase() : undefined,
          icon: 'heart-circle-outline',
        };

    return [
      {
        id: 'steps',
        kind: 'steps',
        eyebrow: 'Step counter · Today',
        title: '',
        subtitle: '',
        ctaLabel: 'Start walk',
      },
      {
        id: 'labs-offer',
        kind: 'offer',
        eyebrow: 'DIAGNOSTIC SPECIAL',
        title: 'Flat 50% OFF Full Body Checkup',
        subtitle: '72+ lab parameters · Free home sample pickup in 60 min',
        ctaLabel: 'Book Checkup',
        badgeText: '50% OFF',
        icon: 'flask-round-bottom',
      },
      wellnessSlide,
      {
        id: 'gym-offer',
        kind: 'offer',
        eyebrow: 'CORPORATE FITNESS PASS',
        title: '30% OFF Partner Gym & Yoga',
        subtitle: 'Walk in with QR check-in across 120+ studios',
        ctaLabel: 'Activate Pass',
        badgeText: '30% OFF',
        icon: 'dumbbell',
      },
    ];
  }, [isFreeDemoEligible, lowestPaidWellnessService]);

  const healthServiceTiles = useMemo<ServiceTileItem[]>(() => {
    const paidTag = lowestPaidWellnessService
      ? `From ₹${lowestPaidWellnessService.price.toLocaleString('en-IN')}`
      : 'From ₹199';
    return POPULAR_HEALTH_SERVICES.map(tile => {
      if (tile.id === 'mental-care' && !isFreeDemoEligible) {
        return { ...tile, tag: paidTag };
      }
      if (tile.id === 'specialist-call' && lowestPaidWellnessService) {
        return { ...tile, tag: paidTag };
      }
      return tile;
    });
  }, [isFreeDemoEligible, lowestPaidWellnessService]);

  const glanceCards = useMemo<GlanceCardItem[]>(() => {
    const upcomingList = bookingsData?.upcoming ?? [];
    const pastList = bookingsData?.past ?? [];
    const nextBooking = upcomingList[0];

    let appointmentsCard: GlanceCardItem;
    if (nextBooking) {
      appointmentsCard = {
        id: 'appointments',
        title: 'My Appointments',
        value: `${nextBooking.dateLabel}, ${nextBooking.timeSlot}`,
        caption: `${nextBooking.shortTitle || nextBooking.serviceTitle} · ${nextBooking.counsellorName}`,
        status: `${upcomingList.length} Upcoming`,
        icon: 'calendar-check-outline',
      };
    } else if (bookingsData) {
      appointmentsCard = {
        id: 'appointments',
        title: 'My Appointments',
        value: 'No upcoming',
        caption: 'Tap to book a session',
        status: 'Available',
        icon: 'calendar-check-outline',
      };
    } else {
      appointmentsCard = {
        id: 'appointments',
        title: 'My Appointments',
        value: 'View schedule',
        caption: 'Upcoming & past sessions',
        status: 'Schedule',
        icon: 'calendar-check-outline',
      };
    }

    const recordsCard: GlanceCardItem = bookingsData
      ? {
          id: 'records',
          title: 'Health Records',
          value:
            pastList.length > 0
              ? `${pastList.length} Past ${pastList.length === 1 ? 'Session' : 'Sessions'}`
              : 'Lab Reports',
          caption: pastList[0]?.serviceTitle
            ? `Latest: ${pastList[0].serviceTitle}`
            : 'Diagnostics & test logs',
          status: labConfig?.isConfigured ? 'Synced' : 'Labs',
          icon: 'file-document-outline',
        }
      : {
          id: 'records',
          title: 'Health Records',
          value: 'Lab Reports',
          caption: 'Diagnostic & test records',
          status: labConfig?.isConfigured ? 'Synced' : 'Labs',
          icon: 'file-document-outline',
        };

    const currentSteps = stepStats?.steps ?? 0;
    const streakCard: GlanceCardItem = streakStats
      ? {
          id: 'streak',
          title: 'Active Streak',
          value: `${streakStats.currentStreak} ${
            streakStats.currentStreak === 1 ? 'Day' : 'Days'
          }`,
          caption:
            streakStats.longestStreak > 0
              ? `Best streak: ${streakStats.longestStreak} days`
              : `${currentSteps.toLocaleString('en-IN')} steps today`,
          status: streakStats.currentStreak > 0 ? 'On Track' : 'Start',
          icon: 'fire',
        }
      : {
          id: 'streak',
          title: 'Active Streak',
          value: '0 Days',
          caption: `${currentSteps.toLocaleString('en-IN')} steps today`,
          status: 'Track',
          icon: 'fire',
        };

    const walletCard: GlanceCardItem = walletStats
      ? {
          id: 'credit',
          title: 'Wellness Wallet',
          value: `${walletStats.balance.toLocaleString('en-IN')} Pts`,
          caption:
            walletStats.expiringCoins > 0
              ? `${walletStats.expiringCoins} pts expiring soon`
              : 'Available reward balance',
          status: walletStats.balance > 0 ? 'Active' : 'Empty',
          icon: 'wallet-outline',
        }
      : {
          id: 'credit',
          title: 'Wellness Wallet',
          value: '0 Pts',
          caption: 'Available reward balance',
          status: 'Wallet',
          icon: 'wallet-outline',
        };

    return [appointmentsCard, recordsCard, streakCard, walletCard];
  }, [bookingsData, labConfig?.isConfigured, stepStats?.steps, streakStats, walletStats]);

  const scrollToBanner = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, bannerSlides.length - 1));
      setActiveBannerIndex(clamped);
      const slideWidth = Math.max(280, width - 32);
      bannerScrollRef.current?.scrollTo({
        x: clamped * (slideWidth + 12),
        animated: true,
      });
    },
    [bannerSlides.length, width],
  );

  const navigateToAppRoute = useCallback(
    (screen: string, params?: Record<string, unknown>) => {
      const parentNav = navigation.getParent?.() ?? navigation;
      if (params) {
        parentNav.navigate(screen, params);
      } else {
        parentNav.navigate(screen);
      }
    },
    [navigation],
  );

  const handleHeaderModulePress = useCallback(
    (tab: NavbarModuleTab) => {
      navigateToAppRoute('Home', {
        screen: tab.screenName,
        params: { moduleName: tab.moduleName },
        moduleName: tab.moduleName,
      });
    },
    [navigateToAppRoute],
  );

  const openHealthOption = useCallback(
    (key: HealthOptionKey) => {
      setSelectedSubOption(key);
      if (key === 'labs') {
        navigation.navigate('LabWidget', { title: 'Labs' });
        return;
      }
      if (key === 'wellness') {
        navigateToAppRoute('WellnessStack', { screen: 'WellnessHome' });
        return;
      }
      if (key === 'gym') {
        navigation.navigate('LabWidget', { title: 'Gym', widgetType: 'gym' });
        return;
      }
      navigateToAppRoute('WellnessStack', { screen: 'WellnessExplore' });
    },
    [navigateToAppRoute, navigation],
  );

  const handleSubOptionPress = useCallback(
    (option: HealthSubOption) => {
      openHealthOption(option.key);
    },
    [openHealthOption],
  );

  const handleServiceTilePress = useCallback(
    (tile: ServiceTileItem) => {
      openHealthOption(tile.subOption);
    },
    [openHealthOption],
  );

  const handleBannerMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const slideStep = Math.max(280, width - 32) + 12;
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / slideStep);
      const clamped = Math.max(0, Math.min(index, bannerSlides.length - 1));
      setActiveBannerIndex(clamped);
    },
    [bannerSlides.length, width],
  );

  const handleOfferCtaPress = useCallback(
    (slideId: string) => {
      if (slideId === 'labs-offer') {
        navigation.navigate('LabWidget', { title: 'Labs' });
        return;
      }
      if (slideId === 'gym-offer') {
        navigation.navigate('LabWidget', { title: 'Gym', widgetType: 'gym' });
        return;
      }
      const targetService = isFreeDemoEligible
        ? freeDemoService
        : lowestPaidWellnessService;
      if (targetService) {
        navigateToAppRoute('WellnessStack', {
          screen: 'BookSession',
          params: { serviceId: targetService.id },
        });
        return;
      }
      navigateToAppRoute('WellnessStack', { screen: 'WellnessHome' });
    },
    [
      freeDemoService,
      isFreeDemoEligible,
      lowestPaidWellnessService,
      navigateToAppRoute,
      navigation,
    ],
  );

  const handleExpertBookPress = useCallback(
    (expert: ExpertItem) => {
      navigateToAppRoute('WellnessStack', {
        screen: 'BookSession',
        params: expert.serviceId
          ? { serviceId: expert.serviceId }
          : { concernTag: expert.category },
      });
    },
    [navigateToAppRoute],
  );

  const handleGlanceCardPress = useCallback(
    (cardId: GlanceCardItem['id']) => {
      if (cardId === 'appointments') {
        navigateToAppRoute('WellnessStack', {
          screen: 'MySessions',
          params: { initialTab: 'Upcoming' },
        });
        return;
      }
      if (cardId === 'records') {
        navigation.navigate('LabWidget', { title: 'Labs' });
        return;
      }
      if (cardId === 'streak') {
        navigateToAppRoute('RewardStack', { screen: 'PlanProcess' });
        return;
      }
      navigateToAppRoute('WalletHistory');
    },
    [navigateToAppRoute, navigation],
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setActiveCategory('All');
  }, []);

  const handleBottomTabPress = useCallback(
    (tab: BottomTabKey) => {
      setActiveBottomTab(tab);
      if (tab === 'Home') {
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      } else if (tab === 'Search') {
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        searchInputRef.current?.focus?.();
      } else if (tab === 'Cart') {
        navigateToAppRoute('Cart');
      } else if (tab === 'Profile') {
        navigateToAppRoute('Profile', { context: 'dashboard' });
      }
    },
    [navigateToAppRoute],
  );

  const experts = useMemo<ExpertItem[]>(() => {
    if (wellnessData?.counsellors && wellnessData.counsellors.length > 0) {
      const services = wellnessData.services ?? [];
      return wellnessData.counsellors.map(counsellor =>
        mapCounsellorToExpert(counsellor, services, isFreeDemoEligible),
      );
    }
    return DEFAULT_EXPERTS;
  }, [isFreeDemoEligible, wellnessData?.counsellors, wellnessData?.services]);

  const expertCategories = useMemo<ExpertCategory[]>(() => {
    if (wellnessData?.counsellors && wellnessData.counsellors.length > 0) {
      const present = new Set(experts.map(e => e.category));
      return [
        'All',
        ...EXPERT_CATEGORIES.filter(
          (cat): cat is Exclude<ExpertCategory, 'All'> =>
            cat !== 'All' && present.has(cat),
        ),
      ];
    }
    return EXPERT_CATEGORIES;
  }, [experts, wellnessData?.counsellors]);

  const filteredExperts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return experts.filter(expert => {
      const matchesCategory =
        activeCategory === 'All' || expert.category === activeCategory;
      const matchesSearch =
        !q ||
        expert.name.toLowerCase().includes(q) ||
        expert.specialty.toLowerCase().includes(q) ||
        expert.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, experts, searchQuery]);

  const displayGoal =
    stepStats && stepStats.goalSteps > 0
      ? stepStats.goalSteps
      : DEFAULT_STEP_GOAL;
  const displaySteps = Math.max(0, Math.round(stepStats?.steps ?? 0));
  const stepProgressRatio = Math.min(
    1,
    Math.max(0, displayGoal > 0 ? displaySteps / displayGoal : 0),
  );
  const stepGoalPercent =
    typeof stepStats?.progressPercent === 'number'
      ? Math.max(0, Math.min(100, Math.round(stepStats.progressPercent)))
      : Math.min(100, Math.round(stepProgressRatio * 100));
  const displayCalories =
    typeof stepStats?.calories === 'number'
      ? Math.max(0, Math.round(stepStats.calories))
      : Math.round(displaySteps * 0.04);
  const displayDistanceKm = (
    typeof stepStats?.distanceKm === 'number'
      ? Math.max(0, stepStats.distanceKm)
      : displaySteps * 0.00074
  ).toFixed(1);
  const displayActiveMin =
    typeof stepStats?.activeMinutes === 'number'
      ? Math.max(0, Math.round(stepStats.activeMinutes))
      : Math.round(displaySteps / 115);

  const strokeDashoffset = STEP_RING_CIRCUMFERENCE * (1 - stepProgressRatio);

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={HEALTH_COLORS.primary}
      />

      {/* Exact Navbar.tsx Header Design (Services & Products), recolored to Health button teal */}
      <View style={[styles.navbarHeader, layoutStyles.headerSafeTop]}>
        <View style={styles.searchActionsBlock}>
          <View style={styles.topRow}>
            <View style={styles.logoSlot}>
              <Text
                style={styles.logoText}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Reward Planners
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigateToAppRoute('HelpForm', { context: 'dashboard' })}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Help"
            >
              <MaterialCommunityIcons
                name="face-agent"
                size={26}
                color={HEALTH_COLORS.navbarFg}
              />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigateToAppRoute('WalletHistory')}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Wallet"
            >
              <MaterialCommunityIcons
                name="wallet-outline"
                size={26}
                color={HEALTH_COLORS.navbarFg}
              />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigateToAppRoute('Notification')}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Notification"
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={25}
                color={HEALTH_COLORS.navbarFg}
              />
              {unreadNotifications > 0 ? (
                <View testID="health-bell-dot" style={styles.bellDot} />
              ) : null}
            </TouchableOpacity>
          </View>

          <View style={styles.searchRow}>
            <View style={styles.searchBar}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={HEALTH_COLORS.searchIcon}
              />
              <TextInput
                ref={searchInputRef}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search doctors, lab tests, gyms..."
                placeholderTextColor={HEALTH_COLORS.muted}
                style={styles.searchInput}
                returnKeyType="search"
                accessibilityLabel="Search doctors, lab tests, gyms"
              />
              {searchQuery.trim().length > 0 ? (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  hitSlop={8}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={18}
                    color={HEALTH_COLORS.muted}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>

        {/* Same Module Tabs row inside Navbar (Services | Products | Bus Booking) */}
        <View style={styles.topIconsRow}>
          {NAVBAR_MODULE_TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.75}
              onPress={() => handleHeaderModulePress(tab)}
              style={[styles.tabItem, layoutStyles.navTabItem]}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
            >
              <View style={styles.navTabIconWrap}>
                <MaterialCommunityIcons
                  name={tab.icon}
                  size={rs(30)}
                  color={HEALTH_COLORS.navbarTabMuted}
                />
              </View>
              <Text style={styles.topTabLabel} numberOfLines={1}>
                {tab.label}
              </Text>
              <View style={styles.activeIndicatorSpacer} />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Scrollable Services & Products-Style White Body */}
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Hero Step Counter & Offers Carousel Directly Below Header */}
        <View testID="health-banner-section" style={styles.bannerSection}>
          <ScrollView
            ref={bannerScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            onMomentumScrollEnd={handleBannerMomentumEnd}
            contentContainerStyle={styles.bannerTrackContent}
          >
            {bannerSlides.map(slide => {
              if (slide.kind === 'steps') {
                return (
                  <View
                    key={slide.id}
                    testID="step-hero-card"
                    style={[styles.stepHeroCard, layoutStyles.bannerCardWidth]}
                  >
                    <View style={styles.stepTopRow}>
                      <View style={styles.stepLeftHalf}>
                        <View style={styles.stepRingWrap}>
                          <Svg width={STEP_RING_SIZE} height={STEP_RING_SIZE}>
                            <Circle
                              cx={STEP_RING_SIZE / 2}
                              cy={STEP_RING_SIZE / 2}
                              r={STEP_RING_RADIUS}
                              fill="none"
                              stroke={HEALTH_COLORS.trackLight}
                              strokeWidth={STEP_RING_STROKE}
                            />
                            <Circle
                              cx={STEP_RING_SIZE / 2}
                              cy={STEP_RING_SIZE / 2}
                              r={STEP_RING_RADIUS}
                              fill="none"
                              stroke={HEALTH_COLORS.primary}
                              strokeWidth={STEP_RING_STROKE}
                              strokeDasharray={`${STEP_RING_CIRCUMFERENCE}`}
                              strokeDashoffset={strokeDashoffset}
                              strokeLinecap="round"
                              rotation="-90"
                              origin={`${STEP_RING_SIZE / 2}, ${STEP_RING_SIZE / 2}`}
                            />
                          </Svg>
                          <View style={styles.stepRingCenter}>
                            <Text style={styles.stepRingPercentText}>
                              {`${stepGoalPercent}%`}
                            </Text>
                            <Text style={styles.stepRingSubText}>of goal</Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.stepRightHalf}>
                        <Text style={styles.stepHeaderLabel} numberOfLines={1}>
                          Step counter · Today
                        </Text>
                        <View style={styles.stepCountLine}>
                          <Text
                            testID="step-count-value"
                            style={styles.stepBigValue}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                          >
                            {displaySteps.toLocaleString('en-IN')}
                          </Text>
                          <Text style={styles.stepUnitLabel}> steps</Text>
                        </View>
                        <Text style={styles.stepMetaLine} numberOfLines={1}>
                          Goal {displayGoal.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.stepMetricsRow}>
                      <View style={styles.stepMetricItem}>
                        <MaterialCommunityIcons
                          name="fire"
                          size={18}
                          color={HEALTH_COLORS.metricCalorie}
                        />
                        <Text style={styles.stepMetricText} numberOfLines={1}>
                          {displayCalories} kcal
                        </Text>
                      </View>

                      <View style={styles.stepMetricItem}>
                        <MaterialCommunityIcons
                          name="map-marker-distance"
                          size={18}
                          color={HEALTH_COLORS.metricDistance}
                        />
                        <Text style={styles.stepMetricText} numberOfLines={1}>
                          {displayDistanceKm} km
                        </Text>
                      </View>

                      <View style={styles.stepMetricItem}>
                        <MaterialCommunityIcons
                          name="timer-outline"
                          size={18}
                          color={HEALTH_COLORS.metricTime}
                        />
                        <Text style={styles.stepMetricText} numberOfLines={1}>
                          {displayActiveMin} active min
                        </Text>
                      </View>
                    </View>

                    <View style={styles.stepButtonsRow}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        style={styles.stepActionBtn}
                        onPress={() =>
                          navigateToAppRoute('RewardStack', {
                            screen: 'StepsTrackerScreen',
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Start walk"
                      >
                        <Text style={styles.stepActionBtnText}>Start walk</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        style={styles.stepActionBtn}
                        onPress={() =>
                          navigateToAppRoute('RewardStack', {
                            screen: 'PlanProcess',
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Weekly report"
                      >
                        <Text style={styles.stepActionBtnText}>Weekly report</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }

              return (
                <View
                  key={slide.id}
                  style={[styles.heroOfferCard, layoutStyles.bannerCardWidth]}
                >
                  <View style={styles.heroOfferBody}>
                    <View style={styles.heroOfferTop}>
                      <Text style={styles.heroOfferEyebrow}>{slide.eyebrow}</Text>
                      {slide.badgeText ? (
                        <View style={styles.heroDiscountBadge}>
                          <Text style={styles.heroDiscountText}>{slide.badgeText}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.heroOfferTitle} numberOfLines={2}>
                      {slide.title}
                    </Text>
                    <Text style={styles.heroOfferSubtitle} numberOfLines={2}>
                      {slide.subtitle}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.82}
                      onPress={() => handleOfferCtaPress(slide.id)}
                      style={styles.tealBtnPrimary}
                      accessibilityRole="button"
                      accessibilityLabel={slide.ctaLabel}
                    >
                      <Text style={styles.tealBtnText}>{slide.ctaLabel}</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.heroOfferIconBox}>
                    <MaterialCommunityIcons
                      name={slide.icon ?? 'heart-pulse'}
                      size={38}
                      color={HEALTH_COLORS.iconNeutral}
                    />
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Slider Pagination Dots */}
          <View style={styles.paginationDots}>
            {bannerSlides.map((slide, idx) => {
              const active = idx === activeBannerIndex;
              return (
                <TouchableOpacity
                  key={slide.id}
                  onPress={() => scrollToBanner(idx)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Show slide ${idx + 1}`}
                >
                  <View style={active ? styles.dotActive : styles.dotInactive} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 2. Health Categories Row Below Cards (Labs, Wellness, Gym, Consultancy — no background color) */}
        <View
          testID="health-categories-strip"
          style={styles.subOptionsStrip}
          accessibilityRole="tablist"
        >
          {HEALTH_SUB_OPTIONS.map(option => {
            const isSelected = selectedSubOption === option.key;
            return (
              <TouchableOpacity
                key={option.key}
                testID={`health-option-${option.key}`}
                activeOpacity={0.72}
                onPress={() => handleSubOptionPress(option)}
                style={styles.subOptionButton}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={option.label}
              >
                <Image
                  source={option.iconImage}
                  style={
                    option.key === 'gym'
                      ? [styles.subOptionIconImg, GYM_ICON_IMAGE_STYLE]
                      : styles.subOptionIconImg
                  }
                  resizeMode="contain"
                />
                <Text
                  style={
                    isSelected
                      ? styles.subOptionLabelActive
                      : styles.subOptionLabel
                  }
                  numberOfLines={1}
                >
                  {option.label}
                </Text>
                <View
                  style={
                    isSelected
                      ? styles.subOptionBarActive
                      : styles.subOptionBarSpacer
                  }
                />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 3. Quick Services 3-Col Bordered Grid (QuickServices.tsx style) */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Health Services"
            subtitle="Preventive labs, fitness & specialist care"
            actionLabel="See All"
            onActionPress={() => navigation.navigate('LabWidget', { title: 'Labs' })}
          />
          <View style={styles.quickGrid}>
            {healthServiceTiles.map(tile => {
              const isTabFocused = selectedSubOption === tile.subOption;
              return (
                <TouchableOpacity
                  key={tile.id}
                  activeOpacity={0.78}
                  onPress={() => handleServiceTilePress(tile)}
                  style={[
                    styles.quickGridCell,
                    layoutStyles.serviceCell,
                    isTabFocused ? styles.quickGridCellFocused : null,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${tile.title}, ${tile.tag}`}
                >
                  <View style={styles.quickGridCircle}>
                    <MaterialCommunityIcons
                      name={tile.icon}
                      size={24}
                      color={HEALTH_COLORS.iconNeutral}
                    />
                  </View>
                  <Text style={styles.quickGridTitle} numberOfLines={2}>
                    {tile.title}
                  </Text>
                  <Text style={styles.quickGridTag} numberOfLines={1}>
                    {tile.tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 4. Talk to an Expert (Full-bleed gray band + white bordered cards & Book CTA) */}
        <View
          testID="talk-to-expert-section"
          style={styles.expertSectionBand}
        >
          <View style={styles.expertBandHeaderPad}>
            <SectionHeader
              title="Talk to an expert"
              subtitle="Consult nutrition, mind, physio & fitness pros"
              actionLabel="View All"
              onActionPress={() =>
                navigateToAppRoute('WellnessStack', { screen: 'WellnessExplore' })
              }
              onGrayBand
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsContent}
            style={styles.filterChipsScroll}
          >
            {expertCategories.map(category => {
              const selected = activeCategory === category;
              return (
                <TouchableOpacity
                  key={category}
                  activeOpacity={0.78}
                  onPress={() => setActiveCategory(category)}
                  style={selected ? styles.chipActive : styles.chipInactive}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={category}
                >
                  <Text
                    style={
                      selected ? styles.chipTextActive : styles.chipTextInactive
                    }
                  >
                    {category}
                  </Text>
                  <View
                    style={
                      selected ? styles.chipUnderlineActive : styles.chipUnderlineSpacer
                    }
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {filteredExperts.length === 0 ? (
            <View style={styles.expertBandHeaderPad}>
              <View style={styles.emptyCard}>
                <MaterialCommunityIcons
                  name="account-search-outline"
                  size={28}
                  color={HEALTH_COLORS.iconNeutral}
                />
                <Text style={styles.emptyTitle}>No matching experts found</Text>
                <Text style={styles.emptySubtitle}>
                  Try another search term or switch the category filter.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleResetFilters}
                  style={styles.tealBtnPrimary}
                  accessibilityRole="button"
                  accessibilityLabel="Reset filters"
                >
                  <Text style={styles.tealBtnText}>Reset filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.expertRowContent}
            >
              {filteredExperts.map(expert => (
                <View
                  key={expert.id}
                  style={[styles.expertCard, layoutStyles.expertCard]}
                >
                  <View style={styles.expertTopRow}>
                    <View style={styles.expertAvatar}>
                      <Text style={styles.expertInitials}>
                        {expert.initials}
                      </Text>
                    </View>
                    <View style={styles.expertMeta}>
                      <View style={styles.expertNameRow}>
                        <Text style={styles.expertName} numberOfLines={1}>
                          {expert.name}
                        </Text>
                        {expert.rating ? (
                          <View style={styles.ratingBadge}>
                            <MaterialCommunityIcons
                              name="star"
                              size={12}
                              color={HEALTH_COLORS.star}
                            />
                            <Text style={styles.ratingText}>
                              {expert.rating}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.expertSpecialty} numberOfLines={1}>
                        {expert.specialty}
                      </Text>
                      <Text style={styles.expertExperience} numberOfLines={1}>
                        {expert.experience} · Next: {expert.slot}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.expertDivider} />

                  <View style={styles.expertFooterRow}>
                    <View>
                      <Text style={styles.expertFeeLabel}>Session Fee</Text>
                      <Text style={styles.expertFeeValue}>{expert.fee}</Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.82}
                      onPress={() => handleExpertBookPress(expert)}
                      style={styles.bookBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Book ${expert.name}`}
                    >
                      <Text style={styles.bookBtnText}>Book</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* 5. Your Health at a Glance (2-Column White Bordered Grid) */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Your Health at a Glance"
            subtitle="Appointments, lab reports & wellness credit"
          />
          <View style={styles.glanceGrid}>
            {glanceCards.map(card => (
              <TouchableOpacity
                key={card.id}
                testID={`glance-card-${card.id}`}
                activeOpacity={0.8}
                onPress={() => handleGlanceCardPress(card.id)}
                style={[styles.glanceCard, layoutStyles.glanceCell]}
                accessibilityRole="button"
                accessibilityLabel={card.title}
              >
                <View style={styles.glanceTop}>
                  <View style={styles.glanceIconBox}>
                    <MaterialCommunityIcons
                      name={card.icon}
                      size={20}
                      color={HEALTH_COLORS.iconNeutral}
                    />
                  </View>
                  <View style={styles.glanceStatusPill}>
                    <Text style={styles.glanceStatusText}>{card.status}</Text>
                  </View>
                </View>
                <Text style={styles.glanceTitle} numberOfLines={1}>
                  {card.title}
                </Text>
                <Text style={styles.glanceValue} numberOfLines={1}>
                  {card.value}
                </Text>
                <Text style={styles.glanceCaption} numberOfLines={1}>
                  {card.caption}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 6. Gym Near You (Featured Bordered Partner Card with #00838F Check-in Button) */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Gym near you"
            subtitle="Partner fitness & workout studios nearby"
          />
          <View style={styles.gymCard}>
            <View style={styles.gymIconBox}>
              <MaterialCommunityIcons
                name="dumbbell"
                size={26}
                color={HEALTH_COLORS.iconNeutral}
              />
            </View>
            <View style={styles.gymDetails}>
              <Text style={styles.gymName} numberOfLines={1}>
                PulseFit Gym & Studio
              </Text>
              <Text style={styles.gymMeta} numberOfLines={1}>
                {labConfig?.isGymConfigured
                  ? 'Corporate pass active · 120+ partner studios'
                  : 'Partner studios nearby · Corporate QR access'}
              </Text>
              <Text style={styles.gymBenefit} numberOfLines={1}>
                30% OFF corporate membership + free trial
              </Text>
            </View>
            <TouchableOpacity
              testID="gym-checkin-btn"
              activeOpacity={0.82}
              onPress={() =>
                navigation.navigate('LabWidget', {
                  title: 'Gym',
                  widgetType: 'gym',
                })
              }
              style={styles.bookBtn}
              accessibilityRole="button"
              accessibilityLabel="Check in at PulseFit Gym & Studio"
            >
              <Text style={styles.bookBtnText}>Check in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Services & Products-Style Bottom Tab Bar (Dashboard | Home | Search | Cart | Profile) */}
      <View style={[styles.bottomBar, layoutStyles.bottomBarSafe]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Dashboard"
          onPress={() => navigateToAppRoute('Dashboard')}
          style={styles.dashboardShortcut}
          activeOpacity={0.8}
        >
          <View style={styles.dashboardShortcutIcon}>
            <MaterialCommunityIcons
              name="view-dashboard-outline"
              size={23}
              color={HEALTH_COLORS.canvas}
            />
          </View>
          <Text numberOfLines={1} style={styles.dashboardShortcutLabel}>
            Dashboard
          </Text>
        </TouchableOpacity>

        <View style={styles.shortcutDivider} />

        {BOTTOM_TABS.map(tab => {
          const isActive = activeBottomTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              testID={`health-bottom-tab-${tab.key.toLowerCase()}`}
              activeOpacity={0.8}
              onPress={() => handleBottomTabPress(tab.key)}
              style={styles.bottomTabItem}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
            >
              <MaterialCommunityIcons
                name={tab.icon}
                size={23}
                color={
                  isActive
                    ? HEALTH_COLORS.bottomStrong
                    : HEALTH_COLORS.bottomInactive
                }
              />
              <Text
                numberOfLines={1}
                style={
                  isActive
                    ? styles.bottomTabLabelActive
                    : styles.bottomTabLabel
                }
              >
                {tab.label}
              </Text>
              <View
                style={
                  isActive
                    ? styles.bottomTabActiveDot
                    : styles.bottomTabInactiveDot
                }
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HEALTH_COLORS.canvas,
  },
  navbarHeader: {
    backgroundColor: HEALTH_COLORS.primary,
    borderBottomLeftRadius: rs(28),
    borderBottomRightRadius: rs(28),
    paddingBottom: rs(8),
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: rs(10),
    shadowOffset: { width: 0, height: rs(6) },
    elevation: 6,
  },
  searchActionsBlock: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingHorizontal: rs(14),
    paddingTop: rs(6),
    paddingBottom: rs(10),
    gap: rs(6),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
    minHeight: rs(44),
    minWidth: 0,
  },
  logoSlot: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: HEALTH_COLORS.navbarFg,
  },
  iconBtn: {
    position: 'relative',
    width: rs(38),
    height: rs(38),
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: rs(8),
    right: rs(9),
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: HEALTH_COLORS.bellDot,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
    minWidth: 0,
  },
  searchBar: {
    flex: 1,
    minWidth: 0,
    height: rs(44),
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: HEALTH_COLORS.searchBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: rs(14),
    gap: rs(8),
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: fs(12.5),
    fontWeight: '600',
    color: HEALTH_COLORS.searchIcon,
    paddingVertical: 0,
  },
  topIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: rs(16),
    gap: rs(10),
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTabIconWrap: {
    width: rs(36),
    height: rs(34),
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0,
    marginTop: rs(2),
    color: HEALTH_COLORS.navbarTabMuted,
  },
  activeIndicatorSpacer: {
    height: rs(3),
    marginTop: rs(4),
  },
  scrollView: {
    flex: 1,
    backgroundColor: HEALTH_COLORS.canvas,
  },
  scrollContent: {
    paddingBottom: rs(24),
  },
  subOptionsStrip: {
    marginTop: rs(18),
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: rs(4),
    paddingBottom: rs(4),
    backgroundColor: 'transparent',
  },
  subOptionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingVertical: rs(4),
  },
  subOptionIconImg: {
    width: rs(48),
    height: rs(48),
    backgroundColor: 'transparent',
  },
  subOptionLabel: {
    ...APP_TEXT_BASE,
    marginTop: rs(7),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    fontWeight: '600',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
    textAlign: 'center',
  },
  subOptionLabelActive: {
    ...APP_TEXT_BASE,
    marginTop: rs(7),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    fontWeight: '700',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
    textAlign: 'center',
  },
  subOptionBarActive: {
    marginTop: rs(4),
    width: rs(20),
    height: 2.5,
    borderRadius: 999,
    backgroundColor: HEALTH_COLORS.text,
  },
  subOptionBarSpacer: {
    marginTop: rs(4),
    width: rs(20),
    height: 2.5,
  },
  bannerSection: {
    marginTop: rs(16),
  },
  bannerTrackContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  stepHeroCard: {
    backgroundColor: HEALTH_COLORS.canvas,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    paddingHorizontal: 18,
    paddingVertical: 18,
    minHeight: 214,
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepLeftHalf: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRingWrap: {
    width: STEP_RING_SIZE,
    height: STEP_RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  stepRingCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRingPercentText: {
    fontSize: 25,
    fontWeight: '800',
    color: HEALTH_COLORS.text,
    lineHeight: 28,
  },
  stepRingSubText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: HEALTH_COLORS.muted,
    marginTop: 1,
  },
  stepRightHalf: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: 8,
  },
  stepHeaderLabel: {
    fontSize: 15.5,
    fontWeight: '500',
    color: HEALTH_COLORS.muted,
  },
  stepCountLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 3,
  },
  stepBigValue: {
    fontSize: 34,
    fontWeight: '800',
    color: HEALTH_COLORS.text,
    letterSpacing: -0.6,
    lineHeight: 38,
    flexShrink: 1,
  },
  stepUnitLabel: {
    fontSize: 17,
    fontWeight: '500',
    color: HEALTH_COLORS.muted,
  },
  stepMetaLine: {
    fontSize: 14.5,
    fontWeight: '500',
    color: HEALTH_COLORS.muted,
    marginTop: 4,
  },
  stepMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: 14,
  },
  stepMetricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepMetricText: {
    fontSize: 14,
    fontWeight: '600',
    color: HEALTH_COLORS.text,
  },
  stepButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  stepActionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: HEALTH_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: HEALTH_COLORS.headerDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  stepActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: HEALTH_COLORS.canvas,
  },
  heroOfferCard: {
    borderRadius: rs(18),
    backgroundColor: HEALTH_COLORS.surface,
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    padding: rs(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  heroOfferBody: {
    flex: 1,
    paddingRight: rs(12),
    alignItems: 'flex-start',
  },
  heroOfferTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: rs(6),
  },
  heroOfferEyebrow: {
    ...APP_TEXT_BASE,
    fontSize: fs(10.5),
    fontWeight: '700',
    letterSpacing: 0.6,
    color: HEALTH_COLORS.muted,
  },
  heroDiscountBadge: {
    paddingVertical: rs(2),
    backgroundColor: 'transparent',
  },
  heroDiscountText: {
    ...APP_TEXT_BASE,
    fontSize: fs(11),
    fontWeight: '700',
    color: HEALTH_COLORS.text,
  },
  heroOfferTitle: {
    ...APP_TEXT_BASE,
    fontSize: fs(16.5),
    lineHeight: fs(22),
    fontWeight: '700',
    letterSpacing: -0.2,
    color: HEALTH_COLORS.text,
  },
  heroOfferSubtitle: {
    ...APP_TEXT_BASE,
    marginTop: rs(3),
    marginBottom: rs(12),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    color: HEALTH_COLORS.muted,
  },
  heroOfferIconBox: {
    width: rs(56),
    height: rs(56),
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tealBtnPrimary: {
    paddingHorizontal: rs(16),
    paddingVertical: rs(8),
    borderRadius: 999,
    backgroundColor: HEALTH_COLORS.primary,
  },
  tealBtnText: {
    ...APP_TEXT_BASE,
    fontSize: fs(12.5),
    fontWeight: '700',
    color: HEALTH_COLORS.canvas,
  },
  paginationDots: {
    marginTop: rs(10),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
  },
  dotActive: {
    width: rs(18),
    height: rs(6),
    borderRadius: 999,
    backgroundColor: HEALTH_COLORS.primary,
  },
  dotInactive: {
    width: rs(6),
    height: rs(6),
    borderRadius: 999,
    backgroundColor: HEALTH_COLORS.inactiveDot,
  },
  sectionBlock: {
    marginTop: rs(22),
    paddingHorizontal: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(12),
  },
  sectionHeaderText: {
    flex: 1,
    paddingRight: rs(8),
  },
  sectionTitle: {
    ...APP_TEXT_BASE,
    fontSize: fs(17),
    lineHeight: fs(23),
    fontWeight: '700',
    color: HEALTH_COLORS.text,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    ...APP_TEXT_BASE,
    marginTop: rs(2),
    fontSize: fs(13),
    lineHeight: fs(17),
    color: HEALTH_COLORS.muted,
  },
  sectionSubtitleGrayBand: {
    ...APP_TEXT_BASE,
    marginTop: rs(2),
    fontSize: fs(13),
    lineHeight: fs(17),
    color: HEALTH_COLORS.sectionGrayMuted,
  },
  sectionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rs(4),
    paddingLeft: rs(8),
  },
  sectionActionText: {
    ...APP_TEXT_BASE,
    fontSize: fs(13),
    lineHeight: fs(18),
    fontWeight: '700',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickGridCell: {
    backgroundColor: HEALTH_COLORS.surface,
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    paddingVertical: rs(12),
    paddingHorizontal: rs(8),
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.03,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  quickGridCellFocused: {
    borderColor: HEALTH_COLORS.text,
  },
  quickGridCircle: {
    width: rs(44),
    height: rs(44),
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickGridTitle: {
    ...APP_TEXT_BASE,
    marginTop: rs(8),
    fontSize: fs(12.5),
    lineHeight: fs(16),
    fontWeight: '600',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
    textAlign: 'center',
  },
  quickGridTag: {
    ...APP_TEXT_BASE,
    marginTop: rs(3),
    fontSize: fs(12),
    lineHeight: fs(15),
    fontWeight: '600',
    color: HEALTH_COLORS.muted,
  },
  filterChipsScroll: {
    marginBottom: rs(10),
  },
  filterChipsContent: {
    gap: rs(14),
    paddingVertical: rs(2),
    paddingHorizontal: 16,
  },
  chipActive: {
    paddingHorizontal: rs(4),
    paddingVertical: rs(5),
    backgroundColor: 'transparent',
    borderWidth: 0,
    alignItems: 'center',
  },
  chipInactive: {
    paddingHorizontal: rs(4),
    paddingVertical: rs(5),
    backgroundColor: 'transparent',
    borderWidth: 0,
    alignItems: 'center',
  },
  chipTextActive: {
    ...APP_TEXT_BASE,
    fontSize: fs(13),
    lineHeight: fs(18),
    fontWeight: '700',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
  },
  chipTextInactive: {
    ...APP_TEXT_BASE,
    fontSize: fs(13),
    lineHeight: fs(18),
    fontWeight: '600',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.sectionGrayMuted,
  },
  chipUnderlineActive: {
    marginTop: rs(4),
    width: '100%',
    minWidth: rs(18),
    height: 2,
    borderRadius: 999,
    backgroundColor: HEALTH_COLORS.text,
  },
  chipUnderlineSpacer: {
    marginTop: rs(4),
    width: rs(18),
    height: 2,
  },
  emptyCard: {
    backgroundColor: HEALTH_COLORS.surface,
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    padding: rs(20),
    alignItems: 'center',
    gap: rs(8),
  },
  emptyTitle: {
    ...APP_TEXT_BASE,
    fontSize: fs(15),
    lineHeight: fs(20),
    fontWeight: '700',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
  },
  emptySubtitle: {
    ...APP_TEXT_BASE,
    fontSize: fs(13),
    lineHeight: fs(18),
    color: HEALTH_COLORS.muted,
    textAlign: 'center',
    marginBottom: rs(4),
  },
  expertRowContent: {
    gap: 12,
    paddingHorizontal: 16,
  },
  expertSectionBand: {
    marginTop: rs(22),
    paddingVertical: rs(20),
    backgroundColor: HEALTH_COLORS.sectionGray,
  },
  expertBandHeaderPad: {
    paddingHorizontal: 16,
  },
  expertCard: {
    backgroundColor: HEALTH_COLORS.surface,
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    padding: rs(14),
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  expertTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
  },
  expertAvatar: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    backgroundColor: HEALTH_COLORS.canvas,
    borderWidth: 1,
    borderColor: HEALTH_COLORS.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expertInitials: {
    ...APP_TEXT_BASE,
    fontSize: fs(15),
    fontWeight: '700',
    color: HEALTH_COLORS.text,
  },
  expertMeta: {
    flex: 1,
  },
  expertNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(6),
  },
  expertName: {
    ...APP_TEXT_BASE,
    flex: 1,
    fontSize: fs(15),
    lineHeight: fs(20),
    fontWeight: '700',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(3),
    paddingVertical: rs(2),
    backgroundColor: 'transparent',
  },
  ratingText: {
    ...APP_TEXT_BASE,
    fontSize: fs(11),
    fontWeight: '700',
    color: HEALTH_COLORS.text,
  },
  expertSpecialty: {
    ...APP_TEXT_BASE,
    marginTop: rs(2),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    fontWeight: '600',
    color: HEALTH_COLORS.muted,
  },
  expertExperience: {
    ...APP_TEXT_BASE,
    marginTop: rs(2),
    fontSize: fs(12),
    lineHeight: fs(16),
    color: HEALTH_COLORS.muted,
  },
  expertDivider: {
    height: 1,
    backgroundColor: HEALTH_COLORS.border,
    marginVertical: rs(12),
  },
  expertFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  expertFeeLabel: {
    ...APP_TEXT_BASE,
    fontSize: fs(11),
    lineHeight: fs(15),
    color: HEALTH_COLORS.muted,
  },
  expertFeeValue: {
    ...APP_TEXT_BASE,
    fontSize: fs(14.5),
    lineHeight: fs(19),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: HEALTH_COLORS.text,
  },
  bookBtn: {
    paddingHorizontal: rs(18),
    paddingVertical: rs(8),
    borderRadius: 999,
    backgroundColor: HEALTH_COLORS.primary,
  },
  bookBtnText: {
    ...APP_TEXT_BASE,
    fontSize: fs(12.5),
    fontWeight: '700',
    color: HEALTH_COLORS.canvas,
  },
  glanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  glanceCard: {
    backgroundColor: HEALTH_COLORS.surface,
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    padding: rs(14),
    shadowColor: '#000000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  glanceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(10),
  },
  glanceIconBox: {
    width: rs(32),
    height: rs(32),
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glanceStatusPill: {
    paddingVertical: rs(3),
    backgroundColor: 'transparent',
  },
  glanceStatusText: {
    ...APP_TEXT_BASE,
    fontSize: fs(11),
    fontWeight: '700',
    color: HEALTH_COLORS.text,
  },
  glanceTitle: {
    ...APP_TEXT_BASE,
    fontSize: fs(12.5),
    lineHeight: fs(17),
    fontWeight: '600',
    color: HEALTH_COLORS.muted,
  },
  glanceValue: {
    ...APP_TEXT_BASE,
    marginTop: rs(3),
    fontSize: fs(15),
    lineHeight: fs(20),
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: HEALTH_COLORS.text,
  },
  glanceCaption: {
    ...APP_TEXT_BASE,
    marginTop: rs(2),
    fontSize: fs(12),
    lineHeight: fs(16),
    color: HEALTH_COLORS.muted,
  },
  gymCard: {
    backgroundColor: HEALTH_COLORS.surface,
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: HEALTH_COLORS.border,
    padding: rs(14),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  gymIconBox: {
    width: rs(46),
    height: rs(46),
    backgroundColor: 'transparent',
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gymDetails: {
    flex: 1,
  },
  gymName: {
    ...APP_TEXT_BASE,
    fontSize: fs(15),
    lineHeight: fs(20),
    fontWeight: '700',
    letterSpacing: -0.15,
    color: HEALTH_COLORS.text,
  },
  gymMeta: {
    ...APP_TEXT_BASE,
    marginTop: rs(2),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    color: HEALTH_COLORS.muted,
  },
  gymBenefit: {
    ...APP_TEXT_BASE,
    marginTop: rs(4),
    fontSize: fs(12),
    lineHeight: fs(16),
    fontWeight: '600',
    color: HEALTH_COLORS.muted,
  },
  bottomBar: {
    backgroundColor: HEALTH_COLORS.canvas,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderColor: HEALTH_COLORS.bottomBorder,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  dashboardShortcut: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  dashboardShortcutIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: HEALTH_COLORS.bottomStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardShortcutLabel: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
    color: HEALTH_COLORS.bottomStrong,
  },
  shortcutDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 3,
    backgroundColor: HEALTH_COLORS.bottomBorder,
  },
  bottomTabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTabLabel: {
    marginTop: 2,
    fontSize: 10.5,
    fontWeight: '600',
    color: HEALTH_COLORS.bottomInactive,
    textAlign: 'center',
  },
  bottomTabLabelActive: {
    marginTop: 2,
    fontSize: 10.5,
    fontWeight: '700',
    color: HEALTH_COLORS.bottomStrong,
    textAlign: 'center',
  },
  bottomTabActiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 3,
    backgroundColor: HEALTH_COLORS.bottomStrong,
    opacity: 1,
  },
  bottomTabInactiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 3,
    backgroundColor: HEALTH_COLORS.bottomStrong,
    opacity: 0,
  },
});
