import React from 'react';
import { Image, TextInput, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import * as wellnessApi from '../src/modules/wellness/api/wellnessApi';
import { useAuth } from '../src/modules/common/auth/context/AuthContext';
import { WellnessProvider, useWellness } from '../src/modules/wellness/context/WellnessContext';
import WellnessHomeScreen from '../src/modules/wellness/components/screens/WellnessHomeScreen';
import WellnessExploreScreen from '../src/modules/wellness/components/screens/WellnessExploreScreen';
import BookSessionScreen from '../src/modules/wellness/components/screens/BookSessionScreen';
import ReviewAndPayScreen from '../src/modules/wellness/components/screens/ReviewAndPayScreen';
import BookingConfirmedScreen from '../src/modules/wellness/components/screens/BookingConfirmedScreen';
import MySessionsScreen from '../src/modules/wellness/components/screens/MySessionsScreen';
import WellnessHelpScreen from '../src/modules/wellness/components/screens/WellnessHelpScreen';
import ServicesModule from '../src/modules/dashboard/explore/ServicesModule';
import ExploreModule from '../src/modules/dashboard/explore/ExploreModule';
import { QuickCalmResetCard } from '../src/modules/wellness/components/QuickCalmResetCard';
import {
  computeRefundBreakdown,
  formatRupees,
} from '../src/modules/wellness/utils/wellnessFormat';
import {
  buildUpcomingBookingDates,
  createBookingDateOptionFromIso,
} from '../src/modules/wellness/constants/wellnessData';
import {
  buildCalendarWeeks,
  formatMonthYearHeader,
} from '../src/modules/wellness/components/SessionsCalendarCard';

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, null, children),
  };
});

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Svg: View,
    Path: View,
    Circle: View,
  };
});

jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: false,
    theme: {
      background: '#FFFFFF',
      card: '#F9FAFB',
      text: '#111827',
      secondaryText: '#6B7280',
      border: '#E5E7EB',
      primary: '#8B5CF6',
    },
  }),
}));

jest.mock('../src/navbar/hooks/useModuleIcons', () => ({
  useModuleIcons: () => ({
    modules: [
      {
        module_key: 'product',
        label: 'Product',
        route_key: 'ProductModule',
        icon_url: null,
        active_icon_url: null,
        dashboard_icon_url: null,
        normal_color: null,
        active_color: null,
        gradient_start_color: null,
        gradient_end_color: null,
        sort_order: 0,
        is_active: 1,
      },
      {
        module_key: 'dineout',
        label: 'Bus Booking',
        route_key: 'DineOutModule',
        icon_url: null,
        active_icon_url: null,
        dashboard_icon_url: null,
        normal_color: null,
        active_color: null,
        gradient_start_color: null,
        gradient_end_color: null,
        sort_order: 1,
        is_active: 1,
      },
      {
        module_key: 'wellness',
        label: 'Wellness',
        route_key: 'WellnessStack',
        icon_url: null,
        active_icon_url: null,
        dashboard_icon_url: null,
        normal_color: null,
        active_color: null,
        gradient_start_color: null,
        gradient_end_color: null,
        sort_order: 2,
        is_active: 1,
      },
    ],
  }),
}));

jest.mock('../src/modules/wellness/assets/wellnessicon.svg', () => 'WellnessSvg');
jest.mock('../src/modules/health/assets/homescreenimages/healthicon.svg', () => 'HealthSvg');
jest.mock('../src/assets/sampleImages/Product.svg', () => 'ProductSvg');
jest.mock('../src/assets/sampleImages/Service.svg', () => 'ServiceSvg');
jest.mock('../src/assets/sampleImages/Payment.svg', () => 'PaymentSvg');
jest.mock('../src/assets/sampleImages/Bus_Booking.svg', () => 'BusSvg');
jest.mock('../src/assets/menu/Home.svg', () => 'HomeSvg');
jest.mock('../src/assets/menu/Explore.svg', () => 'ExploreSvg');
jest.mock('../src/modules/services/api/ServiceAPI', () => ({
  getAllServiceCategories: jest.fn(() => Promise.resolve([])),
  getServiceByCategory: jest.fn(() => Promise.resolve({ success: false, type: 'unknown', category: null, services: [] })),
}));
jest.mock('../src/modules/ecommerce/api/ProductApi', () => ({
  fetchAllCategories: jest.fn(() => Promise.resolve({ data: [] })),
  fetchCategoriesScreenAll: jest.fn(() => Promise.resolve({ data: [] })),
  fetchSearchSuggestions: jest.fn(() => Promise.resolve({ suggestions: [] })),
}));
jest.mock('react-native-linear-gradient', () => require('react-native').View);
jest.mock('../src/modules/wellness/assets/audio/box_breathing_4444.wav', () => 1);
jest.mock('react-native-video', () => 'Video');

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
}));

jest.mock('../src/modules/wellness/api/wellnessApi', () => ({
  fetchWellnessHome: jest.fn(),
  fetchWellnessServices: jest.fn(),
  fetchWellnessCounsellors: jest.fn(),
  fetchWellnessSlots: jest.fn(),
  submitWellnessEnquiry: jest.fn(),
  fetchMyWellnessEnquiries: jest.fn(),
  createWellnessBooking: jest.fn(),
  fetchMyWellnessBookings: jest.fn(),
  rescheduleWellnessBooking: jest.fn(),
  cancelWellnessBooking: jest.fn(),
  markWellnessCalendarAdded: jest.fn(),
  submitWellnessComplaint: jest.fn(),
  fetchMyWellnessComplaints: jest.fn(),
  extractApiErrorMessage: jest.fn(
    (err: any, fallback: string) =>
      err?.response?.data?.message || err?.message || fallback,
  ),
}));

jest.mock('../src/modules/common/auth/context/AuthContext', () => ({
  useAuth: jest.fn(() => ({
    user: { user_id: 1, name: 'Riya Kulkarni' },
    isAuthenticated: false,
  })),
}));

const mockWellnessApi = wellnessApi as jest.Mocked<typeof wellnessApi>;
const mockUseAuth = useAuth as jest.Mock;

jest.mock('../src/modules/common/auth/api/AuthAPI', () => ({
  fetchUserInfo: jest.fn(),
}));

jest.mock('../src/modules/ecommerce/api/WalleteAPI', () => ({
  fetchWalletBalance: jest.fn(),
}));

let wellnessState: ReturnType<typeof useWellness>;
function StateProbe() {
  wellnessState = useWellness();
  return null;
}

const mockNavigation = {
  navigate: jest.fn(),
  replace: jest.fn(),
  reset: jest.fn(),
  goBack: jest.fn(),
  canGoBack: jest.fn(() => true),
  getParent: jest.fn(() => ({
    canGoBack: () => true,
    goBack: jest.fn(),
    navigate: jest.fn(),
  })),
};

function collectAllText(node: TestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  node.findAll(() => true).forEach(child => {
    child.children.forEach(c => {
      if (typeof c === 'string' || typeof c === 'number') {
        parts.push(String(c));
      }
    });
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function findTouchableByText(
  root: TestRenderer.ReactTestInstance,
  label: string,
): TestRenderer.ReactTestInstance {
  const matches = root
    .findAllByType(TouchableOpacity)
    .filter(btn => collectAllText(btn).includes(label));
  if (matches.length === 0) {
    throw new Error(`Could not find TouchableOpacity containing "${label}"`);
  }
  return matches[matches.length - 1];
}

function findTouchableByLabel(
  root: TestRenderer.ReactTestInstance,
  label: string,
): TestRenderer.ReactTestInstance {
  const matches = root
    .findAllByType(TouchableOpacity)
    .filter(btn => btn.props.accessibilityLabel === label);
  if (matches.length === 0) {
    throw new Error(`Could not find TouchableOpacity with label "${label}"`);
  }
  return matches[matches.length - 1];
}

let activeTree: TestRenderer.ReactTestRenderer | null = null;

function renderWithProvider(
  element: React.ReactElement,
): TestRenderer.ReactTestRenderer {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(
      <WellnessProvider>
        <StateProbe />
        {element}
      </WellnessProvider>,
    );
  });
  activeTree = tree;
  return tree;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({
    user: { user_id: 1, name: 'Riya Kulkarni' },
    isAuthenticated: false,
  });
  mockWellnessApi.fetchWellnessHome.mockRejectedValue(new Error('offline preview'));
  mockWellnessApi.fetchWellnessSlots.mockRejectedValue(new Error('offline preview'));
  mockWellnessApi.submitWellnessEnquiry.mockRejectedValue(new Error('offline preview'));
  mockWellnessApi.createWellnessBooking.mockRejectedValue(new Error('offline preview'));
  mockWellnessApi.rescheduleWellnessBooking.mockRejectedValue(new Error('offline preview'));
  mockWellnessApi.cancelWellnessBooking.mockRejectedValue(new Error('offline preview'));
  mockWellnessApi.markWellnessCalendarAdded.mockResolvedValue(undefined);
  mockWellnessApi.submitWellnessComplaint.mockRejectedValue(new Error('offline preview'));
});

afterEach(() => {
  if (activeTree) {
    act(() => {
      activeTree?.unmount();
    });
    activeTree = null;
  }
});

describe('Wellness formatting & policy utilities', () => {
  it('formats rupees in Indian numbering format', () => {
    expect(formatRupees(1200)).toBe('₹1,200');
    expect(formatRupees(4200)).toBe('₹4,200');
    expect(formatRupees(-50)).toBe('₹0');
  });

  it('builds 5 upcoming weekday date options', () => {
    const dates = buildUpcomingBookingDates(new Date('2026-12-07T09:00:00'), 5);
    expect(dates).toHaveLength(5);
    expect(dates.every(d => d.dayShort !== 'Sun' && d.dayShort !== 'Sat')).toBe(
      true,
    );
  });

  it('builds Monday-first month & week calendar grids and resolves booking date options', () => {
    const ref = new Date(2026, 11, 12, 12, 0, 0); // Dec 12, 2026 (Saturday)
    expect(formatMonthYearHeader(ref)).toBe('December 2026');

    const monthWeeks = buildCalendarWeeks(ref, 'month', ref);
    expect(monthWeeks).toHaveLength(5);
    expect(monthWeeks[0][0].isoDate).toBe('2026-11-30');
    expect(monthWeeks[1][5].isToday).toBe(true);
    expect(monthWeeks[1][5].isWeekend).toBe(true);

    const weekOnly = buildCalendarWeeks(ref, 'week', ref);
    expect(weekOnly).toHaveLength(1);
    expect(weekOnly[0]).toHaveLength(7);
    expect(weekOnly[0][0].isoDate).toBe('2026-12-07');

    expect(createBookingDateOptionFromIso('2026-12-15', ref)?.fullDateLabel).toBe(
      'Tue, 15 Dec',
    );
    expect(createBookingDateOptionFromIso('2026-12-13', ref)).toBeNull(); // Sunday
  });

  it('computes 100% refund when >= 12 hours before and 50% when < 12 hours', () => {
    expect(computeRefundBreakdown(900, 300, 24)).toEqual({
      isFullRefund: true,
      refundAmount: 900,
      pointsRestored: 300,
    });
    expect(computeRefundBreakdown(900, 300, 6)).toEqual({
      isFullRefund: false,
      refundAmount: 450,
      pointsRestored: 150,
    });
  });
});

describe('Wellness complete frontend flow', () => {
  it('renders WellnessHome with first name only, no RP badge, wellness quote card, hero CTA, topics, and next session', async () => {
    const tree = renderWithProvider(
      <WellnessHomeScreen
        navigation={mockNavigation as any}
        route={{ key: 'WellnessHome', name: 'WellnessHome' }}
      />,
    );

    const text = collectAllText(tree.root);
    expect(text).toContain('Riya');
    expect(text).not.toContain('Riya Kulkarni');
    expect(text).not.toMatch(/\bRP\b/);
    expect(text).not.toContain('PRATYAYA GOOD THOUGHT');
    expect(text).not.toContain('DAILY WELLNESS THOUGHT');
    expect(text).not.toContain('Openness');
    expect(text).not.toContain('Talk to a counsellor, privately.');
    expect(text).not.toContain('POWERED BY PRATYAYA WELLBEING');
    expect(text).not.toContain('Book a session');
    expect(text).toContain('Daily thought');
    expect(text).toContain('Free demo for 15 min');
    expect(text).toContain('FREE DEMO');
    expect(text).toContain('Private call with a counsellor · ₹0');
    expect(text).not.toContain('1-on-1 intro');
    expect(text).toContain("What's on your mind?");
    expect(text).toContain('Work stress');
    expect(text).toContain('Anxiety');
    expect(text).toContain('Sleep & rest');
    expect(text).toContain('Burnout');
    expect(text).toContain('Relationships');
    expect(text).toContain('Career');
    expect(text).toContain('Your next session');
    expect(text).toContain('How are you feeling today?');
    expect(text).toContain('Quick calm reset');
    expect(text).toContain("What's on your mind?");
    expect(text).toContain('Surya Namaskar · 12 steps');
    expect(text.indexOf('Quick calm reset')).toBeGreaterThan(
      text.indexOf('Daily thought'),
    );
    expect(text.indexOf("What's on your mind?")).toBeGreaterThan(
      text.indexOf('Quick calm reset'),
    );
    expect(text.indexOf('Surya Namaskar · 12 steps')).toBeGreaterThan(
      text.indexOf("What's on your mind?"),
    );
    expect(text.indexOf('How are you feeling today?')).toBeGreaterThan(
      text.indexOf('Surya Namaskar · 12 steps'),
    );
    expect(text.indexOf('Your next session')).toBeGreaterThan(
      text.indexOf('How are you feeling today?'),
    );
    expect(text.indexOf('Care packs by Pratyaya')).toBeGreaterThan(
      text.indexOf('Your next session'),
    );
    expect(text).toContain('Pranamasana');
    expect(text).toContain('Hasta Uttanasana');
    expect(text).toContain('Bhujangasana');
    expect(text).toContain('Parvatasana');
    expect(tree.root.findAllByType(Image).length).toBeGreaterThanOrEqual(13);
    expect(text).toContain('4-4-4-4 BOX BREATHING');
    expect(text).toContain('1-minute');
    expect(text).toContain('box breathing');
    expect(text).not.toContain('Soft timer & breath');
    expect(text).toContain('Care packs by Pratyaya');
    expect(text).toContain('Single Session · 1 session');
    expect(text).toContain('₹1,100 Online');
    expect(text).toContain('₹1,400 Offline');
    expect(text).toContain('Starter Package · 3 sessions');
    expect(text).toContain('₹3,100 Online');
    expect(text).toContain('₹4,000 Offline');
    expect(text).toContain('Support Package · 5 sessions');
    expect(text).toContain('₹5,200 Online');
    expect(text).toContain('₹6,700 Offline');
    expect(text).toContain('CareForHER Package · 3 sessions');
    expect(text).toContain('₹3,000');
    expect(text).toContain('100% private from your employer');
    expect(text).toContain('Submit enquiry');

    const openEnquiryBtn = findTouchableByText(tree.root, 'Submit enquiry');
    act(() => {
      openEnquiryBtn.props.onPress();
    });
    const enquiryText = collectAllText(tree.root);
    expect(enquiryText).toContain('Submit an enquiry');
    expect(enquiryText).toContain('Full name');
    expect(enquiryText).toContain('Phone number');
    expect(enquiryText).toContain('Email');
    expect(enquiryText).toContain('Location (optional)');
    expect(enquiryText).toContain('Topic');
    expect(enquiryText).not.toContain('Preferred reply mode');
    expect(enquiryText).not.toContain('Your question or message');

    const modalInputs = tree.root.findAllByType(TextInput);
    // 0: Full name, 1: Phone number, 2: Email, 3: Location (optional), 4: Custom topic
    expect(modalInputs).toHaveLength(5);
    act(() => {
      modalInputs[0].props.onChangeText('Riya Kulkarni');
      modalInputs[1].props.onChangeText('9876543210');
      modalInputs[2].props.onChangeText('riya@example.com');
      modalInputs[3].props.onChangeText('Pune');
      modalInputs[4].props.onChangeText('Evening CareForHER batch availability');
    });

    const submitEnquiryModalBtn = findTouchableByText(tree.root, 'Submit enquiry');
    await act(async () => {
      await submitEnquiryModalBtn.props.onPress();
    });
    expect(wellnessState.enquiries).toHaveLength(1);
    expect(wellnessState.enquiries[0]).toMatchObject({
      fullName: 'Riya Kulkarni',
      phone: '9876543210',
      email: 'riya@example.com',
      location: 'Pune',
      topic: 'Evening CareForHER batch availability',
    });
    expect(collectAllText(tree.root)).toContain('Enquiry sent');
    const doneEnquiryBtn = findTouchableByText(tree.root, 'Done');
    act(() => {
      doneEnquiryBtn.props.onPress();
    });

    const stressedMood = findTouchableByText(tree.root, 'Stressed');
    act(() => {
      stressedMood.props.onPress();
    });
    const moodBookBtn = findTouchableByText(tree.root, 'Book a 50-min session');

    const suryaStep1Btn = tree.root.findByProps({
      accessibilityLabel: 'Step 1: Pranamasana, Prayer Pose',
    });
    act(() => {
      suryaStep1Btn.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('SURYA NAMASKAR · STEP 1 OF 12');

    const nextStepBtn = findTouchableByText(tree.root, 'Next step');
    act(() => {
      nextStepBtn.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('SURYA NAMASKAR · STEP 2 OF 12');
    expect(collectAllText(tree.root)).toContain('1 of 12 steps done');

    const closeSuryaBtn = tree.root.findByProps({
      accessibilityLabel: 'Close Surya Namaskar guide',
    });
    act(() => {
      closeSuryaBtn.props.onPress();
    });

    const startBreath = findTouchableByLabel(tree.root, 'Start breathing reset');
    act(() => {
      startBreath.props.onPress();
    });
    const activeBreathText = collectAllText(tree.root);
    expect(activeBreathText).toContain('CYCLE 1 OF 4');
    expect(activeBreathText).toContain('Inhale · 4s');
    expect(activeBreathText).toContain('1:04 · Bowl · 1s tick');
    expect(tree.root.findAllByType(Image).length).toBeGreaterThanOrEqual(13);
    expect(collectAllText(tree.root)).not.toContain('Singing bowl');
    expect(collectAllText(tree.root)).not.toContain('Soft ocean');
    expect(tree.root.findAllByType('Video' as any)).toHaveLength(1);
    expect(tree.root.findByType('Video' as any).props.paused).toBe(false);
    expect(tree.root.findByType('Video' as any).props.muted).toBe(false);

    const soundToggleBtn = tree.root.findByProps({
      accessibilityLabel: 'Mute calm sound',
    });
    act(() => {
      soundToggleBtn.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('Muted');
    expect(tree.root.findByType('Video' as any).props.paused).toBe(true);
    expect(tree.root.findByType('Video' as any).props.muted).toBe(true);

    const unmuteToggleBtn = tree.root.findByProps({
      accessibilityLabel: 'Unmute calm sound',
    });
    act(() => {
      unmuteToggleBtn.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('Sound on');
    expect(tree.root.findByType('Video' as any).props.paused).toBe(false);
    expect(tree.root.findByType('Video' as any).props.muted).toBe(false);

    const stopBreath = findTouchableByLabel(tree.root, 'Stop breathing reset');
    act(() => {
      stopBreath.props.onPress();
    });
    expect(tree.root.findByType('Video' as any).props.paused).toBe(true);

    const dashboardShortcut = tree.root.findByProps({
      accessibilityLabel: 'Dashboard',
    });
    expect(dashboardShortcut).toBeTruthy();

    const nextQuoteBtn = tree.root.findByProps({
      accessibilityLabel: 'Next wellness thought',
    });
    expect(nextQuoteBtn).toBeTruthy();

    act(() => {
      moodBookBtn.props.onPress();
    });
    expect(mockNavigation.navigate).toHaveBeenCalledWith('BookSession', {
      serviceId: 'one-on-one',
    });
  });

  it('filters services by search query and category chips in WellnessExplore', () => {
    const tree = renderWithProvider(
      <WellnessExploreScreen
        navigation={mockNavigation as any}
        route={{ key: 'WellnessExplore', name: 'WellnessExplore' }}
      />,
    );

    const exploreText = collectAllText(tree.root);
    expect(exploreText).toContain('Single Session');
    expect(exploreText).toContain('₹1,100 Online');
    expect(exploreText).toContain('₹1,400 Offline');
    expect(exploreText).toContain('Starter Package · 3 sessions');
    expect(exploreText).toContain('₹3,100 Online');
    expect(exploreText).toContain('₹4,000 Offline');
    expect(exploreText).toContain('Support Package · 5 sessions');
    expect(exploreText).toContain('₹5,200 Online');
    expect(exploreText).toContain('₹6,700 Offline');
    expect(exploreText).toContain('CareForHER Package · 3 sessions');
    expect(exploreText).toContain('About Pratyaya counselling');

    const singleDetailsBtn = findTouchableByLabel(
      tree.root,
      'Suitable for and what to expect for Single Session',
    );
    act(() => {
      singleDetailsBtn.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain(
      'Managing work-related stress or emotional overwhelm.',
    );

    const packagesChip = findTouchableByText(tree.root, 'Packages');
    act(() => {
      packagesChip.props.onPress();
    });
    const packagesText = collectAllText(tree.root);
    expect(packagesText).not.toContain('Relationship Counselling');
    expect(packagesText).toContain('Starter Package · 3 sessions');
    expect(packagesText).toContain('Support Package · 5 sessions');
    expect(packagesText).toContain('CareForHER Package · 3 sessions');
    expect(packagesText).toContain('45 min each');
    expect(packagesText).toContain('For female employees');

    const inPersonFilterChip = findTouchableByText(tree.root, 'In person');
    act(() => {
      inPersonFilterChip.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('₹1,400 Offline');

    const allChip = findTouchableByText(tree.root, 'All');
    act(() => {
      allChip.props.onPress();
    });

    const input = tree.root.findByType(TextInput);
    act(() => {
      input.props.onChangeText('Couples');
    });
    expect(collectAllText(tree.root)).toContain('Relationship Counselling');
    expect(collectAllText(tree.root)).not.toContain('Career Counselling');
  });

  it('completes BookSession -> ReviewAndPay -> BookingConfirmed -> MySessions cancellation & refund', async () => {
    const tree = renderWithProvider(
      <React.Fragment>
        <BookSessionScreen
          navigation={mockNavigation as any}
          route={{ key: 'BookSession', name: 'BookSession' }}
        />
        <ReviewAndPayScreen
          navigation={mockNavigation as any}
          route={{ key: 'ReviewAndPay', name: 'ReviewAndPay' }}
        />
      </React.Fragment>,
    );

    // BookSession shows both Online and Offline mode pricing before selection
    const bookTextBefore = collectAllText(tree.root);
    expect(bookTextBefore).toContain('₹1,100');
    expect(bookTextBefore).toContain('₹1,400');

    const bookDetailsBtn = findTouchableByLabel(
      tree.root,
      'Suitable for and what to expect',
    );
    act(() => {
      bookDetailsBtn.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('What to expect');

    // BookSession interactions
    const inPersonBtn = findTouchableByText(tree.root, 'In person · Pune');
    act(() => {
      inPersonBtn.props.onPress();
    });
    expect(wellnessState.draft.mode).toBe('in_person');

    const slotBtn = findTouchableByText(tree.root, '17:30');
    act(() => {
      slotBtn.props.onPress();
    });
    expect(wellnessState.draft.timeSlot).toBe('17:30');

    // ReviewAndPay consent required before confirming (no RewardPlanners points redeem shown)
    const payPageText = collectAllText(tree.root);
    expect(payPageText).not.toContain('Use RewardPlanners points');
    expect(payPageText).not.toContain('Reward points used');
    const payBtn = findTouchableByText(tree.root, 'Pay ₹1,400 & confirm');
    await act(async () => {
      await payBtn.props.onPress();
    });
    expect(mockNavigation.replace).not.toHaveBeenCalled();

    const consentCheckbox = findTouchableByText(
      tree.root,
      'I understand counsellors offer guidance, not decisions',
    );
    act(() => {
      consentCheckbox.props.onPress();
    });

    const countBefore = wellnessState.bookings.length;

    await act(async () => {
      await payBtn.props.onPress();
    });

    expect(wellnessState.bookings.length).toBe(countBefore + 1);
    expect(wellnessState.isFirstTimeUser).toBe(true);
    expect(mockNavigation.replace).toHaveBeenCalledWith(
      'BookingConfirmed',
      expect.objectContaining({
        bookingId: expect.stringMatching(/^RP-/),
        rescheduled: false,
      }),
    );

    const createdBookingId = mockNavigation.replace.mock.calls[0][1].bookingId;

    // Render BookingConfirmed for the created booking
    act(() => {
      tree.update(
        <WellnessProvider>
          <StateProbe />
          <BookingConfirmedScreen
            navigation={mockNavigation as any}
            route={{
              key: 'BookingConfirmed',
              name: 'BookingConfirmed',
              params: { bookingId: createdBookingId },
            }}
          />
        </WellnessProvider>,
      );
    });
    expect(collectAllText(tree.root)).toContain('Booking confirmed');
    expect(collectAllText(tree.root)).toContain("You're booked");
    expect(collectAllText(tree.root)).toContain('Private by design.');
    const confirmedBackBtn = tree.root.findByProps({ accessibilityLabel: 'Back' });
    act(() => {
      confirmedBackBtn.props.onPress();
    });
    expect(mockNavigation.reset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'WellnessHome' }],
    });
  });

  it('allows cancelling an upcoming session in MySessions and creates a refund', async () => {
    const tree = renderWithProvider(
      <MySessionsScreen
        navigation={mockNavigation as any}
        route={{ key: 'MySessions', name: 'MySessions' }}
      />,
    );

    const sessionsBackBtn = tree.root.findByProps({ accessibilityLabel: 'Back' });
    act(() => {
      sessionsBackBtn.props.onPress();
    });
    expect(mockNavigation.goBack).toHaveBeenCalled();

    const initialUpcoming = wellnessState.upcomingBookings.length;
    const initialRefunds = wellnessState.refunds.length;

    const cancelBtn = findTouchableByText(tree.root, 'Cancel');
    act(() => {
      cancelBtn.props.onPress();
    });

    expect(collectAllText(tree.root)).toContain('Cancel this session?');
    expect(collectAllText(tree.root)).toContain('Confirm cancel');
    expect(collectAllText(tree.root)).not.toContain('Points go back to your wallet');

    const confirmCancelBtn = findTouchableByText(tree.root, 'Confirm cancel');
    await act(async () => {
      await confirmCancelBtn.props.onPress();
    });

    expect(wellnessState.upcomingBookings.length).toBe(initialUpcoming - 1);
    expect(wellnessState.refunds.length).toBe(initialRefunds + 1);

    const refundsTab = findTouchableByText(tree.root, 'Refunds');
    act(() => {
      refundsTab.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain('In progress');
  });

  it('shows interactive Week/Month calendar in MySessions, filters booked dates, and books from empty weekdays', () => {
    const tree = renderWithProvider(
      <MySessionsScreen
        navigation={mockNavigation as any}
        route={{ key: 'MySessions', name: 'MySessions' }}
      />,
    );

    const upcoming = wellnessState.upcomingBookings[0];
    expect(upcoming).toBeDefined();
    expect(collectAllText(tree.root)).toContain('Month');
    expect(collectAllText(tree.root)).toContain('Week');

    const upcomingDateCell = tree.root.findByProps({
      accessibilityLabel: `Select ${upcoming.isoDate}`,
    });
    act(() => {
      upcomingDateCell.props.onPress();
    });
    expect(collectAllText(tree.root)).toContain(upcoming.counsellorName);
    expect(collectAllText(tree.root)).toContain('Show all');

    const emptyFutureWeekday = wellnessState.upcomingDates.find(
      d => d.isoDate !== upcoming.isoDate,
    )!;
    // Switch to Week view to test view toggle, then back to Month so any future weekday in range is visible
    const weekBtn = tree.root.findByProps({
      accessibilityLabel: 'Week calendar view',
    });
    act(() => {
      weekBtn.props.onPress();
    });
    const monthBtn = tree.root.findByProps({
      accessibilityLabel: 'Month calendar view',
    });
    act(() => {
      monthBtn.props.onPress();
    });

    const emptyDayCells = tree.root.findAllByProps({
      accessibilityLabel: `Select ${emptyFutureWeekday.isoDate}`,
    });
    if (emptyDayCells.length > 0) {
      act(() => {
        emptyDayCells[0].props.onPress();
      });
      expect(collectAllText(tree.root)).toContain('No upcoming session on');
      const bookDateBtn = findTouchableByText(
        tree.root,
        `Book on ${emptyFutureWeekday.fullDateLabel}`,
      );
      act(() => {
        bookDateBtn.props.onPress();
      });
      expect(wellnessState.draft.dateOption.isoDate).toBe(
        emptyFutureWeekday.isoDate,
      );
      expect(mockNavigation.navigate).toHaveBeenCalledWith('BookSession');
    }
  });

  it('renders WellnessHelp with crisis lines, how it works, and bookings & payments actions', () => {
    const tree = renderWithProvider(
      <WellnessHelpScreen
        navigation={mockNavigation as any}
        route={{ key: 'WellnessHelp', name: 'WellnessHelp' }}
      />,
    );

    const helpBackBtn = tree.root.findByProps({ accessibilityLabel: 'Back' });
    act(() => {
      helpBackBtn.props.onPress();
    });
    expect(mockNavigation.goBack).toHaveBeenCalled();

    const text = collectAllText(tree.root);
    expect(text).toContain('Need help right now?');
    expect(text).toContain('Call 112');
    expect(text).toContain('14416');
    expect(text).toContain('MPower Minds');
    expect(text).toContain('1800-120-820050');
    expect(text).toContain('AASRA');
    expect(text).toContain('02227546669');
    expect(text).toContain('Confidential.');
    expect(text).toContain('Guidance, not decisions.');
    expect(text).toContain('Cancel or reschedule a session');
    expect(text).toContain('Track a refund');
    expect(text).toContain('Raise a complaint about a session');
  });

  it('exposes Wellness in Explore Services (ServicesModule & ExploreModule) and navigates to WellnessStack', () => {
    let servicesTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      servicesTree = TestRenderer.create(<ServicesModule />);
    });
    expect(collectAllText(servicesTree.root)).toContain('Wellness');

    const wellnessTile = findTouchableByText(servicesTree.root, 'Wellness');
    act(() => {
      wellnessTile.props.onPress();
    });
    expect(mockNavigation.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'WellnessHome',
    });
    act(() => {
      servicesTree.unmount();
    });

    mockNavigation.navigate.mockClear();
    let exploreTree!: TestRenderer.ReactTestRenderer;
    act(() => {
      exploreTree = TestRenderer.create(<ExploreModule />);
    });
    expect(collectAllText(exploreTree.root)).toContain('Discover Health');
    expect(collectAllText(exploreTree.root)).toContain('Wellness');

    const exploreCard = findTouchableByText(exploreTree.root, 'Wellness');
    act(() => {
      exploreCard.props.onPress();
    });
    expect(mockNavigation.navigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'WellnessHome',
    });
    act(() => {
      exploreTree.unmount();
    });
  });

  it('cycles QuickCalmResetCard through 4-4-4-4 phases with audio without leaving the scenic card', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-15T11:00:00Z'));

    try {
      const tree = renderWithProvider(<QuickCalmResetCard />);
      expect(collectAllText(tree.root)).toContain('4-4-4-4 BOX BREATHING');
      expect(collectAllText(tree.root)).toContain('1-minute');
      expect(collectAllText(tree.root)).toContain('box breathing');
      expect(tree.root.findAllByType(Image)).toHaveLength(1);
      expect(tree.root.findByType('Video' as any).props.paused).toBe(true);

      const startBtn = findTouchableByText(tree.root, 'Start');
      act(() => {
        startBtn.props.onPress();
      });
      expect(collectAllText(tree.root)).toContain('Inhale · 4s');
      expect(collectAllText(tree.root)).toContain('1:04 · Bowl · 1s tick');
      expect(tree.root.findAllByType(Image)).toHaveLength(1);
      expect(tree.root.findByType('Video' as any).props.paused).toBe(false);

      act(() => {
        jest.advanceTimersByTime(4000);
      });
      expect(collectAllText(tree.root)).toContain('Hold In · 4s');
      expect(collectAllText(tree.root)).toContain('1:00 · Bell · 1s tick');

      act(() => {
        jest.advanceTimersByTime(4000);
      });
      expect(collectAllText(tree.root)).toContain('Exhale · 4s');
      expect(collectAllText(tree.root)).toContain('0:56 · Exhale · 1s tick');

      act(() => {
        jest.advanceTimersByTime(4000);
      });
      expect(collectAllText(tree.root)).toContain('Hold Out · 4s');
      expect(collectAllText(tree.root)).toContain('0:52 · Tone · 1s tick');

      act(() => {
        jest.advanceTimersByTime(52000);
      });
      expect(collectAllText(tree.root)).toContain('RESET COMPLETE');
      expect(collectAllText(tree.root)).toContain('Box reset');
      expect(tree.root.findByType('Video' as any).props.paused).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it('hydrates dynamic packages, slots, mode prices, enquiry, booking, and cancel from backend API when authenticated', async () => {
    mockUseAuth.mockReturnValue({
      user: { user_id: 1, name: 'Riya Kulkarni' },
      isAuthenticated: true,
    });
    const futureDates = buildUpcomingBookingDates(new Date(), 5);
    mockWellnessApi.fetchWellnessHome.mockResolvedValue({
      quotes: [
        {
          id: 'db-q1',
          eyebrow: 'DAILY THOUGHT',
          text: 'Live quote from MySQL database.',
          reflectionTip: 'Mindful check-in',
        },
      ],
      topics: [
        {
          id: 'work-stress',
          label: 'Work stress',
          subtitle: 'Balance',
          concernQuery: 'Stress',
          serviceId: 'one-on-one',
        },
      ],
      moods: [
        {
          id: 'calm',
          label: 'Calm',
          nudge: 'Doing great today',
        },
      ],
      services: [
        {
          id: 'one-on-one',
          kind: 'single',
          title: 'Single Session Counselling',
          shortTitle: 'Single Session',
          description: 'Confidential 1-on-1',
          price: 1100,
          onlinePrice: 1100,
          offlinePrice: 1400,
          durationMinutes: 50,
          sessionsCount: 1,
          modes: ['online', 'in_person'],
          modeTags: ['Online · ₹1,100', 'In person · Pune · ₹1,400'],
          tags: ['stress'],
          counsellorIds: ['dr-meera'],
        },
        {
          id: 'starter-pack-3',
          kind: 'package',
          title: 'Starter Package',
          shortTitle: 'Starter Pack',
          description: '3 sessions bundle from MySQL',
          price: 3100,
          onlinePrice: 3100,
          offlinePrice: 4000,
          durationMinutes: 50,
          sessionsCount: 3,
          validityWeeks: 12,
          modes: ['online', 'in_person'],
          modeTags: ['Package · 3 sessions'],
          tags: ['package', 'starter'],
          counsellorIds: ['dr-meera'],
        },
      ],
      counsellors: [
        {
          id: 'dr-meera',
          name: 'Dr. Meera Kulkarni',
          initials: 'MK',
          qualification: 'M.Phil Clinical Psychology',
          experienceYears: 8,
          languages: ['English', 'Hindi'],
          partnerName: 'Pratyaya Wellbeing',
          modes: ['online', 'in_person'],
          specialties: ['Stress'],
          timeSlots: ['10:00', '15:00'],
          accentColor: '#1F2937',
        },
      ],
      helplines: [
        {
          id: 'emergency-112',
          label: 'Emergency',
          subtitle: 'Crisis response',
          phone: 'Call 112',
          phoneDial: '112',
          kind: 'emergency',
        },
      ],
      isFirstTimeUser: true,
    });
    mockWellnessApi.fetchMyWellnessBookings.mockResolvedValue({
      upcoming: [],
      past: [],
      refunds: [],
      isFirstTimeUser: true,
    });
    mockWellnessApi.fetchMyWellnessEnquiries.mockResolvedValue([]);
    mockWellnessApi.fetchMyWellnessComplaints.mockResolvedValue([]);
    mockWellnessApi.fetchWellnessSlots.mockResolvedValue(
      futureDates.map(d => ({ ...d, slots: ['10:00', '15:00'] })),
    );
    mockWellnessApi.submitWellnessEnquiry.mockResolvedValue({
      id: 42,
      enquiry_code: 'WE-10042',
      full_name: 'Riya Kulkarni',
      phone: '9876543210',
      email: 'riya@corp.in',
      location: 'Pune',
      topic: 'Starter Package',
      status: 'new',
      created_at: '2026-12-22',
    });
    mockWellnessApi.createWellnessBooking.mockResolvedValue({
      booking: {
        id: 'RP-480099',
        serviceId: 'one-on-one',
        serviceTitle: 'Single Session Counselling',
        shortTitle: 'Single Session',
        durationMinutes: 50,
        sessionsCount: 1,
        counsellorId: 'dr-meera',
        counsellorName: 'Dr. Meera Kulkarni',
        counsellorInitials: 'MK',
        partnerName: 'Pratyaya Wellbeing',
        mode: 'in_person',
        dateLabel: futureDates[0].fullDateLabel,
        dayShort: futureDates[0].dayShort,
        isoDate: futureDates[0].isoDate,
        timeSlot: '15:00',
        daysFromNow: futureDates[0].daysFromNow,
        hoursUntilSession: 48,
        sessionFee: 1400,
        pointsUsed: 0,
        amountPaid: 1400,
        paymentMethodLabel: 'UPI / card / net banking',
        status: 'upcoming',
        createdAt: '2026-12-22',
        calendarAdded: false,
      },
      freeIntroEligible: true,
      isFirstTimeUser: true,
    });
    mockWellnessApi.cancelWellnessBooking.mockResolvedValue({
      booking: {
        id: 'RP-480099',
        serviceId: 'one-on-one',
        serviceTitle: 'Single Session Counselling',
        shortTitle: 'Single Session',
        durationMinutes: 50,
        sessionsCount: 1,
        counsellorId: 'dr-meera',
        counsellorName: 'Dr. Meera Kulkarni',
        counsellorInitials: 'MK',
        partnerName: 'Pratyaya Wellbeing',
        mode: 'in_person',
        dateLabel: futureDates[0].fullDateLabel,
        dayShort: futureDates[0].dayShort,
        isoDate: futureDates[0].isoDate,
        timeSlot: '15:00',
        daysFromNow: futureDates[0].daysFromNow,
        hoursUntilSession: 48,
        sessionFee: 1400,
        pointsUsed: 0,
        amountPaid: 1400,
        paymentMethodLabel: 'UPI / card / net banking',
        status: 'cancelled',
        createdAt: '2026-12-22',
      },
      refund: {
        id: 'RF-200010',
        bookingId: 'RP-480099',
        serviceTitle: 'Single Session Counselling',
        counsellorName: 'Dr. Meera Kulkarni',
        refundAmount: 1400,
        pointsRestored: 0,
        requestedDateLabel: '2026-12-22',
        expectedTimeline: '5–7 working days to original payment method',
        status: 'In progress',
        reason: 'Cancelled 48 hours before session',
      },
    });

    const tree = renderWithProvider(
      <WellnessHomeScreen
        navigation={mockNavigation as any}
        route={{ key: 'WellnessHome', name: 'WellnessHome' }}
      />,
    );

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    const homeText = collectAllText(tree.root);
    expect(homeText).toContain('Live quote from MySQL database.');
    expect(homeText).toContain('Starter Package · 3 sessions');
    expect(homeText).toContain('Save ₹200');
    expect(homeText).toContain('Free demo for 15 min');

    await act(async () => {
      await wellnessState.submitEnquiry({
        fullName: 'Riya Kulkarni',
        phone: '9876543210',
        email: 'riya@corp.in',
        location: 'Pune',
        topic: 'Starter Package',
      });
    });
    expect(mockWellnessApi.submitWellnessEnquiry).toHaveBeenCalledTimes(1);
    expect(wellnessState.enquiries[0].id).toBe('WE-10042');

    act(() => {
      wellnessState.startBookingDraft({ serviceId: 'one-on-one' });
      wellnessState.updateDraft({ mode: 'in_person', timeSlot: '15:00' });
    });

    let confirmed!: { booking: any; rescheduled: boolean };
    await act(async () => {
      confirmed = await wellnessState.confirmBooking();
    });
    expect(mockWellnessApi.createWellnessBooking).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceCode: 'one-on-one',
        counsellorCode: 'dr-meera',
        mode: 'in_person',
        timeSlot: '15:00',
      }),
    );
    expect(confirmed.booking.id).toBe('RP-480099');
    expect(wellnessState.isFirstTimeUser).toBe(true);
    expect(collectAllText(tree.root)).toContain('Free demo for 15 min');

    await act(async () => {
      await wellnessState.cancelBooking('RP-480099');
    });
    expect(mockWellnessApi.cancelWellnessBooking).toHaveBeenCalledWith('RP-480099');
    expect(wellnessState.refunds[0].id).toBe('RF-200010');
  });

  it('allows a first-time user to book the free 15-min intro session from Home -> BookSession -> ReviewAndPay', async () => {
    const tree = renderWithProvider(
      <React.Fragment>
        <WellnessHomeScreen
          navigation={mockNavigation as any}
          route={{ key: 'WellnessHome', name: 'WellnessHome' }}
        />
        <BookSessionScreen
          navigation={mockNavigation as any}
          route={{ key: 'BookSession', name: 'BookSession' }}
        />
        <ReviewAndPayScreen
          navigation={mockNavigation as any}
          route={{ key: 'ReviewAndPay', name: 'ReviewAndPay' }}
        />
      </React.Fragment>,
    );

    const freeCard = tree.root.findByProps({
      accessibilityLabel: 'Free demo for 15 min',
    });
    act(() => {
      freeCard.props.onPress();
    });
    expect(wellnessState.draft.serviceId).toBe('free-intro-15');
    expect(collectAllText(tree.root)).toContain('Book free session');

    const consentCheckbox = findTouchableByText(
      tree.root,
      'I understand counsellors offer guidance, not decisions',
    );
    act(() => {
      consentCheckbox.props.onPress();
    });

    const freeConfirmBtn = tree.root.findByProps({
      accessibilityLabel: 'Book free session',
    });
    await act(async () => {
      await freeConfirmBtn.props.onPress();
    });

    expect(wellnessState.isFirstTimeUser).toBe(false);
    expect(wellnessState.upcomingBookings[0].amountPaid).toBe(0);
    expect(mockNavigation.replace).toHaveBeenCalledWith(
      'BookingConfirmed',
      expect.objectContaining({ bookingId: expect.stringMatching(/^RP-/) }),
    );
  });
});
