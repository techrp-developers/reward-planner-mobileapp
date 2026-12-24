import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from '../../../common/components/AppGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Circle } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HealthStackParamList } from '../../navigation/types';
import { useAuth } from '../../../common/auth/context/AuthContext';
import { fetchUserInfo } from '../../../common/auth/api/AuthAPI';
import { fetchWalletBalance } from '../../../ecommerce/api/WalleteAPI';
import { getNotificationBadge } from '../../../dashboard/notification/NotificationAPI';
import { fetchTodaySummary } from '../../../step_counter/api/DashboardAPI';
import { useStepTracker } from '../../../step_counter/component/StepCode/useStepTracker';
import HealthBottomTabs, {
  HEALTH_TAB_BAR_HEIGHT,
  type HealthTabKey,
} from '../HealthBottomTabs';
import ServiceTwoToneIcon, {
  type HealthServiceIconId,
} from '../home/ServiceTwoToneIcon';

// Header & Homescreen Specific SVGs
import WalletSvg from '../../../../assets/homepage/navwallet.svg';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;

const DEFAULT_STEP_GOAL = 8000;
const STEP_RING_SIZE = 100;
const STEP_RING_STROKE = 10;
const STEP_RING_RADIUS = (STEP_RING_SIZE - STEP_RING_STROKE) / 2;
const STEP_RING_CIRCUMFERENCE = 2 * Math.PI * STEP_RING_RADIUS;

interface ServiceTile {
  id: HealthServiceIconId;
  label: string;
  onPress: () => void;
}

interface AdOfferCardItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  colors: [string, string, string];
  iconName: string;
  onPress: () => void;
}

type ExpertCategory = 'All' | 'Nutrition' | 'Mind' | 'Physio' | 'Fitness';

const EXPERT_CATEGORIES: ExpertCategory[] = [
  'All',
  'Nutrition',
  'Mind',
  'Physio',
  'Fitness',
];

interface ExpertCardItem {
  id: string;
  initials: string;
  name: string;
  roleSubtitle: string;
  specialty: string;
  category: Exclude<ExpertCategory, 'All'>;
  rating: string;
  timeSlot: string;
}

interface GlanceTile {
  id: string;
  title: string;
  subtitle: string;
  iconName: string;
  iconColor: string;
  bgColor: string;
  onPress: () => void;
}

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { totalSteps } = useStepTracker();
  const scrollViewRef = useRef<ScrollView>(null);

  const [customerFirstName, setCustomerFirstName] = useState('Devashish');
  const [walletBalance, setWalletBalance] = useState('₹6,549');
  const [hasUnreadNotification, setHasUnreadNotification] = useState(true);
  const [dailyStepGoal, setDailyStepGoal] = useState(DEFAULT_STEP_GOAL);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);
  const [selectedExpertCategory, setSelectedExpertCategory] =
    useState<ExpertCategory>('All');

  const timeGreeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadUserData() {
      if (!isAuthenticated) return;
      try {
        const userInfo = await fetchUserInfo();
        if (userInfo && isMounted) {
          const rawFirst =
            userInfo.first_name?.trim() ||
            (userInfo.name || '').trim().split(/\s+/)[0] ||
            '';
          if (rawFirst) {
            setCustomerFirstName(rawFirst);
          }
        }
      } catch {
        // Fallback to initial header state
      }

      try {
        const balanceData = await fetchWalletBalance();
        if (
          balanceData?.data &&
          typeof balanceData.data.balance === 'number' &&
          isMounted
        ) {
          setWalletBalance(`₹${balanceData.data.balance.toLocaleString('en-IN')}`);
        }
      } catch {
        // Fallback to initial balance
      }

      try {
        const badge = await getNotificationBadge();
        if (badge && typeof badge.count === 'number' && isMounted) {
          setHasUnreadNotification(badge.count > 0);
        }
      } catch {
        // Fallback to initial indicator
      }

      try {
        const summaryRes = await fetchTodaySummary();
        if (
          summaryRes?.success &&
          summaryRes.data &&
          summaryRes.data.goal_steps > 0 &&
          isMounted
        ) {
          setDailyStepGoal(summaryRes.data.goal_steps);
        }
      } catch {
        // Fallback to default step goal
      }
    }
    loadUserData();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const screenWidth = Dimensions.get('window').width;
  const horizontalPadding = 16;
  const availableWidth = screenWidth - horizontalPadding * 2;
  const carouselCardGap = 12;
  const serviceCardWidth = Math.floor((availableWidth - 20) / 3);
  const glanceCardWidth = Math.floor((availableWidth - 12) / 2);

  const dailySteps = Math.max(0, totalSteps || 0);
  const stepGoalPercent =
    dailyStepGoal > 0
      ? Math.min(100, Math.round((dailySteps / dailyStepGoal) * 100))
      : 0;
  const stepProgressFraction =
    dailyStepGoal > 0 ? Math.min(1, Math.max(0, dailySteps / dailyStepGoal)) : 0;
  const caloriesBurned = Math.max(0, Math.round(dailySteps * 0.04));
  const distanceKm = Math.max(0, dailySteps * 0.00074).toFixed(1);
  const activeMinutes = Math.max(0, Math.round(dailySteps / 115));

  const handleOpenStepTracker = useCallback(() => {
    const parentNav = (navigation as any).getParent?.() ?? navigation;
    parentNav.navigate('RewardStack', { screen: 'StepsTrackerScreen' });
  }, [navigation]);

  const handleOpenWeeklyReport = useCallback(() => {
    const parentNav = (navigation as any).getParent?.() ?? navigation;
    parentNav.navigate('RewardStack', { screen: 'PlanProcess' });
  }, [navigation]);

  const adOfferCards: AdOfferCardItem[] = useMemo(
    () => [
      {
        id: 'ad-fullbody',
        badge: 'SPECIAL OFFER',
        title: '50% OFF Full Body Checkup',
        subtitle: '80+ vital tests • Free home pickup + earn 250 RP Coins',
        ctaLabel: 'Book Checkup',
        colors: ['#E0F7FA', '#B2EBF2', '#80DEEA'],
        iconName: 'flask-outline',
        onPress: () => navigation.navigate('FullBodyScreen'),
      },
      {
        id: 'ad-consult',
        badge: 'INSTANT CARE',
        title: 'Free 1st Video Consultation',
        subtitle: 'Talk to verified MD physicians & specialists in 15 mins',
        ctaLabel: 'Consult Doctor',
        colors: ['#CCFBF1', '#99F6E4', '#5EEAD4'],
        iconName: 'stethoscope',
        onPress: () => navigation.navigate('ProvidersScreen'),
      },
      {
        id: 'ad-wellness',
        badge: 'RP WELLNESS PASS',
        title: '30% OFF Partner Gyms & Yoga',
        subtitle: 'Access top fitness studios & guided wellness programs',
        ctaLabel: 'Explore Plans',
        colors: ['#E0F2FE', '#BAE6FD', '#7DD3FC'],
        iconName: 'dumbbell',
        onPress: () => navigation.navigate('LabSectionScreen'),
      },
    ],
    [navigation],
  );

  const services: ServiceTile[] = useMemo(() => {
    const openComingSoon = () => navigation.navigate('ComingSoonScreen');
    return [
      {
        id: 'labs',
        label: 'Labs',
        onPress: () => navigation.navigate('LabSectionScreen'),
      },
      {
        id: 'gym',
        label: 'Gym',
        onPress: openComingSoon,
      },
      {
        id: 'wellness',
        label: 'Wellness',
        onPress: openComingSoon,
      },
      {
        id: 'consultancy',
        label: 'Consultancy',
        onPress: openComingSoon,
      },
      {
        id: 'insurance',
        label: 'Insurance',
        onPress: openComingSoon,
      },
      {
        id: 'more',
        label: 'More',
        onPress: openComingSoon,
      },
    ];
  }, [navigation]);

  const experts: ExpertCardItem[] = useMemo(
    () => [
      {
        id: 'exp-priya',
        initials: 'PS',
        name: 'Priya Sharma',
        roleSubtitle: 'Nutritionist · Diet plans',
        specialty: 'Nutritionist',
        category: 'Nutrition',
        rating: '4.9',
        timeSlot: '9:00 am - 6:00 pm',
      },
      {
        id: 'exp-rohan',
        initials: 'RK',
        name: 'Rohan Kapoor',
        roleSubtitle: 'Mental wellness coach',
        specialty: 'Mental Wellness Coach',
        category: 'Mind',
        rating: '4.8',
        timeSlot: '10:00 am - 7:00 pm',
      },
      {
        id: 'exp-neha',
        initials: 'NM',
        name: 'Neha Menon',
        roleSubtitle: 'Physiotherapist · Back & joints',
        specialty: 'Physiotherapist',
        category: 'Physio',
        rating: '4.9',
        timeSlot: '8:30 am - 5:30 pm',
      },
      {
        id: 'exp-vikram',
        initials: 'VJ',
        name: 'Vikram Joshi',
        roleSubtitle: 'Fitness trainer · Strength & HIIT',
        specialty: 'Fitness Trainer',
        category: 'Fitness',
        rating: '4.8',
        timeSlot: '6:00 am - 12:00 pm',
      },
    ],
    [],
  );

  const healthGlanceCards: GlanceTile[] = useMemo(
    () => [
      {
        id: 'appointments',
        title: 'My Appointments',
        subtitle: 'Manage your booking',
        iconName: 'calendar-check-outline',
        iconColor: '#2563EB',
        bgColor: '#DCE8FC',
        onPress: () => navigation.navigate('AppointmentsScreen'),
      },
      {
        id: 'reports',
        title: 'Medical Reports',
        subtitle: 'Access your test results',
        iconName: 'file-document-outline',
        iconColor: '#15803D',
        bgColor: '#D6EEE4',
        onPress: () => navigation.navigate('LabSectionScreen'),
      },
      {
        id: 'prescription',
        title: 'Prescription',
        subtitle: 'View your prescription',
        iconName: 'medical-bag',
        iconColor: '#B45309',
        bgColor: '#FCF0E1',
        onPress: () => navigation.navigate('UploadPrescription'),
      },
      {
        id: 'records',
        title: 'Health Records',
        subtitle: 'Manage your health history',
        iconName: 'heart-pulse',
        iconColor: '#1D4ED8',
        bgColor: '#B6D5FA',
        onPress: () => navigation.navigate('LabTestsPackagesScreen'),
      },
    ],
    [navigation],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredExperts = useMemo(() => {
    let list =
      selectedExpertCategory === 'All'
        ? experts.slice(0, 3)
        : experts.filter(exp => exp.category === selectedExpertCategory);
    if (normalizedQuery) {
      list = experts.filter(
        exp =>
          exp.name.toLowerCase().includes(normalizedQuery) ||
          exp.roleSubtitle.toLowerCase().includes(normalizedQuery) ||
          exp.category.toLowerCase().includes(normalizedQuery),
      );
    }
    return list;
  }, [experts, selectedExpertCategory, normalizedQuery]);

  const handleCarouselScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const stepWidth = availableWidth + carouselCardGap;
      const idx = Math.round(offsetX / stepWidth);
      const maxIndex = adOfferCards.length; // 0 = step counter, 1..N = ads
      setActiveCarouselIndex(Math.max(0, Math.min(idx, maxIndex)));
    },
    [availableWidth, carouselCardGap, adOfferCards.length],
  );

  const handleBottomTabPress = useCallback(
    (tab: HealthTabKey) => {
      if (tab === 'Home') {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      } else if (tab === 'Appointments') {
        navigation.navigate('AppointmentsScreen');
      } else if (tab === 'Reports') {
        navigation.navigate('LabSectionScreen');
      } else if (tab === 'Profile') {
        const parentNav = (navigation as any).getParent?.() ?? navigation;
        parentNav.navigate('Profile', { context: 'dashboard' });
      }
    },
    [navigation],
  );

  const handleGoToAppHome = useCallback(() => {
    const parentNav = (navigation as any).getParent?.() ?? navigation;
    parentNav.navigate('Dashboard');
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom:
              HEALTH_TAB_BAR_HEIGHT + Math.max(insets.bottom, 8) + 32,
          },
        ]}
      >
        {/* TOP HEADER: TIME GREETING + FIRST NAME ONLY */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.backHomeBtn}
            onPress={handleGoToAppHome}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={24}
              color="#111827"
            />
          </TouchableOpacity>

          <View style={styles.headerLeft}>
            <Text style={styles.greetingSub}>{timeGreeting},</Text>
            <Text style={styles.greetingName} numberOfLines={1}>
              {customerFirstName}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.bellCircleBtn}
              onPress={() => (navigation as any).navigate('Notification')}
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={22}
                color="#111827"
              />
              {hasUnreadNotification && <View style={styles.notificationDot} />}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.walletColBtn}
              onPress={() => (navigation as any).navigate('WalletHistory')}
            >
              <WalletSvg width={24} height={24} />
              <Text style={styles.walletAmountText} numberOfLines={1}>
                {walletBalance}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* SEARCH DOCTORS BAR */}
        <View style={[styles.searchPill, styles.searchPillSpacer]}>
          <MaterialCommunityIcons
            name="magnify"
            size={21}
            color="#374151"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search doctors"
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="close-circle"
                size={18}
                color="#9CA3AF"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* SCROLLABLE FULL-WIDTH STEP COUNTER + AD/OFFER CARDS CAROUSEL */}
        <View style={styles.heroCarouselSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={availableWidth + carouselCardGap}
            decelerationRate="fast"
            disableIntervalMomentum
            onMomentumScrollEnd={handleCarouselScrollEnd}
            style={styles.heroCarouselScroll}
            contentContainerStyle={styles.heroCarouselContent}
          >
            {/* CARD 1: STEP COUNTER CARD */}
            <View style={[styles.stepHeroCard, { width: availableWidth }]}>
              <View style={styles.stepTopRow}>
                <View style={styles.stepLeftHalf}>
                  <View style={styles.stepRingWrap}>
                    <Svg width={STEP_RING_SIZE} height={STEP_RING_SIZE}>
                      <Circle
                        cx={STEP_RING_SIZE / 2}
                        cy={STEP_RING_SIZE / 2}
                        r={STEP_RING_RADIUS}
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.65)"
                        strokeWidth={STEP_RING_STROKE}
                      />
                      {stepProgressFraction > 0 && (
                        <Circle
                          cx={STEP_RING_SIZE / 2}
                          cy={STEP_RING_SIZE / 2}
                          r={STEP_RING_RADIUS}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={STEP_RING_STROKE}
                          strokeDasharray={`${STEP_RING_CIRCUMFERENCE}`}
                          strokeDashoffset={
                            STEP_RING_CIRCUMFERENCE * (1 - stepProgressFraction)
                          }
                          strokeLinecap="round"
                          rotation="-90"
                          origin={`${STEP_RING_SIZE / 2}, ${STEP_RING_SIZE / 2}`}
                        />
                      )}
                    </Svg>
                    <View style={styles.stepRingCenter}>
                      <Text style={styles.stepRingPercentText}>
                        {stepGoalPercent}%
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
                      style={styles.stepBigValue}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {dailySteps.toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.stepUnitLabel}> steps</Text>
                  </View>
                  <Text style={styles.stepMetaLine} numberOfLines={1}>
                    Goal {dailyStepGoal.toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>

              <View style={styles.stepMetricsRow}>
                <View style={styles.stepMetricItem}>
                  <MaterialCommunityIcons
                    name="fire"
                    size={18}
                    color="#EA580C"
                  />
                  <Text style={styles.stepMetricText} numberOfLines={1}>
                    {caloriesBurned} kcal
                  </Text>
                </View>

                <View style={styles.stepMetricItem}>
                  <MaterialCommunityIcons
                    name="map-marker-distance"
                    size={18}
                    color="#0F766E"
                  />
                  <Text style={styles.stepMetricText} numberOfLines={1}>
                    {distanceKm} km
                  </Text>
                </View>

                <View style={styles.stepMetricItem}>
                  <MaterialCommunityIcons
                    name="timer-outline"
                    size={18}
                    color="#2563EB"
                  />
                  <Text style={styles.stepMetricText} numberOfLines={1}>
                    {activeMinutes} active min
                  </Text>
                </View>
              </View>

              <View style={styles.stepButtonsRow}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.stepActionBtn}
                  onPress={handleOpenStepTracker}
                >
                  <Text style={styles.stepActionBtnText}>Start walk</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.stepActionBtn}
                  onPress={handleOpenWeeklyReport}
                >
                  <Text style={styles.stepActionBtnText}>Weekly report</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* CARDS 2-4: SCROLLABLE HEALTH ADS & OFFER CARDS */}
            {adOfferCards.map(ad => (
              <TouchableOpacity
                key={ad.id}
                activeOpacity={0.92}
                onPress={ad.onPress}
                style={{ width: availableWidth }}
              >
                <LinearGradient
                  colors={ad.colors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.adOfferCard}
                >
                  <View style={styles.adOfferTopRow}>
                    <View style={styles.adOfferBadgePill}>
                      <Text style={styles.adOfferBadgeText}>{ad.badge}</Text>
                    </View>
                    <View style={styles.adOfferIconCircle}>
                      <MaterialCommunityIcons
                        name={ad.iconName as any}
                        size={20}
                        color="#006064"
                      />
                    </View>
                  </View>

                  <Text style={styles.adOfferTitle} numberOfLines={2}>
                    {ad.title}
                  </Text>
                  <Text style={styles.adOfferSubtitle} numberOfLines={2}>
                    {ad.subtitle}
                  </Text>

                  <View style={styles.adOfferFooter}>
                    <View style={styles.adOfferCtaPill}>
                      <Text style={styles.adOfferCtaText}>{ad.ctaLabel}</Text>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={16}
                        color="#FFFFFF"
                      />
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Carousel Indicator Dots */}
          <View style={styles.carouselDotsRow}>
            {[0, ...adOfferCards.map((_, i) => i + 1)].map(dotIndex => (
              <View
                key={dotIndex}
                style={[
                  styles.carouselDot,
                  activeCarouselIndex === dotIndex && styles.carouselDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* OUR SERVICES: Labs | Gym | Wellness | Consultancy | Insurance (3 per row, icon-based) */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Our Services</Text>
          <View style={styles.servicesGrid}>
            {services.map(service => (
              <TouchableOpacity
                key={service.id}
                activeOpacity={0.82}
                style={[styles.serviceIconTile, { width: serviceCardWidth }]}
                onPress={service.onPress}
              >
                <View style={styles.serviceIconWrap}>
                  <ServiceTwoToneIcon id={service.id} boxSize={56} iconSize={28} />
                </View>
                <Text style={styles.serviceIconLabel} numberOfLines={1}>
                  {service.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* TALK TO AN EXPERT */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Talk to an expert</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate('ProvidersScreen')}
            >
              <Text style={styles.allExpertsLink}>All experts</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.expertsFilterRow}>
            {EXPERT_CATEGORIES.map(category => {
              const isSelected = selectedExpertCategory === category;
              return (
                <TouchableOpacity
                  key={category}
                  activeOpacity={0.82}
                  style={[
                    styles.expertFilterChip,
                    isSelected && styles.expertFilterChipActive,
                  ]}
                  onPress={() => setSelectedExpertCategory(category)}
                >
                  <Text
                    style={[
                      styles.expertFilterChipText,
                      isSelected && styles.expertFilterChipTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.expertsList}>
            {filteredExperts.map(expert => (
              <View key={expert.id} style={styles.expertCard}>
                <View style={styles.expertAvatarCircle}>
                  <Text style={styles.expertAvatarInitials}>
                    {expert.initials}
                  </Text>
                </View>

                <View style={styles.expertInfoCol}>
                  <Text style={styles.expertName} numberOfLines={1}>
                    {expert.name}
                  </Text>
                  <Text style={styles.expertRoleSubtitle} numberOfLines={2}>
                    {expert.roleSubtitle}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.82}
                  style={styles.expertBookBtn}
                  onPress={() =>
                    navigation.navigate('DoctorDetailsScreen', {
                      doctor: {
                        name: expert.name,
                        specialty: expert.specialty,
                        timeSlot: expert.timeSlot,
                        rating: expert.rating,
                        avatarType: 'priya',
                      },
                    })
                  }
                >
                  <Text style={styles.expertBookBtnText}>Book</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        {/* YOUR HEALTH AT A GLANCE */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Your Health at a Glance</Text>
          <Text style={styles.sectionSubheading}>
            Manage your health, all in one place.
          </Text>

          <View style={styles.glanceGrid}>
            {healthGlanceCards.map(card => (
              <TouchableOpacity
                key={card.id}
                activeOpacity={0.85}
                style={[
                  styles.glanceCard,
                  { width: glanceCardWidth, backgroundColor: card.bgColor },
                ]}
                onPress={card.onPress}
              >
                <MaterialCommunityIcons
                  name={card.iconName as any}
                  size={20}
                  color={card.iconColor}
                  style={styles.glanceIcon}
                />
                <Text style={styles.glanceTitle}>{card.title}</Text>
                <Text style={styles.glanceSubtitle}>{card.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* GYM NEAR YOU */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Gym near you</Text>

          <View style={styles.gymCard}>
            <View style={styles.gymTopRow}>
              <Text style={styles.gymNameText} numberOfLines={1}>
                PulseFit Gym &amp; Studio
              </Text>
              <View style={styles.gymOpenBadge}>
                <Text style={styles.gymOpenBadgeText}>Open now</Text>
              </View>
            </View>

            <Text style={styles.gymLocationText}>
              Koregaon Park · 1.2 km away
            </Text>
            <Text style={styles.gymNextClassText}>
              Next class: HIIT · 6:00 PM · 8 spots left
            </Text>

            <View style={styles.gymButtonsRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.gymCheckInBtn}
                onPress={() =>
                  Alert.alert(
                    'Gym Check-in',
                    'You are checked in at PulseFit Gym & Studio!',
                  )
                }
              >
                <Text style={styles.gymCheckInBtnText}>Check in</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.gymViewPlansBtn}
                onPress={() => navigation.navigate('ComingSoonScreen')}
              >
                <Text style={styles.gymViewPlansBtnText}>View plans</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <HealthBottomTabs
        activeTabKey="Home"
        onTabPress={handleBottomTabPress}
        onCenterPress={handleGoToAppHome}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },

  /* HEADER */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  backHomeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
    justifyContent: 'center',
  },
  greetingSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 16,
  },
  greetingName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  bellCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 7.5,
    height: 7.5,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  walletColBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
  },
  walletAmountText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },

  /* SEARCH BAR */
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  searchPillSpacer: {
    marginTop: 14,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#111827',
    paddingVertical: 0,
  },

  /* SCROLLABLE STEP COUNTER + ADS CAROUSEL */
  heroCarouselSection: {
    marginTop: 18,
  },
  heroCarouselScroll: {
    marginHorizontal: -16,
  },
  heroCarouselContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  stepHeroCard: {
    backgroundColor: '#80DEEA',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 18,
    minHeight: 214,
    justifyContent: 'space-between',
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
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
    color: '#042F2E',
    lineHeight: 28,
  },
  stepRingSubText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#042F2E',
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
    color: '#042F2E',
  },
  stepCountLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 3,
  },
  stepBigValue: {
    fontSize: 34,
    fontWeight: '800',
    color: '#042F2E',
    letterSpacing: -0.6,
    lineHeight: 38,
    flexShrink: 1,
  },
  stepUnitLabel: {
    fontSize: 17,
    fontWeight: '500',
    color: '#042F2E',
  },
  stepMetaLine: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#042F2E',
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
    color: '#042F2E',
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
    backgroundColor: '#00838F',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#006064',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  stepActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* SCROLLABLE AD & OFFER CARDS */
  adOfferCard: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 16,
    minHeight: 208,
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
  adOfferTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adOfferBadgePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  adOfferBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#006064',
    letterSpacing: 0.6,
  },
  adOfferIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adOfferTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#042F2E',
    lineHeight: 25,
    marginTop: 8,
  },
  adOfferSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#0F766E',
    lineHeight: 18,
    marginTop: 4,
  },
  adOfferFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  adOfferCtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#00838F',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: '#006064',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  adOfferCtaText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  carouselDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  carouselDotActive: {
    width: 18,
    backgroundColor: '#00838F',
  },

  /* SECTIONS */
  sectionBlock: {
    marginTop: 26,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
  sectionSubheading: {
    fontSize: 12.5,
    color: '#4B5563',
    marginTop: 2,
  },

  /* OUR SERVICES (3 per row, icon + label only, no background card) */
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 10,
    columnGap: 10,
    marginTop: 14,
  },
  serviceIconTile: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  serviceIconWrap: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  serviceIconLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
  },

  /* TALK TO AN EXPERT */
  allExpertsLink: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#00838F',
    textDecorationLine: 'underline',
  },
  expertsFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  expertFilterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  expertFilterChipActive: {
    backgroundColor: '#00838F',
    borderColor: '#00838F',
  },
  expertFilterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  expertFilterChipTextActive: {
    fontWeight: '600',
    color: '#FFFFFF',
  },
  expertsList: {
    marginTop: 14,
    gap: 10,
  },
  expertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  expertAvatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#DFE3FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expertAvatarInitials: {
    fontSize: 15,
    fontWeight: '700',
    color: '#312E81',
  },
  expertInfoCol: {
    flex: 1,
    marginLeft: 12,
    marginRight: 10,
  },
  expertName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  expertRoleSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#4B5563',
    marginTop: 2,
    lineHeight: 17,
  },
  expertBookBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00838F',
    backgroundColor: '#00838F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expertBookBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* YOUR HEALTH AT A GLANCE */
  glanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
  },
  glanceCard: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 112,
    justifyContent: 'flex-start',
  },
  glanceIcon: {
    marginBottom: 8,
  },
  glanceTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  glanceSubtitle: {
    fontSize: 12.5,
    color: '#4B5563',
    lineHeight: 17,
    marginTop: 3,
  },

  /* GYM NEAR YOU */
  gymCard: {
    marginTop: 12,
    backgroundColor: '#B2EBF2',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  gymTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  gymNameText: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: '700',
    color: '#111827',
  },
  gymOpenBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  gymOpenBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  gymLocationText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#0F766E',
    marginTop: 4,
  },
  gymNextClassText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#0F766E',
    marginTop: 10,
  },
  gymButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
  gymCheckInBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#00838F',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  gymCheckInBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  gymViewPlansBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#00838F',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gymViewPlansBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00838F',
  },
});
