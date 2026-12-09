import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Dimensions,
  Easing,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import type {
  FullBodyPackageRouteItem,
  HealthStackParamList,
} from '../../navigation/types';
import FullBodyImgSvg from '../../assets/homescreenimages/fullbodyimg.svg';
import BasicCheckupImgSvg from '../../assets/homescreenimages/basiccheckupimg.svg';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;
type DetailsRouteProp = RouteProp<HealthStackParamList, 'FullBodyDetailsScreen'>;

const DEFAULT_PACKAGE: FullBodyPackageRouteItem = {
  id: 'comprehensive',
  headerTitle: 'Comprehensive Full Body Checkup',
  title: 'Comprehensive Full Body Checkup',
  includedLabel: '80+ test included',
  containsLabel: 'Contains 21 tests',
  price: 2499,
  originalPrice: 2700,
  rpPrice: 250,
  discountBadge: '50%off',
  description:
    'A Complete Blood Count (CBC) is a routine blood test that measures red blood cells, white blood cells, haemoglobin, and platelets. It helps assess your overall health and detect conditions such as anaemia, infections, inflammation, and other blood-related disorders.',
  reasons: [
    'Monitor your overall health.',
    'Detect signs of anaemia and infections.',
    'Evaluate blood cell levels.',
    'Investigate symptoms such as fatigue, weakness, and fever.',
  ],
};

// ========================================================
// BOOKING SUCCESS CONFETTI ANIMATION
// ========================================================
const CONFETTI_PALETTE = [
  '#F5B400',
  '#F02090',
  '#0090F0',
  '#20C040',
  '#E01050',
  '#FBBF24',
  '#10B981',
  '#06B6D4',
  '#2563EB',
  '#FFFFFF',
];

const CONFETTI_SAMPLE_TS = [0, 0.06, 0.14, 0.25, 0.38, 0.52, 0.68, 0.84, 1.0];
const CONFETTI_DURATION_SEC = 3.6;
const CONFETTI_REPEAT_INTERVAL_MS = 2000;
const CONFETTI_PARTICLE_COUNT = 64;

interface ConfettiParticleSpec {
  id: number;
  width: number;
  height: number;
  borderRadius: number;
  color: string;
  isWhite: boolean;
  xRange: number[];
  yRange: number[];
  rotateRange: string[];
  flutterScaleYRange: number[];
  opacityInputRange: number[];
  opacityOutputRange: number[];
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function generateConfettiParticles(
  screenWidth: number,
  screenHeight: number,
): ConfettiParticleSpec[] {
  const dragX = 1.95;
  const dragY = 1.65;

  return Array.from({ length: CONFETTI_PARTICLE_COUNT }, (_, i) => {
    const originType =
      i < 12
        ? 'left-corner'
        : i < 24
          ? 'right-corner'
          : i < 40
            ? 'top'
            : 'bottom-up';

    let x0 = 0;
    let y0 = 0;
    let vx0 = 0;
    let vy0 = 0;
    let vTerm = randomBetween(
      Math.max(120, screenHeight * 0.16),
      Math.max(195, screenHeight * 0.26),
    );

    if (originType === 'left-corner') {
      x0 = randomBetween(-6, 22);
      y0 = randomBetween(8, 56);
      vx0 = randomBetween(115, 315);
      vy0 = randomBetween(-55, 95);
    } else if (originType === 'right-corner') {
      x0 = screenWidth - randomBetween(0, 24);
      y0 = randomBetween(8, 56);
      vx0 = -randomBetween(115, 315);
      vy0 = randomBetween(-55, 95);
    } else if (originType === 'top') {
      x0 = randomBetween(14, Math.max(40, screenWidth - 14));
      y0 = -randomBetween(8, 40);
      vx0 = randomBetween(-70, 70);
      vy0 = randomBetween(50, 200);
    } else {
      const bottomBucket = (i - 40) % 3;
      if (bottomBucket === 0) {
        x0 = randomBetween(10, screenWidth * 0.3);
        vx0 = randomBetween(35, 190);
      } else if (bottomBucket === 1) {
        x0 = randomBetween(screenWidth * 0.35, screenWidth * 0.65);
        vx0 = randomBetween(-145, 145);
      } else {
        x0 = randomBetween(screenWidth * 0.7, Math.max(40, screenWidth - 10));
        vx0 = -randomBetween(35, 190);
      }
      y0 = screenHeight - randomBetween(-8, 28);
      vy0 = -randomBetween(screenHeight * 1.25, screenHeight * 1.78);
      vTerm = randomBetween(95, 140);
    }

    const shapeRoll = i % 3;
    const width =
      shapeRoll === 0
        ? randomBetween(8, 11)
        : shapeRoll === 1
          ? randomBetween(5.5, 7.5)
          : randomBetween(3.8, 4.8);
    const height =
      shapeRoll === 0
        ? randomBetween(4.5, 6.5)
        : shapeRoll === 1
          ? width
          : randomBetween(13, 19);
    const borderRadius = shapeRoll === 1 ? 1.5 : 1.8;

    const color = CONFETTI_PALETTE[i % CONFETTI_PALETTE.length];
    const isWhite = color === '#FFFFFF';

    const swayAmp = randomBetween(10, 26);
    const swayFreq = randomBetween(2.2, 4.3);
    const swayPhase = randomBetween(0, Math.PI * 2);

    const initialRotate = randomBetween(0, 360);
    const spinSpeed = (Math.random() > 0.5 ? 1 : -1) * randomBetween(150, 360);
    const flutterFreq = randomBetween(3.4, 7.2);
    const flutterPhase = randomBetween(0, Math.PI * 2);

    const xRange: number[] = [];
    const yRange: number[] = [];
    const rotateRange: string[] = [];
    const flutterScaleYRange: number[] = [];

    for (const u of CONFETTI_SAMPLE_TS) {
      const t = u * CONFETTI_DURATION_SEC;
      const x =
        x0 +
        (vx0 / dragX) * (1 - Math.exp(-dragX * t)) +
        swayAmp * Math.sin(swayFreq * t + swayPhase);
      const y =
        originType === 'bottom-up'
          ? y0 +
            (vy0 / dragY) * (1 - Math.exp(-dragY * t)) +
            vTerm * (t - (1 - Math.exp(-dragY * t)) / dragY)
          : y0 +
            (vy0 / dragY) * (1 - Math.exp(-dragY * t)) +
            vTerm * t * (1 - 0.35 * Math.exp(-2.1 * t));
      xRange.push(Math.round(x * 10) / 10);
      yRange.push(Math.round(y * 10) / 10);
      rotateRange.push(`${Math.round(initialRotate + spinSpeed * t)}deg`);
      flutterScaleYRange.push(
        Math.round(Math.cos(flutterFreq * t + flutterPhase) * 100) / 100,
      );
    }

    const fadeStart = randomBetween(0.4, 0.74);
    const fadeEnd = Math.min(0.99, fadeStart + randomBetween(0.22, 0.32));
    const peakOpacity = isWhite ? 0.96 : randomBetween(0.86, 0.98);

    return {
      id: i,
      width,
      height,
      borderRadius,
      color,
      isWhite,
      xRange,
      yRange,
      rotateRange,
      flutterScaleYRange,
      opacityInputRange: [0, 0.04, fadeStart, fadeEnd, 1],
      opacityOutputRange: [0, peakOpacity, peakOpacity, 0, 0],
    };
  });
}

function ConfettiPiece({
  particle,
  progress,
}: {
  particle: ConfettiParticleSpec;
  progress: Animated.Value;
  key?: React.Key;
}) {
  const translateX = progress.interpolate({
    inputRange: CONFETTI_SAMPLE_TS,
    outputRange: particle.xRange,
  });

  const translateY = progress.interpolate({
    inputRange: CONFETTI_SAMPLE_TS,
    outputRange: particle.yRange,
  });

  const rotate = progress.interpolate({
    inputRange: CONFETTI_SAMPLE_TS,
    outputRange: particle.rotateRange,
  });

  const scaleY = progress.interpolate({
    inputRange: CONFETTI_SAMPLE_TS,
    outputRange: particle.flutterScaleYRange,
  });

  const opacity = progress.interpolate({
    inputRange: particle.opacityInputRange,
    outputRange: particle.opacityOutputRange,
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: particle.width,
        height: particle.height,
        borderRadius: particle.borderRadius,
        backgroundColor: particle.color,
        borderWidth: particle.isWhite ? 0.65 : 0,
        borderColor: particle.isWhite
          ? 'rgba(148, 163, 184, 0.45)'
          : 'transparent',
        opacity,
        transform: [{ translateX }, { translateY }, { rotate }, { scaleY }],
      }}
    />
  );
}

function ConfettiWave({
  waveId,
  screenWidth,
  screenHeight,
  onComplete,
}: {
  waveId: number;
  screenWidth: number;
  screenHeight: number;
  onComplete: (id: number) => void;
  key?: React.Key;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  const particles = useMemo(
    () => generateConfettiParticles(screenWidth, screenHeight),
    [waveId, screenWidth, screenHeight],
  );

  useEffect(() => {
    progress.setValue(0);

    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: CONFETTI_DURATION_SEC * 1000,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    anim.start(({ finished }) => {
      if (finished) {
        onComplete(waveId);
      }
    });

    return () => {
      anim.stop();
    };
  }, [waveId, progress, onComplete]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {particles.map(particle => (
        <ConfettiPiece
          key={`${waveId}-${particle.id}`}
          particle={particle}
          progress={progress}
        />
      ))}
    </View>
  );
}

function BookingConfettiOverlay({
  active,
  reduceMotion,
  runId,
  screenWidth,
  screenHeight,
}: {
  active: boolean;
  reduceMotion: boolean;
  runId: number;
  screenWidth: number;
  screenHeight: number;
}) {
  const [waveIds, setWaveIds] = useState<number[]>([]);
  const nextWaveRef = useRef(1);

  const handleWaveComplete = useCallback((completedId: number) => {
    setWaveIds(prev => prev.filter(id => id !== completedId));
  }, []);

  useEffect(() => {
    if (!active || reduceMotion) {
      setWaveIds([]);
      return;
    }

    const firstId = nextWaveRef.current++;
    setWaveIds([firstId]);

    const intervalId = setInterval(() => {
      const id = nextWaveRef.current++;
      setWaveIds(prev => [...prev.slice(-2), id]);
    }, CONFETTI_REPEAT_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
      setWaveIds([]);
    };
  }, [active, reduceMotion, runId]);

  if (!active || reduceMotion || waveIds.length === 0) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.confettiBackgroundLayer}>
      {waveIds.map(waveId => (
        <ConfettiWave
          key={waveId}
          waveId={waveId}
          screenWidth={screenWidth}
          screenHeight={screenHeight}
          onComplete={handleWaveComplete}
        />
      ))}
    </View>
  );
}

export default function FullBodyDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<DetailsRouteProp>();
  const insets = useSafeAreaInsets();
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  const pkg = route.params?.pkg ?? DEFAULT_PACKAGE;
  const isComprehensive = pkg.id === 'comprehensive';

  const [isFavorite, setIsFavorite] = useState(false);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [isReduceMotionEnabled, setIsReduceMotionEnabled] = useState(false);

  // Booking Flow State (Step 1 -> Step 2 -> Step 3 -> Step 4 Confetti Confirmed)
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3 | null>(null);
  const [personCount, setPersonCount] = useState<number>(0);
  const [selectedAddress, setSelectedAddress] = useState('Pune, India');
  const [selectedDate, setSelectedDate] = useState('28 Nov 2026');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('08:30 AM');
  const [useRpPoints, setUseRpPoints] = useState(false);
  const [isConfirmedScreenVisible, setIsConfirmedScreenVisible] = useState(false);
  const [confettiRunId, setConfettiRunId] = useState(0);
  const [confirmedBookingData, setConfirmedBookingData] = useState<{
    persons: number;
    date: string;
    time: string;
    address: string;
    total: number;
  } | null>(null);

  const checkScaleAnim = useRef(new Animated.Value(0.6)).current;
  const checkOpacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (isMounted) setIsReduceMotionEnabled(Boolean(enabled));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => {
        setIsReduceMotionEnabled(Boolean(enabled));
      },
    );
    return () => {
      isMounted = false;
      sub?.remove();
    };
  }, []);

  useEffect(() => {
    if (!isConfirmedScreenVisible) {
      checkScaleAnim.setValue(0.6);
      checkOpacityAnim.setValue(0);
      return;
    }

    setConfettiRunId(prev => prev + 1);

    if (isReduceMotionEnabled) {
      checkScaleAnim.setValue(1);
      checkOpacityAnim.setValue(1);
      return;
    }

    checkScaleAnim.setValue(0.6);
    checkOpacityAnim.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(checkScaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(checkOpacityAnim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [
    isConfirmedScreenVisible,
    isReduceMotionEnabled,
    checkScaleAnim,
    checkOpacityAnim,
  ]);

  const handleAddToCart = useCallback(() => {
    setIsAddedToCart(true);
    Alert.alert('Added to Cart', `${pkg.title} added to your cart.`);
  }, [pkg.title]);

  const handleShare = useCallback(() => {
    Alert.alert('Share Package', `Share ${pkg.title} with friends and family.`);
  }, [pkg.title]);

  const handleOpenBookingFlow = useCallback(() => {
    setPersonCount(0);
    setUseRpPoints(false);
    setBookingStep(1);
  }, []);

  const handleCloseBookingModal = useCallback(() => {
    setBookingStep(null);
  }, []);

  const handleToggleAddress = useCallback(() => {
    setSelectedAddress(prev =>
      prev === 'Pune, India' ? 'Mumbai, Maharashtra' : 'Pune, India',
    );
  }, []);

  const handleToggleDate = useCallback(() => {
    setSelectedDate(prev =>
      prev === '28 Nov 2026' ? '29 Nov 2026' : '28 Nov 2026',
    );
  }, []);

  const handleToggleTimeSlot = useCallback(() => {
    setSelectedTimeSlot(prev =>
      prev === '08:30 AM'
        ? '10:00 AM'
        : prev === '10:00 AM'
          ? '02:00 PM'
          : '08:30 AM',
    );
  }, []);

  const effectivePersons = personCount === 0 ? 1 : personCount;
  const rpSubtotal = pkg.rpPrice * effectivePersons;
  const originalSubtotal = pkg.originalPrice * effectivePersons;
  const basePayable = pkg.price * effectivePersons;
  const totalPayable = useRpPoints
    ? Math.max(0, basePayable - 139)
    : basePayable;

  const handleConfirmPay = useCallback(() => {
    setConfirmedBookingData({
      persons: effectivePersons,
      date: selectedDate,
      time: selectedTimeSlot,
      address: selectedAddress,
      total: totalPayable,
    });
    setBookingStep(null);
    setIsConfirmedScreenVisible(true);
  }, [
    effectivePersons,
    selectedDate,
    selectedTimeSlot,
    selectedAddress,
    totalPayable,
  ]);

  const renderPackageArtwork = useCallback(
    (width: string | number = '100%', height: string | number = '100%') =>
      isComprehensive ? (
        <FullBodyImgSvg
          width={width}
          height={height}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        <BasicCheckupImgSvg
          width={width}
          height={height}
          preserveAspectRatio="xMidYMid meet"
        />
      ),
    [isComprehensive],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.78}
          style={styles.backCircleBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={24} color="#1E293B" />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {pkg.headerTitle}
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
      >
        {/* Top Package Illustration Banner */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: isComprehensive ? '#A9A1F9' : '#B3E9ED' },
          ]}
        >
          <View style={styles.heroArtworkInner}>
            {renderPackageArtwork('100%', '100%')}
          </View>
        </View>

        {/* Title + Action Icons */}
        <View style={styles.titleRow}>
          <View style={styles.titleCol}>
            <Text style={styles.packageTitle}>{pkg.title}</Text>
            <Text style={styles.containsText}>{pkg.containsLabel}</Text>
          </View>

          <View style={styles.circleActionsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.circleActionBtn}
              onPress={() => setIsFavorite(prev => !prev)}
            >
              <MaterialCommunityIcons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={19}
                color={isFavorite ? '#EF4444' : '#374151'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.circleActionBtn}
              onPress={handleShare}
            >
              <MaterialCommunityIcons
                name="share-variant"
                size={19}
                color="#374151"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Price Row */}
        <View style={styles.priceRow}>
          <Text style={styles.priceBold}>₹{pkg.price}</Text>
          <Text style={styles.priceOriginal}>₹{pkg.originalPrice}</Text>
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>{pkg.discountBadge}</Text>
          </View>
        </View>

        {/* Add to Cart Button */}
        <TouchableOpacity
          activeOpacity={0.86}
          style={styles.addToCartBtn}
          onPress={handleAddToCart}
        >
          <MaterialCommunityIcons
            name={isAddedToCart ? 'check-circle' : 'cart-outline'}
            size={20}
            color={isAddedToCart ? '#257DF4' : '#111827'}
          />
          <Text style={styles.addToCartText}>
            {isAddedToCart ? 'Added to Cart' : 'Add to Cart'}
          </Text>
        </TouchableOpacity>

        {/* 2-Column RP Price & Book Now Row */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.rpPriceBox}
            onPress={handleOpenBookingFlow}
          >
            <Text style={styles.rpPriceText}>RP Price ₹{pkg.rpPrice}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.bookNowBtn}
            onPress={handleOpenBookingFlow}
          >
            <Text style={styles.bookNowText}>Book Now</Text>
          </TouchableOpacity>
        </View>

        {/* Test Description */}
        <Text style={styles.sectionHeading}>Test Description</Text>
        <Text style={styles.descriptionText}>{pkg.description}</Text>

        {/* Why take this test? */}
        <Text style={[styles.sectionHeading, styles.reasonsHeading]}>
          Why take this test?
        </Text>
        <View style={styles.reasonsList}>
          {pkg.reasons.map((reason, idx) => (
            <View key={idx} style={styles.bulletRow}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{reason}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* ======================================================== */}
      {/* 1. MULTI-STEP TEST BOOKING FLOW MODAL (Steps 1 -> 2 -> 3) */}
      {/* ======================================================== */}
      <Modal
        visible={bookingStep !== null}
        transparent
        animationType="slide"
        onRequestClose={handleCloseBookingModal}
      >
        <View style={styles.stepModalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdropTouchable}
            activeOpacity={1}
            onPress={handleCloseBookingModal}
          />
          <View
            style={[
              styles.stepSheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            {/* Top Drag Handle */}
            <View style={styles.sheetDragHandle} />

            {/* Floating Close Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.sheetFloatingCloseBtn}
              onPress={handleCloseBookingModal}
            >
              <MaterialCommunityIcons name="close" size={20} color="#111827" />
            </TouchableOpacity>

            {/* Step Progress Indicator */}
            <View style={styles.stepProgressWrapper}>
              <View style={styles.stepProgressTopRow}>
                <View style={styles.stepBadgePill}>
                  <Text style={styles.stepBadgeText}>
                    STEP {bookingStep} OF 3
                  </Text>
                </View>
                <Text style={styles.stepProgressCaption}>
                  {bookingStep === 1
                    ? 'Select Patients'
                    : bookingStep === 2
                      ? 'Location & Schedule'
                      : 'Review & Pay'}
                </Text>
              </View>
              <View style={styles.stepProgressTrack}>
                {[1, 2, 3].map(step => (
                  <View
                    key={step}
                    style={[
                      styles.stepProgressSegment,
                      bookingStep >= step && styles.stepProgressSegmentActive,
                    ]}
                  />
                ))}
              </View>
            </View>

            {/* STEP 1: TEST DETAILS & SELECT NUMBER OF PERSONS */}
            {bookingStep === 1 && (
              <View style={styles.stepContentContainer}>
                <View>
                  <Text style={styles.stepSheetTitle}>Test Details</Text>
                  <Text style={styles.stepSheetSubtitle}>
                    Select the number of people taking the test
                  </Text>

                  {/* Package Card */}
                  <View style={styles.stepTestCard}>
                    <View
                      style={[
                        styles.stepTestThumbWrap,
                        {
                          backgroundColor: isComprehensive
                            ? '#A9A1F9'
                            : '#B3E9ED',
                        },
                      ]}
                    >
                      {renderPackageArtwork(54, 54)}
                    </View>
                    <View style={styles.stepTestCardBody}>
                      <Text style={styles.stepTestName} numberOfLines={2}>
                        {pkg.title}
                      </Text>
                      <Text style={styles.stepTestSubtitle}>
                        {pkg.containsLabel}
                      </Text>
                      <Text style={styles.stepTestPrice}>₹{pkg.price}</Text>
                    </View>
                  </View>

                  {/* Stepper Row: No. of persons */}
                  <View style={styles.stepperRow}>
                    <Text style={styles.stepperLabel}>No. of persons</Text>
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        style={styles.stepperBtn}
                        onPress={() =>
                          setPersonCount(prev => Math.max(0, prev - 1))
                        }
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color={personCount > 0 ? '#257DF4' : '#9CA3AF'}
                        />
                      </TouchableOpacity>
                      <Text style={styles.stepperValue}>{personCount}</Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        style={styles.stepperBtn}
                        onPress={() => setPersonCount(prev => prev + 1)}
                      >
                        <MaterialCommunityIcons
                          name="plus"
                          size={18}
                          color="#257DF4"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                {/* Bottom Bar: Total Price + Continue Button */}
                <View style={styles.stepBottomBar}>
                  <View style={styles.stepBottomPriceCol}>
                    <Text style={styles.stepBottomPriceLabel}>Total Price</Text>
                    <Text style={styles.stepBottomPriceValue}>
                      ₹{personCount === 0 ? 0 : rpSubtotal}
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    disabled={personCount === 0}
                    style={[
                      styles.stepContinueBtn,
                      personCount === 0 && styles.stepContinueBtnDisabled,
                    ]}
                    onPress={() => setBookingStep(2)}
                  >
                    <Text style={styles.stepContinueBtnText}>Continue</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 2: LOCATION, DATE & TIME */}
            {bookingStep === 2 && (
              <View style={styles.stepContentContainer}>
                <View style={styles.stepHeaderArea}>
                  <Text style={styles.stepSheetTitle}>Test Details</Text>
                  <Text style={styles.stepSheetSubtitle}>
                    Add location, date and time
                  </Text>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScrollableBody}
                  contentContainerStyle={styles.stepScrollableContent}
                >
                  {/* Selected Package Card with Edit Patient Button */}
                  <View style={styles.stepTestCard}>
                    <View
                      style={[
                        styles.stepTestThumbWrap,
                        {
                          backgroundColor: isComprehensive
                            ? '#A9A1F9'
                            : '#B3E9ED',
                        },
                      ]}
                    >
                      {renderPackageArtwork(54, 54)}
                    </View>
                    <View style={styles.stepTestCardBody}>
                      <Text style={styles.stepTestName} numberOfLines={2}>
                        {pkg.title}
                      </Text>
                      <Text style={styles.stepTestSubtitle}>
                        {effectivePersons} Patient
                        {effectivePersons > 1 ? 's' : ''}
                      </Text>
                      <Text style={styles.stepTestPrice}>₹{rpSubtotal}</Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      style={styles.editPatientBtn}
                      onPress={() => setBookingStep(1)}
                    >
                      <MaterialCommunityIcons
                        name="pencil-outline"
                        size={13}
                        color="#257DF4"
                      />
                      <Text style={styles.editPatientText}>Edit patient</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Section: Sample Collection Location */}
                  <Text style={styles.stepSectionHeader}>
                    Sample Collection Location
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.locationCard}
                    onPress={handleToggleAddress}
                  >
                    <View style={styles.locationIconBox}>
                      <MaterialCommunityIcons
                        name="map-marker-outline"
                        size={20}
                        color="#257DF4"
                      />
                    </View>
                    <View style={styles.locationCardBody}>
                      <Text style={styles.locationTitle}>
                        {selectedAddress === 'Pune, India'
                          ? 'Add Location'
                          : selectedAddress}
                      </Text>
                      <Text style={styles.locationSubtitle}>
                        Select your collection address
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>

                  {/* Section: Preferred Date & Time */}
                  <Text style={styles.stepSectionHeader}>
                    Preferred Date &amp; Time
                  </Text>
                  <View style={styles.dateTimeRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.dateTimeCard}
                      onPress={handleToggleDate}
                    >
                      <View style={styles.dateTimeCardHeader}>
                        <MaterialCommunityIcons
                          name="calendar-month-outline"
                          size={15}
                          color="#257DF4"
                        />
                        <Text style={styles.dateTimeTitle}>Select Date</Text>
                      </View>
                      <Text style={styles.dateTimeValue}>{selectedDate}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.dateTimeCard}
                      onPress={handleToggleTimeSlot}
                    >
                      <View style={styles.dateTimeCardHeader}>
                        <MaterialCommunityIcons
                          name="clock-outline"
                          size={15}
                          color="#257DF4"
                        />
                        <Text style={styles.dateTimeTitle}>Select Time</Text>
                      </View>
                      <Text style={styles.dateTimeValue}>
                        {selectedTimeSlot}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>

                {/* Bottom Bar */}
                <View style={styles.stepBottomBar}>
                  <View style={styles.stepBottomPriceCol}>
                    <Text style={styles.stepBottomPriceLabel}>Total Price</Text>
                    <Text style={styles.stepBottomPriceValue}>
                      ₹{rpSubtotal}
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={styles.stepContinueBtn}
                    onPress={() => setBookingStep(3)}
                  >
                    <Text style={styles.stepContinueBtnText}>Proceed</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 3: BILL SUMMARY & PAYMENT */}
            {bookingStep === 3 && (
              <View style={styles.stepContentContainer}>
                <View style={styles.stepHeaderArea}>
                  <Text style={styles.stepSheetTitle}>Bill Summary</Text>
                  <Text style={styles.stepSheetSubtitle}>
                    Add location and time
                  </Text>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.stepScrollableBody}
                  contentContainerStyle={styles.stepScrollableContent}
                >
                  {/* Selected Package Card */}
                  <View style={styles.stepTestCard}>
                    <View
                      style={[
                        styles.stepTestThumbWrap,
                        {
                          backgroundColor: isComprehensive
                            ? '#A9A1F9'
                            : '#B3E9ED',
                        },
                      ]}
                    >
                      {renderPackageArtwork(54, 54)}
                    </View>
                    <View style={styles.stepTestCardBody}>
                      <Text style={styles.stepTestName} numberOfLines={2}>
                        {pkg.title}
                      </Text>
                      <Text style={styles.stepTestSubtitle}>
                        {effectivePersons} Patient
                        {effectivePersons > 1 ? 's' : ''}
                      </Text>
                      <Text style={styles.stepTestPrice}>₹{rpSubtotal}</Text>
                    </View>
                  </View>

                  <Text style={styles.stepSectionHeader}>Payment Details</Text>

                  {/* Use RP Points Switch */}
                  <View style={styles.rpPointsRow}>
                    <Text style={styles.rpPointsLabel}>Use RP Points</Text>
                    <View style={styles.rpPointsRightCol}>
                      <Text style={styles.rpPointsValue}>₹139.00</Text>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        style={[
                          styles.rpSwitchTrack,
                          useRpPoints && styles.rpSwitchTrackActive,
                        ]}
                        onPress={() => setUseRpPoints(prev => !prev)}
                      >
                        <View
                          style={[
                            styles.rpSwitchThumb,
                            useRpPoints && styles.rpSwitchThumbActive,
                          ]}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.stepBillDivider} />

                  <View style={styles.billPriceRow}>
                    <Text style={styles.billPriceLabel}>Original Price</Text>
                    <Text style={styles.billPriceValue}>
                      ₹{originalSubtotal}
                    </Text>
                  </View>

                  <View style={styles.billPriceRow}>
                    <Text style={styles.billPriceLabel}>RP Discount</Text>
                    <Text style={styles.billDiscountValue}>50%</Text>
                  </View>

                  <View style={styles.stepBillDivider} />

                  <View style={styles.billTotalRow}>
                    <Text style={styles.billTotalLabel}>Total Payable</Text>
                    <Text style={styles.billTotalValue}>₹{totalPayable}</Text>
                  </View>

                  <View style={styles.coinsEarnedBanner}>
                    <Text style={styles.coinsEarnedText}>
                      You will earn ₹100.00 coins
                    </Text>
                  </View>
                </ScrollView>

                <TouchableOpacity
                  activeOpacity={0.88}
                  style={styles.payFullWidthBtn}
                  onPress={handleConfirmPay}
                >
                  <Text style={styles.payFullWidthBtnText}>
                    Pay ₹{totalPayable}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ======================================================== */}
      {/* 2. BOOKING CONFIRMED FULL SCREEN MODAL (Confetti + Checkmark) */}
      {/* ======================================================== */}
      <Modal
        visible={isConfirmedScreenVisible}
        transparent={false}
        animationType="slide"
        onRequestClose={() => setIsConfirmedScreenVisible(false)}
      >
        <SafeAreaView style={styles.confirmedSafeArea} edges={['top', 'bottom']}>
          <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

          <BookingConfettiOverlay
            active={isConfirmedScreenVisible}
            reduceMotion={isReduceMotionEnabled}
            runId={confettiRunId}
            screenWidth={screenWidth}
            screenHeight={screenHeight}
          />

          <View style={styles.confirmedHeader}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.confirmedBackBtn}
              onPress={() => setIsConfirmedScreenVisible(false)}
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={26}
                color="#111827"
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.confirmedScrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.confirmedScrollContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 20 },
            ]}
          >
            <View style={styles.confirmedTopSection}>
              <Animated.View
                style={[
                  styles.successCheckOuterRing,
                  {
                    opacity: checkOpacityAnim,
                    transform: [{ scale: checkScaleAnim }],
                  },
                ]}
              >
                <View style={styles.successCheckInnerCircle}>
                  <MaterialCommunityIcons
                    name="check"
                    size={40}
                    color="#FFFFFF"
                  />
                </View>
              </Animated.View>

              <Text style={styles.confirmedTitle}>
                Appointment Booked Successfully!
              </Text>
              <Text style={styles.confirmedSubtitle}>
                Your appointment has been confirmed. Get ready for your visit.
              </Text>
            </View>

            <View style={styles.confirmedMiddleSection}>
              <Text style={styles.bookingDetailsHeading}>Booking Details</Text>
              <View style={styles.bookingDetailsCard}>
                <View style={styles.bookingCardHeaderRow}>
                  <View
                    style={[
                      styles.bookingCardThumbWrap,
                      {
                        backgroundColor: isComprehensive
                          ? '#A9A1F9'
                          : '#B3E9ED',
                      },
                    ]}
                  >
                    {renderPackageArtwork(52, 52)}
                  </View>
                  <View style={styles.bookingCardHeaderTexts}>
                    <Text style={styles.bookingCardTitle}>{pkg.title}</Text>
                    <Text style={styles.bookingCardSubtitle}>
                      Diagnostic Lab Appointment
                    </Text>
                  </View>
                </View>

                <View style={styles.bookingDetailsDivider} />

                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="doctor"
                      size={18}
                      color="#257DF4"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Doctor</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    Dr. Ananya Sharma (Pathologist)
                  </Text>
                </View>

                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="calendar-month-outline"
                      size={18}
                      color="#257DF4"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Date</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    {confirmedBookingData?.date || '28 Nov 2026'}
                  </Text>
                </View>

                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="clock-outline"
                      size={18}
                      color="#257DF4"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Time</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    {confirmedBookingData?.time || '08:30 AM'}
                  </Text>
                </View>

                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="account-outline"
                      size={18}
                      color="#257DF4"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Patient</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    {confirmedBookingData && confirmedBookingData.persons > 1
                      ? `${confirmedBookingData.persons} Persons`
                      : 'Self'}
                  </Text>
                </View>

                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="currency-inr"
                      size={18}
                      color="#257DF4"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Payment Status</Text>
                  </View>
                  <Text style={styles.bookingDetailStatusPaid}>Paid</Text>
                </View>

                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="map-marker-outline"
                      size={18}
                      color="#257DF4"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>
                      Collection Type
                    </Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>Home Collection</Text>
                </View>
              </View>
            </View>

            <View style={styles.confirmedBottomSection}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.backToHomeButton}
                onPress={() => {
                  setIsConfirmedScreenVisible(false);
                  navigation.goBack();
                }}
              >
                <MaterialCommunityIcons
                  name="home-outline"
                  size={22}
                  color="#FFFFFF"
                  style={styles.backToHomeIcon}
                />
                <Text style={styles.backToHomeButtonText}>Back to Home</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  heroCard: {
    width: '100%',
    aspectRatio: 408 / 321,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  heroArtworkInner: {
    position: 'absolute',
    top: -4,
    left: -8,
    right: -8,
    bottom: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 14,
  },
  titleCol: {
    flex: 1,
  },
  packageTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 26,
  },
  containsText: {
    fontSize: 14.5,
    color: '#4B5563',
    marginTop: 8,
  },
  circleActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  circleActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  priceBold: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  priceOriginal: {
    fontSize: 15.5,
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: '#EA4C23',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  discountBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addToCartBtn: {
    marginTop: 24,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 16,
  },
  rpPriceBox: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rpPriceText: {
    fontSize: 15.5,
    fontWeight: '600',
    color: '#EA4C23',
  },
  bookNowBtn: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    backgroundColor: '#257DF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookNowText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sectionHeading: {
    marginTop: 28,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  descriptionText: {
    marginTop: 12,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#374151',
  },
  reasonsHeading: {
    marginTop: 26,
  },
  reasonsList: {
    marginTop: 12,
    gap: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 8,
    gap: 8,
  },
  bulletDot: {
    fontSize: 15.5,
    color: '#374151',
    lineHeight: 22,
  },
  bulletText: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#374151',
  },

  /* ── BOOKING PROGRESS HEADER ─────────────────────────────────────────── */
  stepProgressWrapper: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  stepProgressTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingRight: 40,
  },
  stepBadgePill: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#257DF4',
    letterSpacing: 0.6,
  },
  stepProgressCaption: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  stepProgressTrack: {
    flexDirection: 'row',
    gap: 8,
  },
  stepProgressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  stepProgressSegmentActive: {
    backgroundColor: '#257DF4',
  },

  /* MULTI-STEP BOOKING MODAL */
  stepModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdropTouchable: {
    flex: 1,
  },
  stepSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 12,
    position: 'relative',
    height: Math.round(Dimensions.get('window').height * 0.65),
    maxHeight: '75%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
  },
  sheetDragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetFloatingCloseBtn: {
    position: 'absolute',
    top: -48,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 6,
  },
  stepContentContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  stepHeaderArea: {
    marginBottom: 6,
  },
  stepScrollableBody: {
    flex: 1,
  },
  stepScrollableContent: {
    paddingBottom: 14,
  },
  stepSheetTitle: {
    fontSize: 17.5,
    fontWeight: '700',
    color: '#111827',
  },
  stepSheetSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 3,
  },
  stepTestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  stepTestThumbWrap: {
    width: 54,
    height: 54,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTestCardBody: {
    flex: 1,
    marginLeft: 12,
  },
  stepTestName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  stepTestSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  stepTestPrice: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
    marginTop: 3,
  },
  editPatientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
  },
  editPatientText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#257DF4',
    marginLeft: 3,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    paddingHorizontal: 2,
  },
  stepperLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  stepperBtn: {
    padding: 7,
    borderRadius: 4,
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    minWidth: 28,
    textAlign: 'center',
  },
  stepBottomBar: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 14,
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBottomPriceCol: {
    justifyContent: 'center',
  },
  stepBottomPriceLabel: {
    fontSize: 12.5,
    color: '#6B7280',
  },
  stepBottomPriceValue: {
    fontSize: 19,
    fontWeight: '800',
    color: '#111827',
    marginTop: 2,
  },
  stepContinueBtn: {
    backgroundColor: '#257DF4',
    paddingVertical: 13,
    paddingHorizontal: 38,
    borderRadius: 10,
    shadowColor: '#257DF4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  stepContinueBtnDisabled: {
    backgroundColor: '#E2E2E2',
    shadowOpacity: 0,
    elevation: 0,
  },
  stepContinueBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepSectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 10,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
  },
  locationIconBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCardBody: {
    flex: 1,
    marginLeft: 12,
  },
  locationTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#111827',
  },
  locationSubtitle: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 2,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateTimeCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 4,
    minHeight: 58,
  },
  dateTimeCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTimeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 6,
  },
  dateTimeValue: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 4,
  },
  rpPointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  rpPointsLabel: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
  },
  rpPointsRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rpPointsValue: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
    marginRight: 10,
  },
  rpSwitchTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E5E7EB',
    padding: 2,
    justifyContent: 'center',
  },
  rpSwitchTrackActive: {
    backgroundColor: '#257DF4',
  },
  rpSwitchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
    elevation: 2,
  },
  rpSwitchThumbActive: {
    transform: [{ translateX: 18 }],
  },
  stepBillDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 10,
  },
  billPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  billPriceLabel: {
    fontSize: 14,
    color: '#374151',
  },
  billPriceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  billDiscountValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#257DF4',
  },
  billTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  billTotalLabel: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
  },
  billTotalValue: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#111827',
  },
  coinsEarnedBanner: {
    backgroundColor: '#FDE68A',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  coinsEarnedText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#78350F',
  },
  payFullWidthBtn: {
    backgroundColor: '#257DF4',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
    shadowColor: '#257DF4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  payFullWidthBtnText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* BOOKING CONFIRMED FULL SCREEN MODAL */
  confirmedSafeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  confettiBackgroundLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    zIndex: 1,
  },
  confirmedHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    zIndex: 2,
  },
  confirmedBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmedScrollView: {
    flex: 1,
    zIndex: 2,
  },
  confirmedScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    justifyContent: 'space-between',
  },
  confirmedTopSection: {
    alignItems: 'center',
    width: '100%',
  },
  confirmedMiddleSection: {
    width: '100%',
    marginVertical: 14,
  },
  confirmedBottomSection: {
    width: '100%',
    marginTop: 'auto',
  },
  successCheckOuterRing: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: 'rgba(37, 125, 244, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  successCheckInnerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#257DF4',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#257DF4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  confirmedTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 20,
  },
  confirmedSubtitle: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
    paddingHorizontal: 12,
  },
  bookingDetailsHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 16,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  bookingDetailsCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  bookingCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookingCardThumbWrap: {
    width: 52,
    height: 52,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookingCardHeaderTexts: {
    marginLeft: 12,
    flex: 1,
  },
  bookingCardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
  },
  bookingCardSubtitle: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 3,
  },
  bookingDetailsDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 14,
  },
  bookingDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 6,
  },
  bookingDetailLabelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookingDetailIcon: {
    marginRight: 8,
  },
  bookingDetailLabel: {
    fontSize: 13.5,
    color: '#4B5563',
  },
  bookingDetailValue: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#111827',
  },
  bookingDetailStatusPaid: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#257DF4',
  },
  backToHomeButton: {
    width: '100%',
    backgroundColor: '#257DF4',
    paddingVertical: 15,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 6,
    shadowColor: '#257DF4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  backToHomeIcon: {
    marginRight: 8,
  },
  backToHomeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
