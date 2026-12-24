import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Dimensions,
  Easing,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StatusBar,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from '../../../common/components/AppGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HealthStackParamList } from '../../navigation/types';

// Header icons
import WalletSvg from '../../../../assets/homepage/navwallet.svg';
import HealthIconSvg from '../../assets/homescreenimages/healthicon.svg';
import HeaderIcon1Svg from '../../assets/labhomeicons/headericon1.svg';
import HeaderIcon2Svg from '../../assets/labhomeicons/headericon2.svg';
import HeaderIcon3Svg from '../../assets/labhomeicons/headericon3.svg';
import Categories1Svg from '../../assets/labhomeicons/categories1.svg';
import Categories2Svg from '../../assets/labhomeicons/categories2.svg';
import Categories3Svg from '../../assets/labhomeicons/categories3.svg';
import Categories4Svg from '../../assets/labhomeicons/categories4.svg';
import Categories5Svg from '../../assets/labhomeicons/categories5.svg';
import VitalBodyPartIcon, { type VitalBodyPartId } from '../lab/VitalBodyPartIcon';

const SexualCatImg = require('../../assets/labhomeicons/sexual_icon.png');
const DiabetesCatImg = require('../../assets/labhomeicons/diabetes_icon.png');

// Quick Action PNGs (Section 1: What's In Store For You)
const FullBodyImg = require('../../assets/images/fullbody_package.png');
const CallImg = require('../../assets/images/call.png');
const WaImg = require('../../assets/images/wa.png');
const PrescriptionImg = require('../../assets/images/prescription.png');

// Category SVGs (Section 2: Lab tests & packages)
import WomenSvg from '../../assets/images/women.svg';
import MenSvg from '../../assets/images/men.svg';
import ChildrenSvg from '../../assets/images/children.svg';
import ScanningSvg from '../../assets/images/scanning.svg';
import FeverSvg from '../../assets/images/fever.svg';
import CheckupsSvg from '../../assets/images/checkups.svg';
import MyHealthSvg from '../../assets/images/my_health.svg';
import OrgansSvg from '../../assets/images/organs.svg';
import TestsSvg from '../../assets/images/tests.svg';

// Recommended Cards SVGs & PNGs (Section 3: Recommended for you)
import CbcSvg from '../../assets/images/cbc.svg';
import LftSvg from '../../assets/images/lft.svg';

const CbcImg = require('../../assets/images/cbc.png');
const LftImg = require('../../assets/images/lft.png');

// Package Cards SVGs (Section 4: Most Booked Health Checkups)
import PackagesImg1Svg from '../../assets/images/packagesimg1.svg';
import PackagesImg2Svg from '../../assets/images/packagesimg2.svg';
import Packages3Svg from '../../assets/images/packages3.svg';
import PackagesImg4Svg from '../../assets/images/packagesimg4.svg';

// Test Cards SVGs & Images (Section 4: Most Booked Health Checkups - Tests tab)
import Tests1Svg from '../../assets/images/tests1.svg';
import Tests2Svg from '../../assets/images/tests2.svg';
import Tests3Svg from '../../assets/images/tests3.svg';
import Tests4Svg from '../../assets/images/tests4.svg';

const Tests1Img = require('../../assets/images/tests1.png');
const Tests2Img = require('../../assets/images/tests2.png');
const Tests3Img = require('../../assets/images/tests3.png');
const Tests4Img = require('../../assets/images/tests4.png');

const PackagesImg1 = require('../../assets/images/packagesimg1.jpg');
const PackagesImg2 = require('../../assets/images/packagesimg2.jpg');
const Packages3Img = require('../../assets/images/packages3.jpg');
const PackagesImg4 = require('../../assets/images/packagesimg4.jpg');

// Vaccination Cards SVGs (Section 5: Vaccination at Home)
import Vaccination1Svg from '../../assets/images/vaccination1.svg';
import Vaccination2Svg from '../../assets/images/vaccination2.svg';
import Vaccination3Svg from '../../assets/images/vaccination3.svg';
import Vaccination4Svg from '../../assets/images/vaccination4.svg';

// All Scans SVGs (Section 6: All Scans)
import Scan1Svg from '../../assets/images/scan1.svg';
import Scan2Svg from '../../assets/images/scan2.svg';
import Scan3Svg from '../../assets/images/scan3.svg';
import Scan4Svg from '../../assets/images/scan4.svg';
import Scan5Svg from '../../assets/images/scan5.svg';
import Scan6Svg from '../../assets/images/scan6.svg';

// Top 3 Tabs Icons (Labs, Consults, Insurance)
const TabLabsImg = require('../../assets/images/tab1.png');
const TabConsultsImg = require('../../assets/images/tab2.png');
const TabInsuranceImg = require('../../assets/images/tab3.png');

// Checkups for Fever Images (Section 7)
const Fever1Img = require('../../assets/images/fever1.jpg');
const Fever2Img = require('../../assets/images/fever2.jpg');
const Fever3Img = require('../../assets/images/fever3.jpg');
const Fever4Img = require('../../assets/images/fever4.jpg');

// Holistic Women Care Images (Section 8)
const WomenCCard1Img = require('../../assets/images/womenccard1.jpg');
const WomenCCard2Img = require('../../assets/images/womenccard2.jpg');
const WomenCCard3Img = require('../../assets/images/womenccard3.jpg');
const WomenCCard4Img = require('../../assets/images/womenccard4.jpg');
const WomenCCard5Img = require('../../assets/images/womenccard5.jpg');
const WomenCCard6Img = require('../../assets/images/womenccard6.jpg');
const WomenCCard7Img = require('../../assets/images/womenccard7.jpg');
const WomenCCard8Img = require('../../assets/images/womenccard8.jpg');

type HealthTopTab = 'Labs' | 'Consults' | 'Insurance';

interface FeverCheckupItem {
  id: string;
  title: string;
  testsCountText: string;
  price: number;
  originalPrice?: number;
  image: any;
}

interface WomenCareItem {
  id: string;
  title: string;
  image: any;
}

// Auth and User data hooks
import { useAuth } from '../../../common/auth/context/AuthContext';
import { fetchUserInfo } from '../../../common/auth/api/AuthAPI';
import { fetchWalletBalance } from '../../../ecommerce/api/WalleteAPI';
import { getNotificationBadge } from '../../../dashboard/notification/NotificationAPI';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;

interface CategoryItemData {
  id: string;
  title: string;
  SvgComponent: React.FC<any>;
  bgColor: string;
  borderColor: string;
  onPressRoute?: keyof HealthStackParamList;
  genderFilter?: 'women' | 'men' | 'children';
}

interface RecommendedTestItem {
  id: string;
  title: string;
  subtitle: string;
  reportTime: string;
  price: number;
  originalPrice: number;
  rpPrice: number;
  discountBadge: string;
  imageSource?: any;
  SvgComponent?: React.FC<any>;
  hasCartButton?: boolean;
}

interface PackageCheckupItem {
  id: string;
  title: string;
  subtitle: string;
  reportTime?: string;
  price: number;
  originalPrice: number;
  SvgComponent?: React.FC<any>;
  imageSource?: any;
  category: 'packages' | 'tests';
}

interface VaccinationItem {
  id: string;
  title: string;
  subtitle: string;
  testCount: string;
  price: number;
  SvgComponent: React.FC<any>;
}

interface ScanItem {
  id: string;
  title: string;
  SvgComponent: React.FC<any>;
  onPressRoute?: keyof HealthStackParamList;
}

// ========================================================
// BOOKING SUCCESS CONFETTI ANIMATION (3.8s native-driver top, upper corners & bottom-to-top release)
// ========================================================
const CONFETTI_PALETTE = [
  '#F5B400', // Golden Amber (from attached image)
  '#F02090', // Hot Pink / Magenta (from attached image)
  '#0090F0', // Bright Sky Blue (from attached image)
  '#20C040', // Vibrant Green (from attached image)
  '#E01050', // Crimson Pink-Red (from attached image)
  '#FBBF24', // Warm Yellow-Gold
  '#10B981', // Emerald Green
  '#06B6D4', // Cyan
  '#2563EB', // Royal Blue
  '#FFFFFF', // White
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
    // 0..13: upper-left corner burst
    // 14..27: upper-right corner burst
    // 28..47: top edge shower release
    // 48..75: bottom-to-top upward launch & release
    // 0..11: upper-left corner burst
    // 12..23: upper-right corner burst
    // 24..39: top edge shower release
    // 40..63: bottom-to-top upward launch & release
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
      // Bottom-to-top launch from lower-left, bottom-center, and lower-right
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

    // Mixture of small rectangles, tiny squares, and paper strips
    const shapeRoll = i % 3;
    const width =
      shapeRoll === 0
        ? randomBetween(8, 11) // small rectangle
        : shapeRoll === 1
          ? randomBetween(5.5, 7.5) // tiny square
          : randomBetween(3.8, 4.8); // paper strip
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

    // Stagger fade out so active particle density thins gracefully over ~3.8 seconds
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
        borderColor: particle.isWhite ? 'rgba(148, 163, 184, 0.45)' : 'transparent',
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

    // Trigger initial burst immediately on screen load
    const firstId = nextWaveRef.current++;
    setWaveIds([firstId]);

    // Release a fresh confetti wave every 2 seconds while the confirmation screen remains open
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

function PressScaleCard({
  children,
  onPress,
  style,
  scaleTo = 0.965,
  reduceMotion = false,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
  scaleTo?: number;
  reduceMotion?: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    if (reduceMotion) return;
    Animated.spring(scaleAnim, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 36,
      bounciness: 4,
    }).start();
  }, [reduceMotion, scaleTo, scaleAnim]);

  const handlePressOut = useCallback(() => {
    if (reduceMotion) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  }, [reduceMotion, scaleAnim]);

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
}

type PromoVisualVariant =
  | 'phlebo'
  | 'liveTrack'
  | 'medal'
  | 'accredited'
  | 'coldChain'
  | 'express'
  | 'family';

interface PromoSlideItem {
  id: string;
  brandPrefix: string;
  brandSuffix: string;
  title: string;
  subtitle?: string;
  ctaText: string;
  ctaVariant?: 'white' | 'dark';
  footnote?: string;
  colors: string[];
  glowColor: string;
  visualVariant: PromoVisualVariant;
  onPress: () => void;
}

function PromoSlideVisual({ variant }: { variant: PromoVisualVariant }) {
  if (variant === 'phlebo') {
    return (
      <View style={styles.slidePhleboMiniCard}>
        <View style={styles.slidePhleboTopBar}>
          <Text style={styles.slidePhleboMiniBrand}>RP HEALTH</Text>
          <Text style={styles.slidePhleboMiniSub}>Certified</Text>
        </View>
        <View style={styles.slidePhleboBlueStripe} />
        <View style={styles.slidePhleboAvatarRow}>
          {['account-tie', 'doctor', 'account-check'].map((ico, i) => (
            <View
              key={ico}
              style={[
                styles.slidePhleboAvatarCircle,
                i === 1 && styles.slidePhleboAvatarCenter,
              ]}
            >
              <MaterialCommunityIcons
                name={ico as any}
                size={i === 1 ? 18 : 14}
                color={i === 1 ? '#00838F' : '#334155'}
              />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (variant === 'liveTrack') {
    return (
      <View style={styles.slidePhoneFrame}>
        <View style={styles.slidePhoneScreen}>
          <MaterialCommunityIcons name="play-circle" size={26} color="#FFFFFF" />
          <Text style={styles.slidePhoneLabel}>LIVE PREVIEW</Text>
        </View>
      </View>
    );
  }

  if (variant === 'medal') {
    return (
      <View style={styles.slideMedalWrap}>
        <View style={styles.slideMedalTailsRow}>
          <View style={[styles.slideMedalTail, styles.slideMedalTailLeft]} />
          <View style={[styles.slideMedalTail, styles.slideMedalTailRight]} />
        </View>
        <View style={styles.slideMedalOuter}>
          <View style={styles.slideMedalInner}>
            <MaterialCommunityIcons name="check-decagram" size={26} color="#723E8B" />
          </View>
        </View>
      </View>
    );
  }

  if (variant === 'accredited') {
    return (
      <View style={styles.slideCapCard}>
        <View style={styles.slideCapDotsCluster}>
          <MaterialCommunityIcons name="shield-check" size={24} color="#0961AD" />
        </View>
        <View style={styles.slideCapTextCol}>
          <Text style={styles.slideCapTitle}>ISO &amp; CAP</Text>
          <View style={styles.slideCapSubRow}>
            <Text style={styles.slideCapSub}>ACCREDITED</Text>
            <MaterialCommunityIcons name="check" size={14} color="#0EA5E9" />
          </View>
        </View>
      </View>
    );
  }

  const badgeIconMap: Record<'coldChain' | 'express' | 'family', { icon: string; label: string; color: string }> = {
    coldChain: { icon: 'snowflake', label: '2°C–8°C SAFE', color: '#0369A1' },
    express: { icon: 'flash', label: '6-HR REPORT', color: '#C2410C' },
    family: { icon: 'account-group', label: 'SAVE 30%', color: '#00838F' },
  };
  const cfg = badgeIconMap[variant];

  return (
    <View style={styles.slideBadgeCardBox}>
      <MaterialCommunityIcons name={cfg.icon as any} size={26} color={cfg.color} />
      <Text style={[styles.slideBadgeCardLabel, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function PromoSlideCarousel({
  slides,
  slideWidth,
  reduceMotion = false,
}: {
  slides: PromoSlideItem[];
  slideWidth: number;
  reduceMotion?: boolean;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isUserDraggingRef = useRef(false);
  const slideGap = 14;
  const snapStep = slideWidth + slideGap;

  useEffect(() => {
    if (reduceMotion || slides.length <= 1) return;

    const timer = setInterval(() => {
      if (isUserDraggingRef.current) return;
      setActiveIndex(prev => {
        const next = (prev + 1) % slides.length;
        scrollRef.current?.scrollTo({
          x: next * snapStep,
          animated: true,
        });
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [reduceMotion, slides.length, snapStep]);

  const handleMomentumScrollEnd = useCallback(
    (e: any) => {
      isUserDraggingRef.current = false;
      const offsetX = e.nativeEvent?.contentOffset?.x || 0;
      const idx = Math.round(offsetX / snapStep);
      setActiveIndex(Math.max(0, Math.min(slides.length - 1, idx)));
    },
    [snapStep, slides.length],
  );

  return (
    <View style={styles.slideCarouselWrap}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapStep}
        snapToAlignment="start"
        onScrollBeginDrag={() => {
          isUserDraggingRef.current = true;
        }}
        onScrollEndDrag={() => {
          isUserDraggingRef.current = false;
        }}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        contentContainerStyle={styles.slideCarouselRow}
      >
        {slides.map((slide, idx) => {
          const isDarkBtn = slide.ctaVariant === 'dark';
          return (
            <PressScaleCard
              key={slide.id}
              reduceMotion={reduceMotion}
              onPress={slide.onPress}
              style={[
                styles.slideBannerCard,
                {
                  width: slideWidth,
                  marginRight: idx < slides.length - 1 ? slideGap : 0,
                },
              ]}
            >
              <LinearGradient
                colors={slide.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0.9 }}
                style={styles.slideBannerGradient}
              >
                {/* Soft bottom-right radial highlight */}
                <View
                  pointerEvents="none"
                  style={[styles.slideGlowOrb, { backgroundColor: slide.glowColor }]}
                />

                {/* Top Header Row: Title + Brand Tag */}
                <View style={styles.slideHeaderRow}>
                  <Text style={styles.slideTitle} numberOfLines={2}>
                    {slide.title}
                  </Text>
                  <View style={styles.slideBrandTagRow}>
                    <Text style={styles.slideBrandPrefix}>{slide.brandPrefix}</Text>
                    <Text style={styles.slideBrandDivider}>|</Text>
                    <Text style={styles.slideBrandSuffix}>{slide.brandSuffix}</Text>
                  </View>
                </View>

                {!!slide.subtitle && (
                  <Text style={styles.slideSubtitle} numberOfLines={2}>
                    {slide.subtitle}
                  </Text>
                )}

                {/* Bottom Split: Left CTA + Right Visual Graphic */}
                <View style={styles.slideFooterRow}>
                  <View style={styles.slideFooterLeft}>
                    <View
                      style={[
                        styles.slideCtaBtn,
                        isDarkBtn && styles.slideCtaBtnDark,
                      ]}
                    >
                      <Text
                        style={[
                          styles.slideCtaText,
                          isDarkBtn && styles.slideCtaTextDark,
                        ]}
                      >
                        {slide.ctaText}
                      </Text>
                    </View>
                    {!!slide.footnote && (
                      <Text style={styles.slideFootnote} numberOfLines={1}>
                        {slide.footnote}
                      </Text>
                    )}
                  </View>

                  <View style={styles.slideFooterRight}>
                    <PromoSlideVisual variant={slide.visualVariant} />
                  </View>
                </View>
              </LinearGradient>
            </PressScaleCard>
          );
        })}
      </ScrollView>

      {/* Pagination Dots */}
      <View style={styles.slideDotsRow}>
        {slides.map((slide, idx) => (
          <View
            key={slide.id}
            style={[
              styles.slideDot,
              idx === activeIndex && styles.slideDotActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

export default function LabSectionScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);
  const checkupsSectionRef = useRef<View>(null);

  const { isAuthenticated } = useAuth();
  const [customerFirstName, setCustomerFirstName] = useState('Devashish');
  const [customerLocation, setCustomerLocation] = useState('Pune, India');
  const [walletBalance, setWalletBalance] = useState('₹6,549');
  const [hasUnreadNotification, setHasUnreadNotification] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopTab, setActiveTopTab] = useState<HealthTopTab>('Labs');
  const [activeCheckupTab, setActiveCheckupTab] = useState<'Packages' | 'Tests'>('Packages');
  const [activeHealthPkgFilter, setActiveHealthPkgFilter] = useState<
    'All' | 'Couples' | 'Home Vaccination'
  >('All');
  const [isAllHealthPackagesVisible, setIsAllHealthPackagesVisible] =
    useState(false);
  const [appliedOfferCode, setAppliedOfferCode] = useState<string>('RPHEALTH20');

  const timeGreeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  // Motion UI/UX Choreography
  const heroEntranceAnim = useRef(new Animated.Value(0)).current;
  const topTabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const checkupTabAnim = useRef(new Animated.Value(0)).current;

  // Multi-step Test Booking Flow State (Images 2, 3, 4, 5)
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3 | null>(null);
  const [bookingTest, setBookingTest] = useState<RecommendedTestItem | null>(null);
  const [personCount, setPersonCount] = useState(0);
  const [useRpPoints, setUseRpPoints] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState('Pune, India');
  const [selectedDate, setSelectedDate] = useState('28 Nov 2026');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('08:30 AM');
  const [isConfirmedScreenVisible, setIsConfirmedScreenVisible] = useState(false);
  const [confettiRunId, setConfettiRunId] = useState(0);
  const [isReduceMotionEnabled, setIsReduceMotionEnabled] = useState(false);
  const [confirmedBookingData, setConfirmedBookingData] = useState<{
    test: RecommendedTestItem;
    persons: number;
    date: string;
    time: string;
    address: string;
    total: number;
  } | null>(null);

  // Full-Screen Test Details State (Images 2, 3, 4)
  const [isTestDetailsVisible, setIsTestDetailsVisible] = useState(false);
  const [selectedTestDetails, setSelectedTestDetails] = useState<RecommendedTestItem | null>(null);
  const [isDetailsFavorite, setIsDetailsFavorite] = useState(false);

  // Respect system prefers-reduced-motion accessibility preference
  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (isMounted) {
          setIsReduceMotionEnabled(Boolean(enabled));
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => {
        setIsReduceMotionEnabled(Boolean(enabled));
      },
    );

    return () => {
      isMounted = false;
      subscription?.remove();
    };
  }, []);

  // Gentle screen entrance reveal
  useEffect(() => {
    if (isReduceMotionEnabled) {
      heroEntranceAnim.setValue(1);
      return;
    }
    const anim = Animated.timing(heroEntranceAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [isReduceMotionEnabled, heroEntranceAnim]);

  // Smooth spring slider for Top Tabs (Labs | Consults | Insurance)
  useEffect(() => {
    const targetIndex =
      activeTopTab === 'Labs' ? 0 : activeTopTab === 'Consults' ? 1 : 2;
    if (isReduceMotionEnabled) {
      topTabIndicatorAnim.setValue(targetIndex);
      return;
    }
    Animated.spring(topTabIndicatorAnim, {
      toValue: targetIndex,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start();
  }, [activeTopTab, isReduceMotionEnabled, topTabIndicatorAnim]);

  // Smooth spring slider for Checkups Tabs (Packages | Tests)
  useEffect(() => {
    const target = activeCheckupTab === 'Packages' ? 0 : 1;
    if (isReduceMotionEnabled) {
      checkupTabAnim.setValue(target);
      return;
    }
    Animated.spring(checkupTabAnim, {
      toValue: target,
      useNativeDriver: true,
      tension: 130,
      friction: 15,
    }).start();
  }, [activeCheckupTab, isReduceMotionEnabled, checkupTabAnim]);

  // Checkmark icon subtle spring entrance
  const checkScaleAnim = useRef(new Animated.Value(0.6)).current;
  const checkOpacityAnim = useRef(new Animated.Value(0)).current;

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

    const entranceAnim = Animated.parallel([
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

    entranceAnim.start();

    return () => {
      entranceAnim.stop();
    };
  }, [isConfirmedScreenVisible, isReduceMotionEnabled, checkScaleAnim, checkOpacityAnim]);

  // Cart & Delivery Modal State
  const [cartItems, setCartItems] = useState<string[]>([]);
  const [patientCounts, setPatientCounts] = useState<{ [id: string]: number }>({});
  const [isDeliveryModalVisible, setIsDeliveryModalVisible] = useState(false);
  const [selectedDeliveryOption, setSelectedDeliveryOption] = useState<'faster' | 'standard'>('faster');
  const [selectedTestForDelivery, setSelectedTestForDelivery] = useState<RecommendedTestItem | null>(null);
  const [isPatientModalVisible, setIsPatientModalVisible] = useState(false);
  const [selectedPatientItem, setSelectedPatientItem] = useState<RecommendedTestItem | null>(null);

  // Load user data if available
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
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
          if (userInfo.address?.city) {
            setCustomerLocation(`${userInfo.address.city}, India`);
          }
        }
      } catch (err) {
        // Fallback to initial default
      }

      try {
        const balanceData = await fetchWalletBalance();
        if (balanceData?.data && typeof balanceData.data.balance === 'number' && isMounted) {
          setWalletBalance(`₹${balanceData.data.balance.toLocaleString('en-IN')}`);
        }
      } catch (err) {
        // Keep initial
      }

      try {
        const badge = await getNotificationBadge();
        if (badge && typeof badge.count === 'number' && isMounted) {
          setHasUnreadNotification(badge.count > 0);
        }
      } catch (err) {
        // Keep initial
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const contentPadding = 16;
  const availableWidth = screenWidth - contentPadding * 2;

  // 4 items per row for "What's In Store For You"
  const storeItemWidth = Math.floor(availableWidth / 4);

  // 2 items per row for recommended, checkup packages, and vaccinations
  const twoColGap = 12;
  const twoColCardWidth = Math.floor((availableWidth - twoColGap) / 2);

  // 3 items per row for All Scans
  const threeColGap = 10;
  const threeColCardWidth = Math.floor((availableWidth - threeColGap * 2) / 3);

  // 4 items per row for Holistic Women Care
  const womenCareItemWidth = Math.floor((availableWidth - 24) / 4);

  // Horizontal carousel card width for Vaccination & Fever panels
  const carouselCardWidth = Math.round(screenWidth * 0.56);

  // Slide banner carousel width (shows clear gap and peek of next slide)
  const promoSlideWidth = Math.round(availableWidth * 0.88);

  // Motion UI/UX derived interpolations
  const topTabItemWidth = Math.floor(availableWidth / 3);
  const topTabTranslateX = topTabIndicatorAnim.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, topTabItemWidth, topTabItemWidth * 2],
  });
  const checkupTabTranslateX = checkupTabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 114],
  });
  const heroTranslateY = heroEntranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  // Handlers for "What's In Store For You"
  const handleFullBodyPackages = useCallback(() => {
    navigation.navigate('FullBodyScreen');
  }, [navigation]);

  const handleBookViaCall = useCallback(() => {
    Alert.alert(
      'Book via Call',
      'Connect with our health representative at +91 1800-123-4567?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Now',
          onPress: () => {
            Linking.openURL('tel:18001234567').catch(() => {
              Alert.alert('Unable to open phone dialer');
            });
          },
        },
      ],
    );
  }, []);

  const handleBookViaWhatsapp = useCallback(() => {
    const message = encodeURIComponent(
      'Hello Rewards Planner Health, I would like to book a lab test / package.',
    );
    const whatsappUrl = `whatsapp://send?phone=919876543210&text=${message}`;
    Linking.openURL(whatsappUrl).catch(() => {
      Linking.openURL(`https://wa.me/919876543210?text=${message}`).catch(() => {
        Alert.alert('WhatsApp is not installed on this device');
      });
    });
  }, []);

  const handleUploadPrescription = useCallback(() => {
    navigation.navigate('UploadPrescription');
  }, [navigation]);

  const handleOpenCentres = useCallback(() => {
    navigation.navigate('LabTestsPackagesScreen', {
      initialCategory: 'checkups',
    });
  }, [navigation]);

  const checkupCategories = useMemo(
    () => [
      {
        id: 'full-body',
        title: 'Full Body',
        SvgComponent: Categories1Svg,
        onPress: () => navigation.navigate('FullBodyScreen'),
      },
      {
        id: 'men',
        title: 'Men',
        SvgComponent: Categories2Svg,
        onPress: () => navigation.navigate('MenCheckupScreen'),
      },
      {
        id: 'women',
        title: 'Women',
        SvgComponent: Categories3Svg,
        onPress: () => navigation.navigate('WomenCheckupScreen'),
      },
      {
        id: 'kids',
        title: 'Kids',
        SvgComponent: Categories4Svg,
        onPress: () => navigation.navigate('KidsCheckupScreen'),
      },
      {
        id: 'seniors',
        title: 'Seniors',
        SvgComponent: Categories5Svg,
        onPress: () => navigation.navigate('SeniorsCheckupScreen'),
      },
      {
        id: 'sexual',
        title: 'Sexual',
        imageSource: SexualCatImg,
        circleBg: '#FDE9EB',
        onPress: () => navigation.navigate('SexualCheckupScreen'),
      },
      {
        id: 'diabetes',
        title: 'Diabetes',
        imageSource: DiabetesCatImg,
        circleBg: '#E0F3FE',
        onPress: () => navigation.navigate('DiabetesCheckupScreen'),
      },
    ],
    [navigation],
  );

  const mostBookedTestsList = useMemo(
    () => [
      {
        id: 'hba1c',
        title: 'Glycosylated Haemoglobin\n(HbA1c)',
        parameters: '71 Parameters',
        reportsIn: '12 HOURS',
        originalPrice: 4948,
        discountText: '68%off',
        price: 1599,
        rpPrice: 1299,
        subtitle: 'Contains 71 parameters',
        reportTime: 'Report in 12 hrs',
        discountBadge: '68%off',
        imageSource: CbcImg,
        SvgComponent: CbcSvg,
      },
      {
        id: 'cbc',
        title: 'Complete Blood Count\n(CBC)',
        parameters: '21 Parameters',
        reportsIn: '7 HOURS',
        originalPrice: 389,
        discountText: '50%off',
        price: 300,
        rpPrice: 250,
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        discountBadge: '50%off',
        imageSource: CbcImg,
        SvgComponent: CbcSvg,
      },
      {
        id: 'lft',
        title: 'Liver Function Test\n(LFT)',
        parameters: '11 Parameters',
        reportsIn: '7 HOURS',
        originalPrice: 779,
        discountText: '61%off',
        price: 300,
        rpPrice: 250,
        subtitle: 'Contains 11 tests',
        reportTime: 'Report in 7 hrs',
        discountBadge: '61%off',
        imageSource: LftImg,
        SvgComponent: LftSvg,
      },
    ],
    [],
  );

  const handleToggleMostBookedCart = useCallback((testId: string) => {
    setCartItems(prev =>
      prev.includes(testId) ? prev.filter(id => id !== testId) : [...prev, testId],
    );
    setPatientCounts(prev => ({
      ...prev,
      [testId]: prev[testId] || 1,
    }));
  }, []);

  const vitalBodyParts: Array<{
    id: VitalBodyPartId;
    title: string;
    cat: string;
  }> = useMemo(
    () => [
      { id: 'blood', title: 'Blood', cat: 'tests' },
      { id: 'heart', title: 'Heart', cat: 'organs' },
      { id: 'kidney', title: 'Kidney', cat: 'organs' },
      { id: 'liver', title: 'Liver', cat: 'organs' },
      { id: 'thyroid', title: 'Thyroid', cat: 'tests' },
      { id: 'hormonal', title: 'Hormonal', cat: 'women' },
      { id: 'nutrition', title: 'Nutrition', cat: 'my_health' },
      { id: 'bone', title: 'Bone', cat: 'my_health' },
      { id: 'immunity', title: 'Immunity', cat: 'checkups' },
      { id: 'aerobic', title: 'Aerobic', cat: 'organs' },
      { id: 'genetics', title: 'Genetics', cat: 'checkups' },
      { id: 'gut', title: 'Gut', cat: 'organs' },
    ],
    [],
  );

  const conditionCards = useMemo(
    () => [
      {
        id: 'cond-thyroid',
        title: 'Thyroid',
        subtitle: 'TSH & T3/T4',
        iconName: 'pulse',
        iconColor: '#00838F',
        iconBg: '#E0F7FA',
        cat: 'tests',
      },
      {
        id: 'cond-hairfall',
        title: 'Hair Fall',
        subtitle: 'Biotin & Iron',
        iconName: 'face-woman-shimmer',
        iconColor: '#4338CA',
        iconBg: '#EEF2FF',
        cat: 'my_health',
      },
      {
        id: 'cond-jointpain',
        title: 'Joint Pain',
        subtitle: 'Vit D & Calcium',
        iconName: 'bone',
        iconColor: '#B45309',
        iconBg: '#FEF3C7',
        cat: 'my_health',
      },
      {
        id: 'cond-allergy',
        title: 'Allergy',
        subtitle: 'IgE & Panels',
        iconName: 'allergy',
        iconColor: '#0F766E',
        iconBg: '#CCFBF1',
        cat: 'tests',
      },
    ],
    [],
  );

  const medicalTestsList = useMemo(
    () => [
      { id: 'ultrasound', title: 'Ultrasound', SvgComponent: Scan1Svg },
      { id: 'ecg', title: 'ECG', SvgComponent: Scan2Svg },
      { id: 'echo', title: 'Echo Test', SvgComponent: Scan3Svg },
      { id: 'ct-scan', title: 'CT Scan', SvgComponent: Scan4Svg },
      { id: 'x-ray', title: 'X- Ray', SvgComponent: Scan5Svg },
      { id: 'mri', title: 'MRI', SvgComponent: Scan6Svg },
    ],
    [],
  );

  const conditionCardWidth = Math.floor((availableWidth - 12) / 2);
  const medTestCardWidth = Math.floor((availableWidth - 20) / 3);
  const mostBookedCardWidth = Math.max(280, availableWidth - 16);

  const handleBookAppointment = useCallback(
    (itemTitle?: string) => {
      navigation.navigate('BookAppointment');
    },
    [navigation],
  );

  const handleOpenRecommendedBooking = useCallback(
    (item: RecommendedTestItem) => {
      setBookingTest(item);
      setPersonCount(0); // matching Image 5 (stepper shows 0, min price ₹250)
      setUseRpPoints(false);
      setBookingStep(1);
    },
    [],
  );

  const handleOpenTestDetails = useCallback((item: RecommendedTestItem) => {
    setSelectedTestDetails(item);
    setIsDetailsFavorite(false);
    setIsTestDetailsVisible(true);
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
      prev === '08:30 AM' ? '10:00 AM' : prev === '10:00 AM' ? '02:00 PM' : '08:30 AM',
    );
  }, []);

  const handleConfirmPay = useCallback(() => {
    if (bookingTest) {
      const effectivePersons = personCount === 0 ? 1 : personCount;
      const basePrice = (bookingTest.price || 300) * effectivePersons;
      const totalAmount = useRpPoints ? Math.max(0, basePrice - 139) : basePrice;
      setConfirmedBookingData({
        test: bookingTest,
        persons: effectivePersons,
        date: selectedDate,
        time: selectedTimeSlot,
        address: selectedAddress,
        total: totalAmount,
      });
    }
    setBookingStep(null);
    setIsConfirmedScreenVisible(true);
  }, [bookingTest, personCount, selectedDate, selectedTimeSlot, selectedAddress, useRpPoints]);

  const handleCloseDeliveryModal = useCallback(() => {
    setIsDeliveryModalVisible(false);
    const targetId = selectedTestForDelivery?.id || 'cbc';
    setCartItems(prev => (prev.includes(targetId) ? prev : [...prev, targetId]));
    setPatientCounts(prev => ({ ...prev, [targetId]: prev[targetId] || 1 }));
  }, [selectedTestForDelivery]);

  const handleAddToCart = useCallback(() => {
    setIsDeliveryModalVisible(false);
    const targetId = selectedTestForDelivery?.id || 'cbc';
    setCartItems(prev => (prev.includes(targetId) ? prev : [...prev, targetId]));
    setPatientCounts(prev => ({ ...prev, [targetId]: prev[targetId] || 1 }));
  }, [selectedTestForDelivery]);

  const handlePatientPress = useCallback((item: RecommendedTestItem) => {
    setSelectedPatientItem(item);
    setIsPatientModalVisible(true);
  }, []);

  const handleGoToCart = useCallback(() => {
    navigation.navigate('BookAppointment', {
      cartItems,
      patientCounts,
    });
  }, [navigation, cartItems, patientCounts]);

  // Category definitions for "Lab tests & packages"
  const categories: CategoryItemData[] = useMemo(
    () => [
      {
        id: 'women',
        title: 'Women',
        SvgComponent: WomenSvg,
        bgColor: '#FDF0F5',
        borderColor: '#FCE1EB',
        genderFilter: 'women',
      },
      {
        id: 'men',
        title: 'Men',
        SvgComponent: MenSvg,
        bgColor: '#EAF2FF',
        borderColor: '#DCE8FA',
        genderFilter: 'men',
      },
      {
        id: 'children',
        title: 'Children',
        SvgComponent: ChildrenSvg,
        bgColor: '#FFF6E5',
        borderColor: '#FDE8C4',
        genderFilter: 'children',
      },
      {
        id: 'scanning',
        title: 'Scanning',
        SvgComponent: ScanningSvg,
        bgColor: '#F5F0FF',
        borderColor: '#E9DEFF',
      },
      {
        id: 'fever',
        title: 'Fever',
        SvgComponent: FeverSvg,
        bgColor: '#FFF1EB',
        borderColor: '#FED7C7',
      },
      {
        id: 'checkups',
        title: 'Checkups',
        SvgComponent: CheckupsSvg,
        bgColor: '#EDFAF1',
        borderColor: '#D1F2DC',
      },
      {
        id: 'my_health',
        title: 'My Health',
        SvgComponent: MyHealthSvg,
        bgColor: '#EDFAFA',
        borderColor: '#CFEEEE',
      },
      {
        id: 'organs',
        title: 'Organs',
        SvgComponent: OrgansSvg,
        bgColor: '#FDF0F0',
        borderColor: '#FBD4D4',
      },
      {
        id: 'tests',
        title: 'Tests',
        SvgComponent: TestsSvg,
        bgColor: '#EEF2FF',
        borderColor: '#E0E7FF',
      },
    ],
    [],
  );

  // Recommended tests (4 cards in 2x2 grid matching mockup)
  const recommendedTests: RecommendedTestItem[] = useMemo(
    () => [
      {
        id: 'cbc',
        title: 'CBC (Complete Blood Count)',
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 389,
        rpPrice: 250,
        discountBadge: '50%off',
        imageSource: CbcImg,
        SvgComponent: CbcSvg,
        hasCartButton: true,
      },
      {
        id: 'lft',
        title: 'LFT(Liver Function Test)',
        subtitle: 'Contains 11 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 779,
        rpPrice: 250,
        discountBadge: '50%off',
        imageSource: LftImg,
        SvgComponent: LftSvg,
        hasCartButton: true,
      },
      {
        id: 'cbc_2',
        title: 'CBC (Complete Blood Count)',
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        price: 250,
        originalPrice: 389,
        rpPrice: 250,
        discountBadge: '50%off',
        imageSource: CbcImg,
        SvgComponent: CbcSvg,
        hasCartButton: false,
      },
      {
        id: 'lft_2',
        title: 'LFT(Liver Function Test)',
        subtitle: 'Contains 11 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 779,
        rpPrice: 250,
        discountBadge: '50%off',
        imageSource: LftImg,
        SvgComponent: LftSvg,
        hasCartButton: false,
      },
    ],
    [],
  );

  const getHealthPkgVisual = useCallback((id: string) => {
    switch (id) {
      case 'cbc':
      case 'cbc_2':
        return {
          cardBg: '#ECFEFF',
          cardBorder: '#A5F3FC',
          iconName: 'water-outline',
          iconColor: '#00838F',
          iconBg: '#CFFAFE',
          accentColor: '#00838F',
        };
      case 'lft':
      case 'lft_2':
        return {
          cardBg: '#F0FDFA',
          cardBorder: '#99F6E4',
          iconName: 'flask-outline',
          iconColor: '#0F766E',
          iconBg: '#CCFBF1',
          accentColor: '#0F766E',
        };
      case 'pkg-couple-gold':
        return {
          cardBg: '#F5F3FF',
          cardBorder: '#DDD6FE',
          iconName: 'heart-multiple-outline',
          iconColor: '#6D28D9',
          iconBg: '#EDE9FE',
          accentColor: '#6D28D9',
        };
      case 'pkg-couple-silver':
        return {
          cardBg: '#FFF1F2',
          cardBorder: '#FECDD3',
          iconName: 'account-heart-outline',
          iconColor: '#BE123C',
          iconBg: '#FFE4E6',
          accentColor: '#BE123C',
        };
      case 'vac-cervavac':
        return {
          cardBg: '#EFF6FF',
          cardBorder: '#BFDBFE',
          iconName: 'needle',
          iconColor: '#1D4ED8',
          iconBg: '#DBEAFE',
          accentColor: '#1D4ED8',
        };
      case 'vac-flu':
        return {
          cardBg: '#FFF7ED',
          cardBorder: '#FED7AA',
          iconName: 'shield-check-outline',
          iconColor: '#C2410C',
          iconBg: '#FFEDD5',
          accentColor: '#EA580C',
        };
      default:
        return {
          cardBg: '#ECFEFF',
          cardBorder: '#A5F3FC',
          iconName: 'shield-plus-outline',
          iconColor: '#00838F',
          iconBg: '#CFFAFE',
          accentColor: '#00838F',
        };
    }
  }, []);

  const coupleHealthPackages: RecommendedTestItem[] = useMemo(
    () => [
      {
        id: 'pkg-couple-gold',
        title: 'Couples Comprehensive Full Body',
        subtitle: 'Contains 42 tests',
        reportTime: 'Report in 7 hrs',
        price: 1999,
        originalPrice: 3999,
        rpPrice: 1699,
        discountBadge: '50%off',
        imageSource: PackagesImg1,
        SvgComponent: PackagesImg1Svg,
        hasCartButton: true,
      },
      {
        id: 'pkg-couple-silver',
        title: 'Couples Essential Wellness',
        subtitle: 'Contains 30 tests',
        reportTime: 'Report in 7 hrs',
        price: 1499,
        originalPrice: 2999,
        rpPrice: 1299,
        discountBadge: '50%off',
        imageSource: PackagesImg2,
        SvgComponent: PackagesImg2Svg,
        hasCartButton: true,
      },
    ],
    [],
  );

  const vaccinationHealthPackages: RecommendedTestItem[] = useMemo(
    () => [
      {
        id: 'vac-cervavac',
        title: 'Cervavac Home Vaccination',
        subtitle: 'Contains 1 dose',
        reportTime: 'Home visit in 2 hrs',
        price: 2300,
        originalPrice: 2899,
        rpPrice: 2050,
        discountBadge: '20%off',
        imageSource: Tests1Img,
        SvgComponent: Tests1Svg,
        hasCartButton: true,
      },
      {
        id: 'vac-flu',
        title: 'Quadrivalent Flu Vaccine',
        subtitle: 'Contains 1 dose',
        reportTime: 'Home visit in 2 hrs',
        price: 1499,
        originalPrice: 1999,
        rpPrice: 1299,
        discountBadge: '25%off',
        imageSource: Tests2Img,
        SvgComponent: Tests2Svg,
        hasCartButton: true,
      },
    ],
    [],
  );

  const allHealthPackages = useMemo(
    () => [
      vaccinationHealthPackages[1],
      coupleHealthPackages[1],
      coupleHealthPackages[0],
      ...recommendedTests.slice(0, 2),
      vaccinationHealthPackages[0],
    ],
    [recommendedTests, coupleHealthPackages, vaccinationHealthPackages],
  );

  const displayedHealthPackages = useMemo(() => {
    if (activeHealthPkgFilter === 'Couples') {
      return coupleHealthPackages;
    }
    if (activeHealthPkgFilter === 'Home Vaccination') {
      return vaccinationHealthPackages;
    }
    return allHealthPackages;
  }, [
    activeHealthPkgFilter,
    coupleHealthPackages,
    vaccinationHealthPackages,
    allHealthPackages,
  ]);

  const healthPkgCarouselWidth = Math.round(availableWidth * 0.84);

  const renderHealthPackageCard = useCallback(
    (item: RecommendedTestItem, cardWidth?: number) => {
      const visual = getHealthPkgVisual(item.id);
      return (
        <View
          key={item.id}
          style={[
            styles.healthPkgCard,
            {
              backgroundColor: visual.cardBg,
              borderColor: visual.cardBorder,
            },
            cardWidth ? { width: cardWidth } : null,
          ]}
        >
          <View
            style={[
              styles.healthPkgTopStrip,
              { backgroundColor: visual.accentColor },
            ]}
          />

          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.healthPkgCardBody}
            onPress={() => {
              setIsAllHealthPackagesVisible(false);
              handleOpenTestDetails(item);
            }}
          >
            <View
              style={[
                styles.healthPkgIconBox,
                { backgroundColor: visual.iconBg },
              ]}
            >
              <MaterialCommunityIcons
                name={visual.iconName as any}
                size={24}
                color={visual.iconColor}
              />
            </View>

            <View style={styles.healthPkgInfoCol}>
              <View style={styles.healthPkgTitleRow}>
                <Text style={styles.healthPkgTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.discountBadge ? (
                  <View style={styles.healthPkgDiscountPill}>
                    <Text style={styles.healthPkgDiscountText}>
                      {item.discountBadge.toUpperCase()}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.healthPkgMetaRow}>
                <View style={styles.healthPkgMetaChip}>
                  <MaterialCommunityIcons
                    name="test-tube"
                    size={13}
                    color={visual.iconColor}
                  />
                  <Text style={styles.healthPkgMetaChipText}>
                    {item.subtitle}
                  </Text>
                </View>

                {item.reportTime ? (
                  <View style={styles.healthPkgEtaChip}>
                    <MaterialCommunityIcons
                      name="clock-fast"
                      size={13}
                      color={visual.iconColor}
                    />
                    <Text
                      style={[
                        styles.healthPkgEtaChipText,
                        { color: visual.iconColor },
                      ]}
                    >
                      {item.reportTime}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.healthPkgDivider} />

          <View style={styles.healthPkgFooter}>
            <View style={styles.healthPkgPriceCol}>
              <View style={styles.healthPkgPriceLine}>
                <Text style={styles.healthPkgPriceNow}>₹{item.price}</Text>
                <Text style={styles.healthPkgPriceOld}>
                  ₹{item.originalPrice}
                </Text>
              </View>
              <View style={styles.healthPkgRpRow}>
                <MaterialCommunityIcons
                  name="crown-outline"
                  size={13}
                  color={visual.iconColor}
                />
                <Text
                  style={[styles.healthPkgRpText, { color: visual.iconColor }]}
                >
                  RP Price ₹{item.rpPrice}
                </Text>
              </View>
            </View>

            <View style={styles.healthPkgActionsRow}>
              <TouchableOpacity
                activeOpacity={0.82}
                style={styles.healthPkgCartBtn}
                onPress={() => {
                  setIsAllHealthPackagesVisible(false);
                  handleOpenRecommendedBooking(item);
                }}
              >
                <MaterialCommunityIcons
                  name="cart-outline"
                  size={18}
                  color="#00838F"
                />
              </TouchableOpacity>

              <PressScaleCard
                reduceMotion={isReduceMotionEnabled}
                style={styles.healthPkgBookBtn}
                onPress={() => {
                  setIsAllHealthPackagesVisible(false);
                  handleOpenRecommendedBooking(item);
                }}
              >
                <Text style={styles.healthPkgBookBtnText}>Book</Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={15}
                  color="#FFFFFF"
                />
              </PressScaleCard>
            </View>
          </View>
        </View>
      );
    },
    [
      getHealthPkgVisual,
      handleOpenTestDetails,
      handleOpenRecommendedBooking,
      isReduceMotionEnabled,
    ],
  );

  const cartTotalPrice = useMemo(() => {
    if (cartItems.length === 0) return 0;
    const allCatalog = [...recommendedTests, ...mostBookedTestsList];
    const itemsSum = cartItems.reduce((acc, id) => {
      const found = allCatalog.find(t => t.id === id);
      const count = patientCounts[id] || 1;
      return acc + (found ? found.price * count : 300 * count);
    }, 0);
    return itemsSum + 38;
  }, [cartItems, patientCounts, recommendedTests, mostBookedTestsList]);

  // Checkup packages
  const packageItems: PackageCheckupItem[] = useMemo(
    () => [
      {
        id: 'pkg-gold',
        title: 'Comprehensive Gold Full Body Checkup with Smart Report',
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 389,
        SvgComponent: PackagesImg1Svg,
        imageSource: PackagesImg1,
        category: 'packages',
      },
      {
        id: 'pkg-silver',
        title: 'Comprehensive Silver Full Body Checkup with Smart Report',
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 389,
        SvgComponent: PackagesImg2Svg,
        imageSource: PackagesImg2,
        category: 'packages',
      },
      {
        id: 'pkg-platinum',
        title: 'Comprehensive Platinum Full Body Checkup with Smart Report',
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 389,
        SvgComponent: Packages3Svg,
        imageSource: Packages3Img,
        category: 'packages',
      },
      {
        id: 'pkg-diamond',
        title: 'Comprehensive Diamond Full Body Checkup with Smart Report',
        subtitle: 'Contains 21 tests',
        reportTime: 'Report in 7 hrs',
        price: 300,
        originalPrice: 389,
        SvgComponent: PackagesImg4Svg,
        imageSource: PackagesImg4,
        category: 'packages',
      },
    ],
    [],
  );

  // Test items for "Tests" tab filter (exact 4 cards from mockup using tests1-4)
  const testItems: PackageCheckupItem[] = useMemo(
    () => [
      {
        id: 'test-lipid',
        title: 'Lipid profile',
        subtitle: 'Contains 8 tests',
        price: 400,
        originalPrice: 389,
        SvgComponent: Tests1Svg,
        imageSource: Tests1Img,
        category: 'tests',
      },
      {
        id: 'test-thyroid',
        title: 'Thyroid Profile Total',
        subtitle: 'Contains 2 tests',
        price: 400,
        originalPrice: 389,
        SvgComponent: Tests2Svg,
        imageSource: Tests2Img,
        category: 'tests',
      },
      {
        id: 'test-vitamind',
        title: 'Vitamin D (25-hydroxy)',
        subtitle: 'Contains 21 tests',
        price: 709,
        originalPrice: 389,
        SvgComponent: Tests3Svg,
        imageSource: Tests3Img,
        category: 'tests',
      },
      {
        id: 'test-diabetes',
        title: 'Diabetes Screening',
        subtitle: 'Contains 2 tests',
        price: 400,
        originalPrice: 389,
        SvgComponent: Tests4Svg,
        imageSource: Tests4Img,
        category: 'tests',
      },
    ],
    [],
  );

  const getCheckupTierVisual = useCallback(
    (id: string): { badge: string; iconName: string } => {
      switch (id) {
        case 'pkg-gold':
          return { badge: 'GOLD', iconName: 'crown' };
        case 'pkg-silver':
          return { badge: 'SILVER', iconName: 'medal-outline' };
        case 'pkg-platinum':
          return { badge: 'PLATINUM', iconName: 'star-four-points' };
        case 'pkg-diamond':
          return { badge: 'DIAMOND', iconName: 'diamond-stone' };
        case 'test-lipid':
          return { badge: 'CARDIAC', iconName: 'heart-pulse' };
        case 'test-thyroid':
          return { badge: 'HORMONE', iconName: 'molecule' };
        case 'test-vitamind':
          return { badge: 'VITAMIN', iconName: 'white-balance-sunny' };
        default:
          return { badge: 'GLUCOSE', iconName: 'water-check-outline' };
      }
    },
    [],
  );

  // Vaccination at Home items
  const vaccinationItems: VaccinationItem[] = useMemo(
    () => [
      {
        id: 'cervavac',
        title: 'Cervavac Vaccine',
        subtitle: '(Vaccination at Home)',
        testCount: 'Contains 1 test',
        price: 2300,
        SvgComponent: Vaccination1Svg,
      },
      {
        id: 'gardasil',
        title: 'Gardasil Vaccine',
        subtitle: '(Vaccination at Home)',
        testCount: 'Contains 1 test',
        price: 4034,
        SvgComponent: Vaccination2Svg,
      },
      {
        id: 'shingrix',
        title: 'Shingrix Vaccine',
        subtitle: '(Vaccination at Home)',
        testCount: 'Contains 1 test',
        price: 10509,
        SvgComponent: Vaccination3Svg,
      },
      {    
        id: 'prevenar',
        title: 'Prevenar 13 Vaccine',
        subtitle: '(Vaccination at Home)',
        testCount: 'Contains 1 test',
        price: 4012,
        SvgComponent: Vaccination4Svg,
      },
    ],
    [],
  );

  // All Scans items
  const scanItems: ScanItem[] = useMemo(
    () => [
      {
        id: 'ultrasound',
        title: 'Ultrasound',
        SvgComponent: Scan1Svg,
        onPressRoute: 'BookAppointment',
      },
      {
        id: 'ecg',
        title: 'ECG',
        SvgComponent: Scan2Svg,
        onPressRoute: 'BookAppointment',
      },
      {
        id: 'echo',
        title: 'Echo Test',
        SvgComponent: Scan3Svg,
        onPressRoute: 'BookAppointment',
      },
      {
        id: 'ct-scan',
        title: 'CT Scan',
        SvgComponent: Scan4Svg,
        onPressRoute: 'BookAppointment',
      },
      {
        id: 'x-ray',
        title: 'X-Ray',
        SvgComponent: Scan5Svg,
        onPressRoute: 'BookAppointment',
      },
      {
        id: 'mri',
        title: 'MRI',
        SvgComponent: Scan6Svg,
        onPressRoute: 'BookAppointment',
      },
    ],
    [],
  );

  const displayedCheckups = useMemo(() => {
    const list = activeCheckupTab === 'Packages' ? packageItems : testItems;
    if (!searchQuery.trim()) return list;
    return list.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()),
    );
  }, [activeCheckupTab, packageItems, testItems, searchQuery]);

  const displayedVaccinations = useMemo(() => {
    if (!searchQuery.trim()) return vaccinationItems;
    return vaccinationItems.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()),
    );
  }, [vaccinationItems, searchQuery]);

  const displayedScans = useMemo(() => {
    if (!searchQuery.trim()) return scanItems;
    return scanItems.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()),
    );
  }, [scanItems, searchQuery]);

  const handleCategoryPress = useCallback(
    (item: CategoryItemData) => {
      navigation.navigate('LabTestsPackagesScreen', { initialCategory: item.id });
    },
    [navigation],
  );

  const handleScanPress = useCallback(
    (scan: ScanItem) => {
      if (scan.onPressRoute) {
        navigation.navigate(scan.onPressRoute);
      } else {
        navigation.navigate('BookAppointment');
      }
    },
    [navigation],
  );

  // Section 7: Checkups for Fever
  const feverCheckups: FeverCheckupItem[] = useMemo(
    () => [
      {
        id: 'fever_1',
        title: 'Fever Checkup-\nDengue, Malaria &\nTyphoid',
        testsCountText: 'Contains 50 tests',
        price: 1100,
        originalPrice: 1220,
        image: Fever1Img,
      },
      {
        id: 'fever_2',
        title: 'Viral Flu Panel',
        testsCountText: 'Contains 6 tests',
        price: 4034,
        originalPrice: 5034,
        image: Fever2Img,
      },
      {
        id: 'fever_3',
        title: 'Fever Checkup-Malaria\n& Typhoid',
        testsCountText: 'Contains 46 tests',
        price: 549,
        image: Fever3Img,
      },
      {
        id: 'fever_4',
        title: 'Dengue Fever',
        testsCountText: 'Contains 1 test',
        price: 600,
        image: Fever4Img,
      },
    ],
    [],
  );

  // Section 8: Holistic Women Care
  const womenCareItems: WomenCareItem[] = useMemo(
    () => [
      { id: 'wcare_1', title: 'PMOS', image: WomenCCard1Img },
      { id: 'wcare_2', title: 'Fertility', image: WomenCCard2Img },
      { id: 'wcare_3', title: 'Bad Obstetric\nHistory', image: WomenCCard3Img },
      { id: 'wcare_4', title: 'Pregnancy\nTests', image: WomenCCard4Img },
      { id: 'wcare_5', title: 'Pregnancy\nPackages', image: WomenCCard5Img },
      { id: 'wcare_6', title: 'Pregnancy\nUltasound', image: WomenCCard6Img },
      { id: 'wcare_7', title: 'Postpartum\nCare', image: WomenCCard7Img },
      { id: 'wcare_8', title: 'Menopause', image: WomenCCard8Img },
    ],
    [],
  );

  const displayedFeverCheckups = useMemo(() => {
    if (!searchQuery.trim()) return feverCheckups;
    return feverCheckups.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()),
    );
  }, [feverCheckups, searchQuery]);

  const displayedWomenCare = useMemo(() => {
    if (!searchQuery.trim()) return womenCareItems;
    return womenCareItems.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase().trim()),
    );
  }, [womenCareItems, searchQuery]);

  const handleBookFever = useCallback(
    (item: FeverCheckupItem) => {
      Alert.alert(
        'Book Test',
        `Book "${item.title.replace(/\n/g, ' ')}" for ₹${item.price}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Book Now',
            onPress: () => {
              navigation.navigate('BookAppointment');
            },
          },
        ],
      );
    },
    [navigation],
  );

  const handleWomenCarePress = useCallback(
    (item: WomenCareItem) => {
      navigation.navigate('LabTestsPackagesScreen', { initialCategory: 'women' });
    },
    [navigation],
  );

  // Banner Slides #1 (Same rich plum/violet/amethyst/cobalt design & colors with RewardsPlanner Labs data)
  const topPromoSlides: PromoSlideItem[] = useMemo(
    () => [
      {
        id: 'slide-verified-phlebo',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Labs',
        title: 'TRUST SEALED:\n100% Verified Phlebotomists',
        subtitle: '40-point hygiene & pain-free sample pickup',
        ctaText: 'Book safely',
        ctaVariant: 'white',
        colors: ['#6A2449', '#772B54'],
        glowColor: 'rgba(175, 92, 136, 0.42)',
        visualVariant: 'phlebo',
        onPress: () => handleOpenRecommendedBooking(recommendedTests[0]),
      },
      {
        id: 'slide-live-track',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Labs',
        title: 'See every step live!',
        subtitle: 'Track cold-chain sample transit & reports from our Pune Smart Lab',
        ctaText: 'Watch tour',
        ctaVariant: 'white',
        colors: ['#5C1F72', '#692784'],
        glowColor: 'rgba(155, 86, 184, 0.40)',
        visualVariant: 'liveTrack',
        onPress: handleFullBodyPackages,
      },
      {
        id: 'slide-nabl-partner',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Labs',
        title: 'NABL certified labs*',
        subtitle: 'ensuring 99.9% clinical accuracy across all partner panels',
        ctaText: 'Read more',
        ctaVariant: 'dark',
        footnote: '*Refer to partner lab scope for accredited tests.',
        colors: ['#733F8D', '#804B9C'],
        glowColor: 'rgba(181, 128, 210, 0.42)',
        visualVariant: 'medal',
        onPress: () => handleCategoryPress(categories[0]),
      },
      {
        id: 'slide-cap-automated',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Labs',
        title: 'Central Reference Lab\nis ISO & CAP Accredited',
        ctaText: 'Read more',
        ctaVariant: 'white',
        colors: ['#0960AC', '#0E6CC0'],
        glowColor: 'rgba(84, 168, 238, 0.42)',
        visualVariant: 'accredited',
        onPress: handleUploadPrescription,
      },
    ],
    [
      handleOpenRecommendedBooking,
      recommendedTests,
      handleFullBodyPackages,
      handleCategoryPress,
      categories,
      handleUploadPrescription,
    ],
  );

  // Banner Slides #2 (Cold-Chain Vaccines, Fever Express & Family Bundle in the same showcase style)
  const midPromoSlides: PromoSlideItem[] = useMemo(
    () => [
      {
        id: 'slide-vaccines',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Care',
        title: 'Cold-Chain Certified\nHome Vaccination',
        subtitle: 'Zero nurse visit fee • Certified 2°C–8°C storage kits',
        ctaText: 'Book Dose',
        ctaVariant: 'white',
        colors: ['#0960AC', '#0E6CC0'],
        glowColor: 'rgba(84, 168, 238, 0.42)',
        visualVariant: 'coldChain',
        onPress: () => handleBookAppointment('Home Vaccination'),
      },
      {
        id: 'slide-fever-express',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Express',
        title: 'Dengue, Malaria &\nTyphoid Rapid Panel',
        subtitle: 'Morning pickup • Smart digital reports ready in 6–7 hrs',
        ctaText: 'Book Panel',
        ctaVariant: 'white',
        colors: ['#6A2449', '#772B54'],
        glowColor: 'rgba(175, 92, 136, 0.42)',
        visualVariant: 'express',
        onPress: () => handleBookFever(feverCheckups[0]),
      },
      {
        id: 'slide-family-combo',
        brandPrefix: 'RP HEALTH',
        brandSuffix: 'Rewards',
        title: 'Add 2+ Family Members\n& Unlock Extra 30% OFF',
        subtitle: 'Instant group savings plus ₹100 RP Coins on checkout',
        ctaText: 'Book Combo',
        ctaVariant: 'dark',
        footnote: '*Applies automatically when adding 2+ patients.',
        colors: ['#733F8D', '#804B9C'],
        glowColor: 'rgba(181, 128, 210, 0.42)',
        visualVariant: 'family',
        onPress: () => handleOpenRecommendedBooking(recommendedTests[1]),
      },
    ],
    [
      handleBookAppointment,
      handleBookFever,
      feverCheckups,
      handleOpenRecommendedBooking,
      recommendedTests,
    ],
  );

  const availableOffers = useMemo(
    () => [
      {
        code: 'RPHEALTH20',
        badge: 'MOST POPULAR',
        title: 'Flat 20% OFF',
        desc: 'Extra ₹150 off on 1st Lab Order',
        color: '#00838F',
        bg: '#E0F7FA',
        border: '#80DEEA',
        icon: 'ticket-percent' as const,
      },
      {
        code: 'RPCOINS100',
        badge: 'RP REWARDS',
        title: 'Earn ₹100 Coins',
        desc: 'Cashback coins on tests ₹250+',
        color: '#B45309',
        bg: '#FFFBEB',
        border: '#FDE68A',
        icon: 'crown' as const,
      },
      {
        code: 'FAMILY30',
        badge: 'GROUP SAVER',
        title: 'Extra 30% OFF',
        desc: 'Valid on 2 or more patients',
        color: '#1D4ED8',
        bg: '#EFF6FF',
        border: '#BFDBFE',
        icon: 'account-group-outline' as const,
      },
      {
        code: 'UPI150',
        badge: 'BANK / UPI',
        title: '₹150 Cashback',
        desc: 'Pay via UPI on orders ₹799+',
        color: '#00838F',
        bg: '#F0FDFA',
        border: '#99F6E4',
        icon: 'wallet-outline' as const,
      },
    ],
    [],
  );

  const handleSelectOffer = useCallback((code: string, title: string) => {
    setAppliedOfferCode(code);
    Alert.alert('Offer Selected', `${code} (${title}) will apply at checkout.`);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FDF6CE" />

      {/* Screen container */}
      <View style={styles.container}>
        <ScrollView
          ref={scrollViewRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                Math.max(insets.bottom, 16) + (cartItems.length > 0 ? 84 : 28),
            },
          ]}
        >
          {/* TOP CLINICAL CANVAS: #FAEDA080 HEADER + SEARCH/CART + QUICK ACTIONS */}
          <View
            style={[
              styles.topClinicalCanvas,
              { paddingTop: Math.max(insets.top, 8) + 6 },
            ]}
          >
            {/* TOP HEADER (Back Button + Time Greeting + First Name like Health Home Screen) */}
            <View style={styles.header}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.backHeaderBtn}
                onPress={() => navigation.goBack()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name="chevron-left"
                  size={24}
                  color="#111827"
                />
              </TouchableOpacity>

              <View style={styles.userInfoCol}>
                <Text style={styles.greetingSub}>{timeGreeting},</Text>
                <Text style={styles.greetingName} numberOfLines={1}>
                  {customerFirstName}
                </Text>
              </View>

              <View style={styles.headerActions}>
                {/* Notification Button */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.actionCircleBtn}
                  onPress={() => (navigation as any).navigate('Notification')}
                >
                  <MaterialCommunityIcons
                    name="bell-outline"
                    size={22}
                    color="#111827"
                  />
                  {hasUnreadNotification && <View style={styles.notificationDot} />}
                </TouchableOpacity>

                {/* Wallet Circle Button */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.walletCircleBtn}
                  onPress={() => (navigation as any).navigate('WalletHistory')}
                >
                  <WalletSvg width={19} height={19} />
                  <Text style={styles.walletAmountText} numberOfLines={1}>
                    {walletBalance}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* SEARCH BAR + CART CIRCLE */}
            <View style={styles.searchCartRow}>
              <View style={styles.searchBar}>
                <MaterialCommunityIcons
                  name="magnify"
                  size={22}
                  color="#1E293B"
                  style={styles.searchIcon}
                />
                <View style={styles.searchInputWrap}>
                  {searchQuery.length === 0 && (
                    <Text
                      pointerEvents="none"
                      style={styles.searchRichPlaceholder}
                      numberOfLines={1}
                    >
                      Search for{' '}
                      <Text style={styles.searchRichPlaceholderHighlight}>
                        Tests
                      </Text>
                    </Text>
                  )}
                  <TextInput
                    style={styles.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    returnKeyType="search"
                  />
                </View>
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setSearchQuery('')}
                    style={styles.clearSearchBtn}
                  >
                    <MaterialCommunityIcons
                      name="close-circle"
                      size={18}
                      color="#94A3B8"
                    />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.cartCircleBtn}
                onPress={() => handleBookAppointment()}
              >
                <MaterialCommunityIcons
                  name="cart-outline"
                  size={22}
                  color="#1E293B"
                />
                {cartItems.length > 0 && (
                  <View style={styles.cartHeaderBadge}>
                    <Text style={styles.cartHeaderBadgeText}>
                      {cartItems.length}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* HEADER QUICK BAR: Health | Call us  Whatsapp  Centres */}
            <View style={styles.headerQuickBar}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.headerQuickHealthItem}
                onPress={() => navigation.navigate('Home')}
              >
                <HealthIconSvg width={50} height={50} />
                <Text style={styles.headerQuickHealthLabel}>Health</Text>
              </TouchableOpacity>

              <View style={styles.headerQuickDivider} />

              <View style={styles.headerQuickActionsRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.headerQuickActionItem}
                  onPress={handleBookViaCall}
                >
                  <View style={styles.headerQuickCircle}>
                    <HeaderIcon3Svg width={22} height={22} />
                  </View>
                  <Text style={styles.headerQuickActionLabel}>Call us</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.headerQuickActionItem}
                  onPress={handleBookViaWhatsapp}
                >
                  <View style={styles.headerQuickCircle}>
                    <HeaderIcon2Svg width={24} height={24} />
                  </View>
                  <Text style={styles.headerQuickActionLabel}>Whatsapp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.headerQuickActionItem}
                  onPress={handleOpenCentres}
                >
                  <View style={styles.headerQuickCircle}>
                    <HeaderIcon1Svg width={24} height={24} />
                  </View>
                  <Text style={styles.headerQuickActionLabel}>Centres</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.mainBodyCanvas}>
            {/* SECTION 1: CHECKUP CATEGORIES */}
            <View style={styles.checkupCatSection}>
              <Text style={styles.checkupCatHeading}>Checkup Categories</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.checkupCatScrollWrap}
                contentContainerStyle={styles.checkupCatScrollRow}
              >
                {checkupCategories.map(cat => {
                  const IconComp = (cat as any).SvgComponent;
                  const imgSrc = (cat as any).imageSource;
                  const circleBg = (cat as any).circleBg;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      activeOpacity={0.82}
                      style={styles.checkupCatItem}
                      onPress={cat.onPress}
                    >
                      <View
                        style={[
                          styles.checkupCatIconWrap,
                          circleBg ? { backgroundColor: circleBg } : null,
                        ]}
                      >
                        {imgSrc ? (
                          <Image
                            source={imgSrc}
                            style={styles.checkupCatPngIcon}
                            resizeMode="contain"
                          />
                        ) : IconComp ? (
                          <IconComp width={68} height={68} />
                        ) : null}
                      </View>
                      <Text style={styles.checkupCatLabel} numberOfLines={1}>
                        {cat.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* SECTION 2: MOST BOOKED TESTS (Exact Image 2) */}
            <View style={styles.mostBookedBand}>
              <View style={styles.mostBookedHeaderRow}>
                <Text style={styles.mostBookedHeading}>Most Booked Tests</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.mostBookedViewAllBtn}
                  onPress={() => navigation.navigate('MostBookedTestsScreen')}
                >
                  <Text style={styles.mostBookedViewAllText}>View all</Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={16}
                    color="#374151"
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.mostBookedScrollContent}
              >
                {mostBookedTestsList.map(test => {
                  const isAdded = cartItems.includes(test.id);
                  return (
                    <TouchableOpacity
                      key={test.id}
                      activeOpacity={0.92}
                      style={[styles.mostBookedCard, { width: mostBookedCardWidth }]}
                      onPress={() => handleOpenTestDetails(test)}
                    >
                      <Text style={styles.mostBookedTitle} numberOfLines={2}>
                        {test.title}
                      </Text>

                      <View style={styles.mostBookedMetaRow}>
                        <View style={styles.mostBookedMetaCol}>
                          <MaterialCommunityIcons
                            name="dna"
                            size={20}
                            color="#111827"
                          />
                          <View>
                            <Text style={styles.mostBookedMetaLabel}>
                              INCLUDES
                            </Text>
                            <Text style={styles.mostBookedMetaVal}>
                              {test.parameters}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.mostBookedMetaCol}>
                          <MaterialCommunityIcons
                            name="file-document-outline"
                            size={20}
                            color="#111827"
                          />
                          <View>
                            <Text style={styles.mostBookedMetaLabel}>
                              REPORTS IN
                            </Text>
                            <Text style={styles.mostBookedMetaVal}>
                              {test.reportsIn}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.mostBookedPriceFooter}>
                        <View>
                          <View style={styles.mostBookedOldPriceRow}>
                            <Text style={styles.mostBookedOldPrice}>
                              ₹{test.originalPrice}
                            </Text>
                            <View style={styles.mostBookedDiscountPill}>
                              <Text style={styles.mostBookedDiscountText}>
                                {test.discountText}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.mostBookedNewPrice}>
                            ₹{test.price}
                          </Text>
                        </View>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          style={styles.mostBookedAddBtn}
                          onPress={() => handleToggleMostBookedCart(test.id)}
                        >
                          <MaterialCommunityIcons
                            name={isAdded ? 'check' : 'plus'}
                            size={17}
                            color="#FFFFFF"
                          />
                          <Text style={styles.mostBookedAddText}>
                            {isAdded ? 'Added' : 'Add'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* SECTION 3: FOR VITAL BODY PARTS (Exact Image 3) */}
            <View style={styles.vitalBodySection}>
              <Text style={styles.sectionHeadingPlain}>For Vital Body Parts</Text>
              <View style={styles.vitalBodyGrid}>
                {vitalBodyParts.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.82}
                    style={styles.vitalBodyItem}
                    onPress={() =>
                      navigation.navigate('VitalBodyPartScreen', {
                        partId: item.id,
                        title: item.title,
                      })
                    }
                  >
                    <View style={styles.vitalBodyCircle}>
                      <VitalBodyPartIcon id={item.id} size={42} />
                    </View>
                    <Text style={styles.vitalBodyLabel} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* SECTION 4: FOR CONDITIONS (Simple Icon Cards) */}
            <View style={styles.conditionsSection}>
              <Text style={styles.sectionHeadingPlain}>For Conditions</Text>
              <View style={styles.conditionsGrid}>
                {conditionCards.map(cond => (
                  <TouchableOpacity
                    key={cond.id}
                    activeOpacity={0.85}
                    style={[
                      styles.conditionCardWrap,
                      { width: conditionCardWidth },
                    ]}
                    onPress={() =>
                      navigation.navigate('LabTestsPackagesScreen', {
                        initialCategory: cond.cat,
                      })
                    }
                  >
                    <View
                      style={[
                        styles.conditionIconBadge,
                        { backgroundColor: cond.iconBg },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={cond.iconName as any}
                        size={22}
                        color={cond.iconColor}
                      />
                    </View>
                    <View style={styles.conditionTextCol}>
                      <Text style={styles.conditionCardTitle} numberOfLines={1}>
                        {cond.title}
                      </Text>
                      <Text
                        style={styles.conditionCardSubtitle}
                        numberOfLines={1}
                      >
                        {cond.subtitle}
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={18}
                      color="#94A3B8"
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* SECTION 5: MEDICAL TESTS (Exact Image 5) */}
            <View style={styles.medicalTestsSection}>
              <Text style={styles.sectionHeadingPlain}>Medical Tests</Text>
              <View style={styles.medicalTestsGrid}>
                {medicalTestsList.map(test => {
                  const ScanSvg = test.SvgComponent;
                  const imgHeight = Math.round(medTestCardWidth * 0.92);
                  const topRadius = Math.round(medTestCardWidth * 0.46);
                  return (
                    <TouchableOpacity
                      key={test.id}
                      activeOpacity={0.86}
                      style={[
                        styles.medicalTestItem,
                        { width: medTestCardWidth },
                      ]}
                      onPress={() =>
                        navigation.navigate('LabTestsPackagesScreen', {
                          initialCategory: 'scanning',
                        })
                      }
                    >
                      <View
                        style={[
                          styles.medicalTestImgArch,
                          {
                            height: imgHeight,
                            borderTopLeftRadius: topRadius,
                            borderTopRightRadius: topRadius,
                          },
                        ]}
                      >
                        <ScanSvg
                          width="100%"
                          height="100%"
                          preserveAspectRatio="xMidYMid slice"
                        />
                      </View>
                      <View style={styles.medicalTestLabelPill}>
                        <Text
                          style={styles.medicalTestLabelText}
                          numberOfLines={1}
                        >
                          {test.title}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* SECTION 6: HEALTH PACKAGES */}
            <View style={styles.healthPackagesSection}>
              <View style={styles.healthPkgHeaderRow}>
                <Text style={styles.mostBookedHeading}>Health Packages</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.mostBookedViewAllBtn}
                  onPress={() => setIsAllHealthPackagesVisible(true)}
                >
                  <Text style={styles.mostBookedViewAllText}>View all</Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={16}
                    color="#374151"
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.healthPkgFilterRow}>
                {(['All', 'Couples', 'Home Vaccination'] as const).map(tab => {
                  const isActive = activeHealthPkgFilter === tab;
                  return (
                    <TouchableOpacity
                      key={tab}
                      activeOpacity={0.85}
                      style={[
                        styles.healthPkgFilterPill,
                        isActive && styles.healthPkgFilterPillActive,
                      ]}
                      onPress={() => setActiveHealthPkgFilter(tab)}
                    >
                      <Text
                        style={[
                          styles.healthPkgFilterText,
                          isActive && styles.healthPkgFilterTextActive,
                        ]}
                      >
                        {tab}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.healthPkgScrollContent}
              >
                {displayedHealthPackages.map(item =>
                  renderHealthPackageCard(item, healthPkgCarouselWidth),
                )}
              </ScrollView>
            </View>

            {/* MOST BOOKED HEALTH CHECKUPS */}
            <View ref={checkupsSectionRef} style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={styles.sectionTitle}>Most Booked Health Checkups</Text>
                  <Text style={styles.sectionSubtitle}>
                    Special package offers & smart report checkups
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.sectionActionLink}
                  onPress={handleFullBodyPackages}
                >
                  <Text style={styles.sectionActionLinkText}>See All</Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>

              {/* Animated Segmented Pill Switcher */}
              <View style={styles.segmentedTrack}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.segmentedActivePill,
                    { transform: [{ translateX: checkupTabTranslateX }] },
                  ]}
                />
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.segmentedTabBtn}
                  onPress={() => setActiveCheckupTab('Packages')}
                >
                  <Text
                    style={[
                      styles.segmentedTabText,
                      activeCheckupTab === 'Packages' && styles.segmentedTabTextActive,
                    ]}
                  >
                    Packages ({packageItems.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.segmentedTabBtn}
                  onPress={() => setActiveCheckupTab('Tests')}
                >
                  <Text
                    style={[
                      styles.segmentedTabText,
                      activeCheckupTab === 'Tests' && styles.segmentedTabTextActive,
                    ]}
                  >
                    Tests ({testItems.length})
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Checkup Cards 2x2 Grid (Clean White Cards with Subtle Top Badges) */}
              <View style={styles.checkupGrid}>
                {displayedCheckups.map(item => {
                  const tier = getCheckupTierVisual(item.id);
                  const savings =
                    item.originalPrice > item.price
                      ? item.originalPrice - item.price
                      : 0;
                  return (
                    <View
                      key={item.id}
                      style={[styles.checkupTierCard, { width: twoColCardWidth }]}
                    >
                      <View style={styles.checkupTierBody}>
                        <View>
                          <View style={styles.checkupTierTopRow}>
                            <View style={styles.checkupTierBadgePill}>
                              <MaterialCommunityIcons
                                name={tier.iconName as any}
                                size={12}
                                color="#00838F"
                              />
                              <Text style={styles.checkupTierBadgeText}>
                                {tier.badge}
                              </Text>
                            </View>
                            {savings > 0 ? (
                              <View style={styles.checkupTierSaveTag}>
                                <Text style={styles.checkupTierSaveText}>
                                  -₹{savings}
                                </Text>
                              </View>
                            ) : (
                              <View style={styles.checkupTierSaveTag}>
                                <Text style={styles.checkupTierSaveText}>
                                  TOP
                                </Text>
                              </View>
                            )}
                          </View>

                          <Text
                            style={[
                              styles.checkupTierTitle,
                              item.category === 'tests' &&
                                styles.checkupTierTitleShort,
                            ]}
                            numberOfLines={item.category === 'tests' ? 2 : 3}
                          >
                            {item.title}
                          </Text>

                          <View style={styles.checkupTierSpecs}>
                            <View style={styles.checkupTierSpecRow}>
                              <MaterialCommunityIcons
                                name="check-circle-outline"
                                size={13}
                                color="#00838F"
                              />
                              <Text
                                style={styles.checkupTierSpecText}
                                numberOfLines={1}
                              >
                                {item.subtitle}
                              </Text>
                            </View>
                            {item.reportTime ? (
                              <View style={styles.checkupTierSpecRow}>
                                <MaterialCommunityIcons
                                  name="lightning-bolt-outline"
                                  size={13}
                                  color="#D97706"
                                />
                                <Text
                                  style={styles.checkupTierSpecText}
                                  numberOfLines={1}
                                >
                                  {item.reportTime}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <View>
                          <View style={styles.checkupTierDivider} />

                          <View style={styles.checkupTierPriceRow}>
                            <Text style={styles.checkupTierPrice}>
                              ₹{item.price}
                            </Text>
                            {item.originalPrice > item.price ? (
                              <Text style={styles.checkupTierOldPrice}>
                                ₹{item.originalPrice}
                              </Text>
                            ) : null}
                          </View>

                          <PressScaleCard
                            reduceMotion={isReduceMotionEnabled}
                            style={styles.checkupTierCtaPill}
                            onPress={() => handleBookAppointment(item.title)}
                          >
                            <Text style={styles.checkupTierCtaText}>
                              Book Now
                            </Text>
                            <MaterialCommunityIcons
                              name="chevron-right"
                              size={15}
                              color="#FFFFFF"
                            />
                          </PressScaleCard>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* VACCINATION AT HOME */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={styles.sectionTitle}>Vaccination at Home</Text>
                  <Text style={styles.sectionSubtitle}>
                    Safe cold-chain vaccines administered by certified nurses
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalCarouselRow}
              >
                {displayedVaccinations.map(item => {
                  const SvgImage = item.SvgComponent;
                  return (
                    <View
                      key={item.id}
                      style={[styles.carouselCard, { width: carouselCardWidth }]}
                    >
                      <View style={styles.carouselImageContainer}>
                        <SvgImage
                          width="100%"
                          height="100%"
                          preserveAspectRatio="xMidYMid slice"
                        />
                      </View>

                      <View style={styles.cardContent}>
                        <View>
                          <Text style={styles.cardTitle} numberOfLines={2}>
                            {item.title}
                          </Text>
                          <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                          <Text style={styles.cardReportTime}>{item.testCount}</Text>
                        </View>

                        <View>
                          <View style={styles.cardHairlineDivider} />
                          <View style={styles.priceRow}>
                            <Text style={styles.priceBold}>
                              ₹{item.price.toLocaleString('en-IN')}
                            </Text>
                            <Text style={styles.doseUnitText}>/ dose</Text>
                          </View>

                          <PressScaleCard
                            reduceMotion={isReduceMotionEnabled}
                            style={styles.emeraldOutlineBtn}
                            onPress={() => handleBookAppointment(item.title)}
                          >
                            <Text style={styles.emeraldOutlineBtnText}>
                              Book Dose
                            </Text>
                          </PressScaleCard>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* CHECKUPS FOR FEVER */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={styles.sectionTitle}>Checkups for Fever</Text>
                  <Text style={styles.sectionSubtitle}>
                    Quick screening for Dengue, Malaria, Typhoid & Viral Flu
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalCarouselRow}
              >
                {displayedFeverCheckups.map(item => (
                  <View
                    key={item.id}
                    style={[styles.carouselCard, { width: carouselCardWidth }]}
                  >
                    <View style={styles.feverImageContainer}>
                      <Image
                        source={item.image}
                        style={styles.feverImage}
                        resizeMode="cover"
                      />
                    </View>

                    <View style={styles.cardContent}>
                      <View>
                        <Text style={styles.feverCardTitle} numberOfLines={2}>
                          {item.title.replace(/\n/g, ' ')}
                        </Text>
                        <View style={styles.parameterRow}>
                          <View style={styles.parameterChip}>
                            <Text style={styles.parameterChipText}>
                              {item.testsCountText}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View>
                        <View style={styles.cardHairlineDivider} />
                        <View style={styles.feverPriceRow}>
                          <Text style={styles.feverPriceText}>₹{item.price}</Text>
                          {item.originalPrice && (
                            <Text style={styles.feverOriginalPriceText}>
                              ₹{item.originalPrice}
                            </Text>
                          )}
                        </View>

                        <PressScaleCard
                          reduceMotion={isReduceMotionEnabled}
                          style={styles.emeraldOutlineBtn}
                          onPress={() => handleBookFever(item)}
                        >
                          <Text style={styles.emeraldOutlineBtnText}>
                            Book Panel
                          </Text>
                        </PressScaleCard>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* HOLISTIC WOMEN CARE */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={styles.sectionTitle}>Holistic Women Care</Text>
                  <Text style={styles.sectionSubtitle}>
                    Specialized hormone, fertility & maternal screening
                  </Text>
                </View>
              </View>

              <View style={styles.womenCareGrid}>
                {displayedWomenCare.map(item => (
                  <PressScaleCard
                    key={item.id}
                    reduceMotion={isReduceMotionEnabled}
                    style={[styles.womenCareItem, { width: womenCareItemWidth }]}
                    onPress={() => handleWomenCarePress(item)}
                  >
                    <View style={styles.womenCareHalo}>
                      <View style={styles.womenCareCircle}>
                        <Image
                          source={item.image}
                          style={styles.womenCareImage}
                          resizeMode="cover"
                        />
                      </View>
                    </View>
                    <Text style={styles.womenCareTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                  </PressScaleCard>
                ))}
              </View>
            </View>

            {/* CLINICAL ASSURANCE FOOTER */}
            <View style={styles.trustFooterCard}>
              <View style={styles.trustFooterCol}>
                <View style={styles.trustFooterIconCircle}>
                  <MaterialCommunityIcons
                    name="shield-check-outline"
                    size={20}
                    color="#00838F"
                  />
                </View>
                <Text style={styles.trustFooterTitle}>100% NABL</Text>
                <Text style={styles.trustFooterSub}>Certified Labs</Text>
              </View>

              <View style={styles.trustFooterDivider} />

              <View style={styles.trustFooterCol}>
                <View style={styles.trustFooterIconCircle}>
                  <MaterialCommunityIcons
                    name="stethoscope"
                    size={20}
                    color="#00838F"
                  />
                </View>
                <Text style={styles.trustFooterTitle}>MD Verified</Text>
                <Text style={styles.trustFooterSub}>Smart Reports</Text>
              </View>

              <View style={styles.trustFooterDivider} />

              <View style={styles.trustFooterCol}>
                <View style={styles.trustFooterIconCircle}>
                  <MaterialCommunityIcons
                    name="home-heart"
                    size={20}
                    color="#00838F"
                  />
                </View>
                <Text style={styles.trustFooterTitle}>Free Pickup</Text>
                <Text style={styles.trustFooterSub}>Safe & Hygienic</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>

      {/* STICKY BOTTOM CART BAR */}
      {cartItems.length > 0 && (
        <View
          style={[
            styles.stickyCartBar,
            { paddingBottom: Math.max(insets.bottom, 10) + 6 },
          ]}
        >
          <View style={styles.stickyCartLeft}>
            <Text style={styles.stickyCartCountText}>
              {cartItems.length} item(s) added
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.stickyCartPriceRow}
              onPress={() => navigation.navigate('BookAppointment')}
            >
              <Text style={styles.stickyCartPriceText}>₹{cartTotalPrice}</Text>
              <View style={styles.stickyCartChevronBadge}>
                <MaterialCommunityIcons name="chevron-up" size={13} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.stickyCartButton}
            onPress={handleGoToCart}
          >
            <Text style={styles.stickyCartButtonText}>Go to Cart</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* REPORT DELIVERY BOTTOM SHEET MODAL */}
      <Modal
        visible={isDeliveryModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseDeliveryModal}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdropTouchable}
            activeOpacity={1}
            onPress={handleCloseDeliveryModal}
          />
          <View
            style={[
              styles.bottomSheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            {/* Floating Close Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.sheetFloatingCloseBtn}
              onPress={handleCloseDeliveryModal}
            >
              <MaterialCommunityIcons name="close" size={20} color="#111827" />
            </TouchableOpacity>

            {/* Title and Subtitle */}
            <Text style={styles.sheetTitle}>Report Delivery</Text>
            <Text style={styles.sheetSubtitle}>
              Get your reports delivered faster than normal time.
            </Text>

            {/* Delivery Options Row */}
            <View style={styles.deliveryOptionsRow}>
              {/* Faster Delivery Option */}
              <TouchableOpacity
                activeOpacity={0.88}
                style={[
                  styles.deliveryCard,
                  selectedDeliveryOption === 'faster' && styles.deliveryCardActive,
                ]}
                onPress={() => setSelectedDeliveryOption('faster')}
              >
                <View style={styles.deliveryCardHeader}>
                  <Text style={styles.deliveryCardTitle}>Faster Delivery</Text>
                  <View
                    style={[
                      styles.radioOuter,
                      selectedDeliveryOption === 'faster' && styles.radioOuterActive,
                    ]}
                  >
                    {selectedDeliveryOption === 'faster' && (
                      <View style={styles.radioInner} />
                    )}
                  </View>
                </View>
                <Text style={styles.fasterDeliveryTime}>7 hrs</Text>
                <View style={styles.deliveryDivider} />
                <Text style={styles.deliveryPriceText}>
                  <Text style={styles.deliveryPriceBold}>₹29 </Text>per patient
                </Text>
              </TouchableOpacity>

              {/* Standard Delivery Option */}
              <TouchableOpacity
                activeOpacity={0.88}
                style={[
                  styles.deliveryCard,
                  selectedDeliveryOption === 'standard' && styles.deliveryCardActive,
                ]}
                onPress={() => setSelectedDeliveryOption('standard')}
              >
                <View style={styles.deliveryCardHeader}>
                  <Text style={styles.deliveryCardTitle}>Standard Delivery</Text>
                  <View
                    style={[
                      styles.radioOuter,
                      selectedDeliveryOption === 'standard' && styles.radioOuterActive,
                    ]}
                  >
                    {selectedDeliveryOption === 'standard' && (
                      <View style={styles.radioInner} />
                    )}
                  </View>
                </View>
                <Text style={styles.standardDeliveryTime}>10 hrs</Text>
                <View style={styles.deliveryDivider} />
                <Text style={styles.deliveryPriceText}>
                  <Text style={styles.deliveryPriceBold}>₹29 </Text>per patient
                </Text>
              </TouchableOpacity>
            </View>

            {/* Refundable banner */}
            <View style={styles.deliveryBanner}>
              <Text style={styles.deliveryBannerText}>
                Charge is refundable if report is delayed
              </Text>
            </View>

            {/* Add To Cart button */}
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.addToCartBtn}
              onPress={handleAddToCart}
            >
              <Text style={styles.addToCartBtnText}>ADD TO CART</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SELECT NUMBER OF PATIENTS BOTTOM SHEET MODAL */}
      <Modal
        visible={isPatientModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsPatientModalVisible(false)}
      >
        <View style={styles.patientModalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdropTouchable}
            activeOpacity={1}
            onPress={() => setIsPatientModalVisible(false)}
          />
          <View
            style={[
              styles.patientSheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            {/* Title */}
            <Text style={styles.patientSheetTitle}>
              Select your number of patients
            </Text>
            <View style={styles.patientSheetHeaderDivider} />

            {/* Patient options 1 to 5 */}
            {[1, 2, 3, 4, 5].map(num => {
              const currentCount = selectedPatientItem
                ? patientCounts[selectedPatientItem.id] || 1
                : 1;
              const isSelected = currentCount === num;
              return (
                <TouchableOpacity
                  key={num}
                  activeOpacity={0.7}
                  style={styles.patientOptionRow}
                  onPress={() => {
                    if (selectedPatientItem) {
                      setPatientCounts(prev => ({
                        ...prev,
                        [selectedPatientItem.id]: num,
                      }));
                    }
                    setIsPatientModalVisible(false);
                  }}
                >
                  <Text style={styles.patientOptionNumber}>{num}</Text>
                  <View
                    style={[
                      styles.patientRadioCircle,
                      isSelected && styles.patientRadioCircleActive,
                    ]}
                  >
                    {isSelected && (
                      <MaterialCommunityIcons
                        name="check"
                        size={14}
                        color="#FFFFFF"
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={styles.patientSheetBottomDivider} />

            {/* Remove Action */}
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.patientRemoveBtn}
              onPress={() => {
                if (selectedPatientItem) {
                  setCartItems(prev =>
                    prev.filter(id => id !== selectedPatientItem.id),
                  );
                  setPatientCounts(prev => {
                    const copy = { ...prev };
                    delete copy[selectedPatientItem.id];
                    return copy;
                  });
                }
                setIsPatientModalVisible(false);
              }}
            >
              <MaterialCommunityIcons
                name="delete-outline"
                size={19}
                color="#EF4444"
              />
              <Text style={styles.patientRemoveBtnText}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ======================================================== */}
      {/* FULL-SCREEN TEST DETAILS OVERLAY (Images 2, 3, 4) */}
      {/* ======================================================== */}
      {isTestDetailsVisible && selectedTestDetails && (
        <View style={styles.testDetailsOverlay}>
          <SafeAreaView style={styles.testDetailsSafeArea} edges={['top', 'bottom']}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* Header: < Back Arrow, Title, Cart Icon */}
            <View style={styles.testDetailsHeader}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.testDetailsBackBtn}
                onPress={() => setIsTestDetailsVisible(false)}
              >
                <MaterialCommunityIcons name="chevron-left" size={28} color="#111827" />
              </TouchableOpacity>
              <Text style={styles.testDetailsHeaderTitle} numberOfLines={1}>
                {selectedTestDetails.title}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.testDetailsCartBtn}
                onPress={handleGoToCart}
              >
                <MaterialCommunityIcons name="cart-outline" size={22} color="#111827" />
                {cartItems.length > 0 && (
                  <View style={styles.testDetailsCartBadge}>
                    <Text style={styles.testDetailsCartBadgeText}>{cartItems.length}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.testDetailsScrollContent,
                { paddingBottom: Math.max(insets.bottom, 16) + 24 },
              ]}
            >
              {/* Hero Image Container */}
              <View style={styles.testDetailsHeroContainer}>
                <Image
                  source={selectedTestDetails.imageSource || (selectedTestDetails.title.includes('CBC') ? CbcImg : LftImg)}
                  style={styles.testDetailsHeroImage}
                  resizeMode="cover"
                />
              </View>

              {/* Title & Favorite / Share Actions Row */}
              <View style={styles.testDetailsTitleRow}>
                <View style={styles.testDetailsTitleCol}>
                  <Text style={styles.testDetailsTitle}>{selectedTestDetails.title}</Text>
                  <Text style={styles.testDetailsSubtitle}>{selectedTestDetails.subtitle}</Text>
                </View>
                <View style={styles.testDetailsActionIconsRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={styles.testDetailsCircleIconBtn}
                    onPress={() => setIsDetailsFavorite(prev => !prev)}
                  >
                    <MaterialCommunityIcons
                      name={isDetailsFavorite ? 'heart' : 'heart-outline'}
                      size={19}
                      color={isDetailsFavorite ? '#EF4444' : '#374151'}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={styles.testDetailsCircleIconBtn}
                    onPress={() => {
                      Alert.alert('Share Test', `Share ${selectedTestDetails.title} with friends and family.`);
                    }}
                  >
                    <MaterialCommunityIcons
                      name="share-variant"
                      size={19}
                      color="#374151"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Price Row: ₹300 ₹389 [50%off] */}
              <View style={styles.testDetailsPriceRow}>
                <Text style={styles.testDetailsPriceBold}>₹{selectedTestDetails.price}</Text>
                <Text style={styles.testDetailsPriceStrikethrough}>
                  ₹{selectedTestDetails.originalPrice}
                </Text>
                <View style={styles.testDetailsDiscountBadge}>
                  <Text style={styles.testDetailsDiscountBadgeText}>
                    {selectedTestDetails.discountBadge || '50%off'}
                  </Text>
                </View>
              </View>

              {/* Action Button 1: Add to Cart */}
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.testDetailsAddToCartBtn}
                onPress={() => {
                  const targetId = selectedTestDetails.id;
                  setCartItems(prev => (prev.includes(targetId) ? prev : [...prev, targetId]));
                  setPatientCounts(prev => ({ ...prev, [targetId]: prev[targetId] || 1 }));
                  Alert.alert('Cart Updated', `${selectedTestDetails.title} has been added to your cart.`);
                }}
              >
                <MaterialCommunityIcons name="cart-outline" size={19} color="#111827" />
                <Text style={styles.testDetailsAddToCartText}>Add to Cart</Text>
              </TouchableOpacity>

              {/* Action Button 2: RP Price ₹250 | Book Now */}
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.testDetailsBookNowBtn}
                onPress={() => handleOpenRecommendedBooking(selectedTestDetails)}
              >
                <View style={styles.testDetailsBookNowLeft}>
                  <Text style={styles.testDetailsBookNowRpLabel}>
                    RP Price ₹{selectedTestDetails.rpPrice || 250}
                  </Text>
                </View>
                <View style={styles.testDetailsBookNowDivider} />
                <View style={styles.testDetailsBookNowRight}>
                  <Text style={styles.testDetailsBookNowRightText}>Book Now</Text>
                </View>
              </TouchableOpacity>

              {/* Section 1: Test Description */}
              <Text style={styles.testDetailsSectionTitle}>Test Description</Text>
              <Text style={styles.testDetailsDescriptionText}>
                {selectedTestDetails.title.includes('CBC')
                  ? 'A Complete Blood Count (CBC) is a routine blood test that measures red blood cells, white blood cells, haemoglobin, and platelets. It helps assess your overall health and detect conditions such as anaemia, infections, inflammation, and other blood-related disorders.'
                  : 'A Liver Function Test (LFT) is a routine diagnostic test that assesses how well your liver is functioning. It measures enzymes, proteins, and substances in the blood to detect conditions like liver damage, fatty liver, hepatitis, and other liver-related disorders.'}
              </Text>

              {/* Section 2: Why take this test? */}
              <Text style={styles.testDetailsSectionTitle}>Why take this test?</Text>
              {(selectedTestDetails.title.includes('CBC')
                ? [
                    'Monitor your overall health.',
                    'Detect signs of anaemia and infections.',
                    'Evaluate blood cell levels.',
                    'Investigate symptoms such as fatigue, weakness, and fever.',
                  ]
                : [
                    'Monitor your overall liver health.',
                    'Detect signs of liver inflammation or infection.',
                    'Evaluate enzymes and protein levels.',
                    'Investigate symptoms such as jaundice, nausea, and abdominal swelling.',
                  ]
              ).map((bullet, idx) => (
                <View key={idx} style={styles.testDetailsBulletRow}>
                  <Text style={styles.testDetailsBulletDot}>•</Text>
                  <Text style={styles.testDetailsBulletText}>{bullet}</Text>
                </View>
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      )}

      {/* ======================================================== */}
      {/* 1. MULTI-STEP TEST BOOKING BOTTOM SHEET MODAL (Images 2, 3, 4) */}
      {/* ======================================================== */}
      <Modal
        visible={bookingStep !== null}
        transparent={true}
        animationType="fade"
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

            {/* STEP 1: TEST DETAILS & SELECT NUMBER OF PERSONS (Image 5) */}
            {bookingStep === 1 && (
              <View style={styles.stepContentContainer}>
                <View>
                  <Text style={styles.stepSheetTitle}>Test Details</Text>
                  <Text style={styles.stepSheetSubtitle}>
                    Select the number of people taking the test
                  </Text>

                  {/* Test Card */}
                  <View style={styles.stepTestCard}>
                    <Image
                      source={bookingTest?.imageSource || CbcImg}
                      style={styles.stepTestThumbnail}
                      resizeMode="cover"
                    />
                    <View style={styles.stepTestCardBody}>
                      <Text style={styles.stepTestName}>
                        {bookingTest?.title.includes('CBC')
                          ? 'CBC Blood Test'
                          : bookingTest?.title || 'CBC Blood Test'}
                      </Text>
                      <Text style={styles.stepTestSubtitle}>
                        {bookingTest?.subtitle || 'Contains 21 Tests'}
                      </Text>
                      <Text style={styles.stepTestPrice}>
                        ₹{bookingTest?.rpPrice || 250}
                      </Text>
                    </View>
                  </View>

                  {/* Stepper Row: No:of persons */}
                  <View style={styles.stepperRow}>
                    <Text style={styles.stepperLabel}>No:of persons</Text>
                    <View style={styles.stepperContainer}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        style={styles.stepperBtn}
                        onPress={() => setPersonCount(prev => Math.max(0, prev - 1))}
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color="#374151"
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
                          color="#374151"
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
                      ₹{(bookingTest?.rpPrice || 250) * (personCount === 0 ? 1 : personCount)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={styles.stepContinueBtn}
                    onPress={() => setBookingStep(2)}
                  >
                    <Text style={styles.stepContinueBtnText}>Continue</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 2: TEST DETAILS - LOCATION, DATE & TIME (Image 3) */}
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
                  {/* Selected Test Card with Edit Patient Button */}
                  <View style={styles.stepTestCard}>
                    <Image
                      source={bookingTest?.imageSource || CbcImg}
                      style={styles.stepTestThumbnail}
                      resizeMode="cover"
                    />
                    <View style={styles.stepTestCardBody}>
                      <Text style={styles.stepTestName}>
                        {bookingTest?.title.includes('CBC')
                          ? 'CBC Blood Test'
                          : bookingTest?.title || 'CBC Blood Test'}
                      </Text>
                      <Text style={styles.stepTestSubtitle}>
                        {personCount === 0 ? 1 : personCount} Patient{(personCount === 0 ? 1 : personCount) > 1 ? 's' : ''}
                      </Text>
                      <Text style={styles.stepTestPrice}>
                        ₹{(bookingTest?.rpPrice || 250) * (personCount === 0 ? 1 : personCount)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      style={styles.editPatientBtn}
                      onPress={() => setBookingStep(1)}
                    >
                      <MaterialCommunityIcons
                        name="pencil-outline"
                        size={13}
                        color="#00838F"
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
                        color="#00838F"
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
                  <Text style={styles.stepSectionHeader}>Preferred Date & Time</Text>
                  <View style={styles.dateTimeRow}>
                    {/* Date Card */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.dateTimeCard}
                      onPress={handleToggleDate}
                    >
                      <View style={styles.dateTimeCardHeader}>
                        <MaterialCommunityIcons
                          name="calendar-month-outline"
                          size={15}
                          color="#00838F"
                        />
                        <Text style={styles.dateTimeTitle}>Select Date</Text>
                      </View>
                      <Text style={styles.dateTimeValue}>{selectedDate}</Text>
                    </TouchableOpacity>

                    {/* Time Card */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.dateTimeCard}
                      onPress={handleToggleTimeSlot}
                    >
                      <View style={styles.dateTimeCardHeader}>
                        <MaterialCommunityIcons
                          name="clock-outline"
                          size={15}
                          color="#00838F"
                        />
                        <Text style={styles.dateTimeTitle}>Select Time</Text>
                      </View>
                      <Text style={styles.dateTimeValue}>{selectedTimeSlot}</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>

                {/* Bottom Bar: Total Price + Proceed Button */}
                <View style={styles.stepBottomBar}>
                  <View style={styles.stepBottomPriceCol}>
                    <Text style={styles.stepBottomPriceLabel}>Total Price</Text>
                    <Text style={styles.stepBottomPriceValue}>
                      ₹{(bookingTest?.rpPrice || 250) * (personCount === 0 ? 1 : personCount)}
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

            {/* STEP 3: BILL SUMMARY & PAYMENT (Image 4) */}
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
                  {/* Selected Test Card */}
                  <View style={styles.stepTestCard}>
                    <Image
                      source={bookingTest?.imageSource || CbcImg}
                      style={styles.stepTestThumbnail}
                      resizeMode="cover"
                    />
                    <View style={styles.stepTestCardBody}>
                      <Text style={styles.stepTestName}>
                        {bookingTest?.title.includes('CBC')
                          ? 'CBC Blood Test'
                          : bookingTest?.title || 'CBC Blood Test'}
                      </Text>
                      <Text style={styles.stepTestSubtitle}>
                        {personCount === 0 ? 1 : personCount} Patient{(personCount === 0 ? 1 : personCount) > 1 ? 's' : ''}
                      </Text>
                      <Text style={styles.stepTestPrice}>
                        ₹{(bookingTest?.rpPrice || 250) * (personCount === 0 ? 1 : personCount)}
                      </Text>
                    </View>
                  </View>

                  {/* Section: Payment Details (matching attached mockup media_1796026399212_fe09f4dd.png) */}
                  <Text style={styles.stepSectionHeader}>Payment Details</Text>

                  {/* Use RP Points Row with Toggle Switch */}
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

                  {/* Horizontal Divider */}
                  <View style={styles.stepBillDivider} />

                  {/* Original Price */}
                  <View style={styles.billPriceRow}>
                    <Text style={styles.billPriceLabel}>Original Price</Text>
                    <Text style={styles.billPriceValue}>
                      ₹{(bookingTest?.originalPrice || 389) * (personCount === 0 ? 1 : personCount)}
                    </Text>
                  </View>

                  {/* RP Discount */}
                  <View style={styles.billPriceRow}>
                    <Text style={styles.billPriceLabel}>RP Discount</Text>
                    <Text style={styles.billDiscountValue}>50%</Text>
                  </View>

                  {/* Horizontal Divider */}
                  <View style={styles.stepBillDivider} />

                  {/* Total Payable */}
                  <View style={styles.billTotalRow}>
                    <Text style={styles.billTotalLabel}>Total Payable</Text>
                    <Text style={styles.billTotalValue}>
                      ₹{useRpPoints
                        ? Math.max(0, ((bookingTest?.price || 300) * (personCount === 0 ? 1 : personCount)) - 139)
                        : (bookingTest?.price || 300) * (personCount === 0 ? 1 : personCount)}
                    </Text>
                  </View>

                  {/* You will earn coins banner (Yellow / Amber) */}
                  <View style={styles.coinsEarnedBanner}>
                    <Text style={styles.coinsEarnedText}>
                      You will earn ₹100.00 coins
                    </Text>
                  </View>
                </ScrollView>

                {/* Full Width Pay Button */}
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={styles.payFullWidthBtn}
                  onPress={handleConfirmPay}
                >
                  <Text style={styles.payFullWidthBtnText}>
                    Pay ₹{useRpPoints
                      ? Math.max(0, ((bookingTest?.price || 300) * (personCount === 0 ? 1 : personCount)) - 139)
                      : (bookingTest?.price || 300) * (personCount === 0 ? 1 : personCount)}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ======================================================== */}
      {/* 2. BOOKING CONFIRMED FULL SCREEN MODAL (Confetti + Checkmark UI) */}
      {/* ======================================================== */}
      <Modal
        visible={isConfirmedScreenVisible}
        transparent={false}
        animationType="slide"
        onRequestClose={() => {
          setIsConfirmedScreenVisible(false);
          setIsTestDetailsVisible(false);
        }}
      >
        <SafeAreaView style={styles.confirmedSafeArea} edges={['top', 'bottom']}>
          <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

          {/* Celebratory Paper Confetti Layer (3-4s burst from top & upper corners behind content) */}
          <BookingConfettiOverlay
            active={isConfirmedScreenVisible}
            reduceMotion={isReduceMotionEnabled}
            runId={confettiRunId}
            screenWidth={screenWidth}
            screenHeight={screenHeight}
          />

          {/* Header with Back Arrow (above confetti layer) */}
          <View style={styles.confirmedHeader}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.confirmedBackBtn}
              onPress={() => {
                setIsConfirmedScreenVisible(false);
                setIsTestDetailsVisible(false);
              }}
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
            {/* Top Section: Prominent Circular Success Checkmark + Heading + Subheading */}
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

              {/* Main Heading & Subheading */}
              <Text style={styles.confirmedTitle}>
                Appointment Booked Successfully!
              </Text>
              <Text style={styles.confirmedSubtitle}>
                Your appointment has been confirmed. Get ready for your visit.
              </Text>
            </View>

            {/* Middle Section: Clean Confirmation Card */}
            <View style={styles.confirmedMiddleSection}>
              <Text style={styles.bookingDetailsHeading}>Booking Details</Text>
              <View style={styles.bookingDetailsCard}>
                {/* Header row with test thumbnail and name */}
                <View style={styles.bookingCardHeaderRow}>
                  <Image
                    source={confirmedBookingData?.test.imageSource || CbcImg}
                    style={styles.bookingCardThumbnail}
                    resizeMode="cover"
                  />
                  <View style={styles.bookingCardHeaderTexts}>
                    <Text style={styles.bookingCardTitle}>
                      {confirmedBookingData?.test.title.includes('CBC')
                        ? 'Complete Blood Test'
                        : confirmedBookingData?.test.title || 'Complete Blood Test'}
                    </Text>
                    <Text style={styles.bookingCardSubtitle}>
                      Diagnostic Lab Appointment
                    </Text>
                  </View>
                </View>

                <View style={styles.bookingDetailsDivider} />

                {/* Doctor / Specialist Details */}
                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="doctor"
                      size={18}
                      color="#00838F"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Doctor</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    Dr. Ananya Sharma (Pathologist)
                  </Text>
                </View>

                {/* Date */}
                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="calendar-month-outline"
                      size={18}
                      color="#00838F"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Date</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    {confirmedBookingData?.date || '28 Nov 2026'}
                  </Text>
                </View>

                {/* Time */}
                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="clock-outline"
                      size={18}
                      color="#00838F"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Time</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>
                    {confirmedBookingData?.time || '08:30 AM'}
                  </Text>
                </View>

                {/* Patient */}
                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="account-outline"
                      size={18}
                      color="#00838F"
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

                {/* Payment Status */}
                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="currency-inr"
                      size={18}
                      color="#00838F"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Payment Status</Text>
                  </View>
                  <Text style={styles.bookingDetailStatusPaid}>Paid</Text>
                </View>

                {/* Collection Type */}
                <View style={styles.bookingDetailRow}>
                  <View style={styles.bookingDetailLabelWithIcon}>
                    <MaterialCommunityIcons
                      name="map-marker-outline"
                      size={18}
                      color="#00838F"
                      style={styles.bookingDetailIcon}
                    />
                    <Text style={styles.bookingDetailLabel}>Collection Type</Text>
                  </View>
                  <Text style={styles.bookingDetailValue}>Home Collection</Text>
                </View>
              </View>
            </View>

            {/* Bottom Section: Back to Home Button */}
            <View style={styles.confirmedBottomSection}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.backToHomeButton}
                onPress={() => {
                  setIsConfirmedScreenVisible(false);
                  setIsTestDetailsVisible(false);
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

      {/* ALL HEALTH PACKAGES MODAL (View All) */}
      <Modal
        visible={isAllHealthPackagesVisible}
        animationType="slide"
        onRequestClose={() => setIsAllHealthPackagesVisible(false)}
      >
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
          <View style={styles.allPkgModalHeader}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.backHeaderBtn}
              onPress={() => setIsAllHealthPackagesVisible(false)}
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={24}
                color="#111827"
              />
            </TouchableOpacity>
            <Text style={styles.allPkgModalTitle}>All Health Packages</Text>
            <View style={styles.allPkgHeaderSpacer} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.allPkgModalScroll,
              { paddingBottom: Math.max(insets.bottom, 20) + 16 },
            ]}
          >
            {allHealthPackages.map(item => renderHealthPackageCard(item))}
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
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingTop: 0,
  },
  topClinicalCanvas: {
    backgroundColor: '#FAEDA080',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  mainBodyCanvas: {
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },

  /* HEADER */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  backHeaderBtn: {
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
  userInfoCol: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
  },
  greetingSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 16,
  },
  greetingName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  walletCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DCEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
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
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  walletAmountText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#111827',
    marginTop: 1,
  },

  /* SEARCH BAR + CART CIRCLE */
  searchCartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInputWrap: {
    flex: 1,
    justifyContent: 'center',
    position: 'relative',
    height: '100%',
  },
  searchRichPlaceholder: {
    position: 'absolute',
    left: 0,
    right: 0,
    fontSize: 14.5,
    fontWeight: '400',
    color: '#374151',
  },
  searchRichPlaceholderHighlight: {
    fontWeight: '700',
    color: '#F74619',
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#111827',
    paddingVertical: 0,
    backgroundColor: 'transparent',
  },
  clearSearchBtn: {
    padding: 4,
  },
  cartCircleBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  cartHeaderBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#F74619',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartHeaderBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* HEADER QUICK BAR: Health | Call us  Whatsapp  Centres */
  headerQuickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  headerQuickHealthItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 16,
  },
  headerQuickHealthLabel: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
    marginTop: 4,
  },
  headerQuickDivider: {
    width: 1.5,
    height: 44,
    backgroundColor: 'rgba(17, 24, 39, 0.14)',
    marginRight: 6,
  },
  headerQuickActionsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  headerQuickActionItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerQuickCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  headerQuickActionLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#111827',
    marginTop: 6,
  },

  sectionHeadingPlain: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },

  /* SECTION 1: CHECKUP CATEGORIES */
  checkupCatSection: {
    marginTop: 20,
    marginBottom: 16,
  },
  checkupCatHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  checkupCatScrollWrap: {
    marginHorizontal: -16,
  },
  checkupCatScrollRow: {
    paddingHorizontal: 16,
    gap: 14,
  },
  checkupCatItem: {
    width: 78,
    alignItems: 'center',
  },
  checkupCatIconWrap: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 34,
    overflow: 'hidden',
  },
  checkupCatPngIcon: {
    width: 52,
    height: 52,
  },
  checkupCatLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#111827',
    marginTop: 8,
    textAlign: 'center',
  },

  /* SECTION 2: MOST BOOKED TESTS (Image 2) */
  mostBookedBand: {
    marginHorizontal: -16,
    backgroundColor: '#EAECEF',
    paddingVertical: 18,
    marginTop: 6,
  },
  mostBookedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  mostBookedHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  mostBookedViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mostBookedViewAllText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  mostBookedScrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  mostBookedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    padding: 16,
  },
  mostBookedTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 22,
  },
  mostBookedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingRight: 8,
  },
  mostBookedMetaCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mostBookedMetaLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#4B5563',
    letterSpacing: 0.4,
  },
  mostBookedMetaVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
    marginTop: 1,
  },
  mostBookedPriceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    borderRadius: 28,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 16,
  },
  mostBookedOldPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mostBookedOldPrice: {
    fontSize: 12.5,
    color: '#4B5563',
    textDecorationLine: 'line-through',
  },
  mostBookedDiscountPill: {
    backgroundColor: '#A7D7B8',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  mostBookedDiscountText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#14532D',
  },
  mostBookedNewPrice: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  mostBookedAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#00838F',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 3,
    elevation: 2,
  },
  mostBookedAddText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* SECTION 3: FOR VITAL BODY PARTS (Image 3) */
  vitalBodySection: {
    marginTop: 24,
  },
  vitalBodyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 26,
    marginTop: 16,
  },
  vitalBodyItem: {
    width: '25%',
    alignItems: 'center',
  },
  vitalBodyCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vitalBodyLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#111827',
    marginTop: 8,
    textAlign: 'center',
  },

  /* SECTION 4: FOR CONDITIONS (Simple Icon Cards) */
  conditionsSection: {
    marginTop: 28,
  },
  conditionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
  },
  conditionCardWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 10,
  },
  conditionIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionTextCol: {
    flex: 1,
  },
  conditionCardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  conditionCardSubtitle: {
    fontSize: 11.5,
    fontWeight: '400',
    color: '#64748B',
    marginTop: 2,
  },

  /* SECTION 5: MEDICAL TESTS (Image 5) */
  medicalTestsSection: {
    marginTop: 28,
  },
  medicalTestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
    columnGap: 10,
    marginTop: 14,
  },
  medicalTestItem: {
    alignItems: 'center',
  },
  medicalTestImgArch: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  medicalTestLabelPill: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 7,
    paddingHorizontal: 6,
    marginTop: -12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  medicalTestLabelText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
  },

  /* SECTION 6: HEALTH PACKAGES */
  healthPackagesSection: {
    marginHorizontal: -16,
    backgroundColor: '#EAECEF',
    paddingVertical: 18,
    marginTop: 28,
    marginBottom: 8,
  },
  healthPkgHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  healthPkgFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 14,
  },
  healthPkgFilterPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  healthPkgFilterPillActive: {
    backgroundColor: '#00838F',
    borderColor: '#00838F',
  },
  healthPkgFilterText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#111827',
  },
  healthPkgFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  healthPkgScrollContent: {
    paddingHorizontal: 16,
    gap: 12,
    paddingVertical: 2,
  },
  healthPkgCard: {
    backgroundColor: '#ECFEFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#A5F3FC',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    justifyContent: 'space-between',
  },
  healthPkgTopStrip: {
    height: 3.5,
    width: '100%',
  },
  healthPkgCardBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 12,
  },
  healthPkgIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthPkgInfoCol: {
    flex: 1,
  },
  healthPkgTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  healthPkgTitle: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 21,
  },
  healthPkgDiscountPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  healthPkgDiscountText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: 0.3,
  },
  healthPkgMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  healthPkgMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  healthPkgMetaChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  healthPkgEtaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  healthPkgEtaChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#00838F',
  },
  healthPkgDivider: {
    height: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
    marginHorizontal: 14,
  },
  healthPkgFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  healthPkgPriceCol: {
    justifyContent: 'center',
  },
  healthPkgPriceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  healthPkgPriceNow: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  healthPkgPriceOld: {
    fontSize: 12.5,
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  healthPkgRpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  healthPkgRpText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00838F',
  },
  healthPkgActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  healthPkgCartBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#A5F3FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthPkgBookBtn: {
    height: 40,
    borderRadius: 11,
    backgroundColor: '#00838F',
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  healthPkgBookBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  allPkgModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  allPkgModalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  allPkgHeaderSpacer: {
    width: 40,
  },
  allPkgModalScroll: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 14,
  },
  searchRxQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F7FA',
    borderWidth: 1,
    borderColor: '#80DEEA',
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 5,
    gap: 4,
  },
  searchRxQuickText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#00838F',
  },

  /* TOP 3 TABS WITH ANIMATED SPRING SLIDER */
  topTabsBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 4,
    position: 'relative',
  },
  topTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 10,
  },
  topTabIconBox: {
    width: 52,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  topTabIconBoxActive: {
    backgroundColor: '#E0F7FA',
  },
  topTabIcon: {
    width: 42,
    height: 38,
  },
  topTabLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  topTabLabelActive: {
    fontWeight: '700',
    color: '#00838F',
  },
  topTabSlidingTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    alignItems: 'center',
  },
  topTabSlidingIndicator: {
    width: '68%',
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: '#00838F',
  },

  /* HERO CLINICAL TRUST CARD */
  heroBannerCard: {
    borderRadius: 20,
    padding: 18,
    marginTop: 14,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  heroGlowOrbLarge: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroGlowOrbSmall: {
    position: 'absolute',
    bottom: -24,
    right: 54,
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(167, 243, 208, 0.1)',
  },
  heroBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
    marginBottom: 10,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E0F7FA',
    letterSpacing: 0.2,
  },
  heroHeadline: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  heroSubcopy: {
    fontSize: 12.5,
    color: '#B2EBF2',
    marginTop: 4,
    lineHeight: 18,
  },
  heroCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  heroPrimaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#00838F',
  },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    paddingHorizontal: 12,
    paddingVertical: 8.5,
    borderRadius: 10,
    gap: 5,
  },
  heroSecondaryBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  /* SECTIONS & SHARED HEADERS */
  section: {
    marginTop: 26,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },
  sectionActionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00838F',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 2,
  },
  sectionActionLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* SECTION 1: WHAT'S IN STORE (SQUIRCLE PODS) */
  storeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  storeItem: {
    alignItems: 'center',
  },
  storeCirclePod: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 8,
  },
  storeCircleInner: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeIconImage: {
    width: 34,
    height: 34,
  },
  storeLabelRegular: {
    fontSize: 11.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 15,
  },
  storeLabelBold: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    lineHeight: 16,
  },

  /* SECTION 2: LAB TESTS & PACKAGES (Single-row scrollable, frameless) */
  categoryScrollRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 4,
    paddingRight: 8,
    gap: 14,
  },
  categoryCard: {
    width: 74,
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: 'transparent',
  },
  categoryIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    overflow: 'hidden',
  },
  categoryCardTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
  },

  /* SECTION 3: RECOMMENDED FOR YOU (#00838F) */
  recommendedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  recommendedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    justifyContent: 'space-between',
  },
  recommendedImageContainer: {
    width: '100%',
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    position: 'relative',
  },
  recommendedCoverImage: {
    width: '100%',
    height: '100%',
  },
  recommendedBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#00838F',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderTopLeftRadius: 13,
    borderBottomRightRadius: 9,
    zIndex: 1,
  },
  recommendedBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  recommendedReportChip: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
  },
  recommendedReportChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#006064',
  },
  recommendedCardContent: {
    paddingTop: 9,
    paddingHorizontal: 2,
  },
  recommendedCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 18,
    minHeight: 36,
  },
  recommendedCardSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 3,
  },
  recommendedPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
    marginBottom: 9,
    minHeight: 30,
  },
  recommendedPriceValues: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  recommendedPriceBold: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  recommendedPriceStrikethrough: {
    fontSize: 11.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    marginLeft: 5,
  },
  recommendedCartCircleBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E0F7FA',
    borderWidth: 1,
    borderColor: '#80DEEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendedBookButton: {
    height: 40,
    borderRadius: 10,
    backgroundColor: '#00838F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  recommendedButtonLeft: {
    justifyContent: 'center',
  },
  recommendedButtonRpLabel: {
    fontSize: 9,
    color: '#B2EBF2',
    fontWeight: '600',
    lineHeight: 11,
  },
  recommendedButtonRpPrice: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '800',
    lineHeight: 16,
  },
  recommendedBtnDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  recommendedButtonBookText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  /* SEGMENTED SWITCHER (SECTION 4) */
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 236,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 4,
    marginBottom: 14,
    position: 'relative',
  },
  segmentedActivePill: {
    position: 'absolute',
    top: 3,
    left: 4,
    width: 114,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#00838F',
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentedTabBtn: {
    width: 114,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  segmentedTabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  segmentedTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* SECTION 4 & 5: DIAGNOSTIC PRODUCT & CAROUSEL CARDS */
  checkupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  checkupTierCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  checkupTierTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 6,
  },
  checkupTierBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  checkupTierBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  checkupTierSaveTag: {
    backgroundColor: '#E0F7FA',
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  checkupTierSaveText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#00838F',
  },
  checkupTierBody: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  checkupTierTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 18.5,
    minHeight: 55,
  },
  checkupTierTitleShort: {
    minHeight: 37,
  },
  checkupTierSpecs: {
    marginTop: 8,
    gap: 5,
  },
  checkupTierSpecRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  checkupTierSpecText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '500',
    color: '#475569',
  },
  checkupTierDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginTop: 11,
    marginBottom: 9,
  },
  checkupTierPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  checkupTierPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  checkupTierOldPrice: {
    fontSize: 11.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  checkupTierCtaPill: {
    marginTop: 10,
    height: 36,
    borderRadius: 999,
    backgroundColor: '#00838F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  checkupTierCtaText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  horizontalCarouselRow: {
    paddingVertical: 4,
    paddingRight: 8,
    gap: 12,
  },
  carouselCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  carouselImageContainer: {
    width: '100%',
    height: 138,
    backgroundColor: '#F0FDF4',
    overflow: 'hidden',
    position: 'relative',
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardImageContainer: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
    position: 'relative',
  },
  cardCoverImage: {
    width: '100%',
    height: '100%',
  },
  cardTopBadgePill: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 10,
    gap: 4,
  },
  cardTopBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#006064',
  },
  cardContent: {
    padding: 11,
    flex: 1,
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 18,
    minHeight: 36,
  },
  parameterRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  parameterChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  parameterChipText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
  },
  cardSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 15,
  },
  cardReportTime: {
    fontSize: 11.5,
    color: '#00838F',
    fontWeight: '600',
    marginTop: 4,
    lineHeight: 15,
  },
  cardHairlineDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 9,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  priceBold: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  priceStrikethrough: {
    fontSize: 11.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  doseUnitText: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  savingsPill: {
    backgroundColor: '#E0F7FA',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  savingsPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#00838F',
  },
  emeraldOutlineBtn: {
    marginTop: 10,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00838F',
    backgroundColor: '#00838F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emeraldOutlineBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  /* SECTION 6: ALL SCANS (3 COLUMNS BENTO) */
  scansGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  scanCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  scanLabelWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 27,
    paddingHorizontal: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 2,
  },
  scanLabelText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  /* SECTION 7: CHECKUPS FOR FEVER */
  feverImageContainer: {
    width: '100%',
    height: 126,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
    position: 'relative',
  },
  feverImage: {
    width: '100%',
    height: '100%',
  },
  feverCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 18,
    minHeight: 36,
  },
  feverPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  feverPriceText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  feverOriginalPriceText: {
    fontSize: 12,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },

  /* SECTION 8: HOLISTIC WOMEN CARE */
  womenCareGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  womenCareItem: {
    alignItems: 'center',
  },
  womenCareHalo: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1.5,
    borderColor: '#FBCFE8',
    backgroundColor: '#FDF2F8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  womenCareCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 31,
    overflow: 'hidden',
    backgroundColor: '#FDF2F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  womenCareImage: {
    width: '100%',
    height: '100%',
  },
  womenCareTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 15,
    minHeight: 30,
  },

  /* SECTION 9: CLINICAL ASSURANCE FOOTER */
  trustFooterCard: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
  },
  trustFooterCol: {
    flex: 1,
    alignItems: 'center',
  },
  trustFooterIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E0F7FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  trustFooterTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  trustFooterSub: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
  trustFooterDivider: {
    width: 1,
    height: 44,
    backgroundColor: '#E2E8F0',
  },

  /* PROMOTIONAL & BRANDING SLIDE CAROUSEL */
  slideCarouselWrap: {
    marginTop: 22,
  },
  slideCarouselRow: {
    paddingRight: 16,
  },
  slideBannerCard: {
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },
  slideBannerGradient: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 15,
    paddingBottom: 14,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  slideGlowOrb: {
    position: 'absolute',
    right: -28,
    bottom: -36,
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  slideHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  slideBrandTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 2,
    gap: 4,
  },
  slideBrandPrefix: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  slideBrandDivider: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.55)',
  },
  slideBrandSuffix: {
    fontSize: 10.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.92)',
  },
  slideTitle: {
    flex: 1,
    fontSize: 17.5,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  slideSubtitle: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: 17,
    marginTop: 5,
    paddingRight: 118,
  },
  slideFooterRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  slideFooterLeft: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 6,
  },
  slideFooterRight: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  slideCtaBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 2,
  },
  slideCtaBtnDark: {
    backgroundColor: '#090D16',
  },
  slideCtaText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  slideCtaTextDark: {
    color: '#FFFFFF',
  },
  slideFootnote: {
    fontSize: 9.5,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  slidePhleboMiniCard: {
    width: 118,
    height: 66,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  slidePhleboTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  slidePhleboMiniBrand: {
    fontSize: 8,
    fontWeight: '900',
    color: '#1E293B',
  },
  slidePhleboMiniSub: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#0961AD',
  },
  slidePhleboBlueStripe: {
    height: 5,
    backgroundColor: '#2563EB',
  },
  slidePhleboAvatarRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 4,
  },
  slidePhleboAvatarCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slidePhleboAvatarCenter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E0F7FA',
    borderWidth: 1,
    borderColor: '#80DEEA',
  },
  slidePhoneFrame: {
    width: 110,
    height: 68,
    borderRadius: 12,
    backgroundColor: '#1E1B2E',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    padding: 4,
    transform: [{ rotate: '-3deg' }],
  },
  slidePhoneScreen: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: '#3B2848',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  slidePhoneLabel: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.4,
  },
  slideMedalWrap: {
    width: 72,
    height: 78,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  slideMedalOuter: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F4C9B3',
    borderWidth: 1.5,
    borderColor: '#2A1137',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  slideMedalInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E9B197',
    borderWidth: 1,
    borderColor: '#2A1137',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideMedalTailsRow: {
    position: 'absolute',
    bottom: 2,
    flexDirection: 'row',
    gap: 10,
    zIndex: 1,
  },
  slideMedalTail: {
    width: 16,
    height: 28,
    backgroundColor: '#F4C9B3',
    borderWidth: 1,
    borderColor: '#2A1137',
    borderRadius: 3,
  },
  slideMedalTailLeft: {
    transform: [{ rotate: '14deg' }],
  },
  slideMedalTailRight: {
    transform: [{ rotate: '-14deg' }],
  },
  slideCapCard: {
    width: 124,
    height: 60,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  slideCapDotsCluster: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideCapTextCol: {
    flex: 1,
  },
  slideCapTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
  slideCapSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 1,
  },
  slideCapSub: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.3,
  },
  slideBadgeCardBox: {
    width: 96,
    height: 62,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 6,
  },
  slideBadgeCardLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  slideDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    gap: 6,
  },
  slideDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  slideDotActive: {
    width: 18,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00838F',
  },

  /* AVAILABLE OFFERS & INLINE CARD OFFERS */
  offersRow: {
    gap: 10,
    paddingRight: 4,
  },
  offerCouponCard: {
    width: 228,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  offerCouponTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  offerIconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    paddingRight: 6,
  },
  offerCardTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    flex: 1,
  },
  offerAppliedBadge: {
    backgroundColor: '#00838F',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  offerAppliedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  offerTapHintText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  offerCardDesc: {
    fontSize: 11.5,
    color: '#334155',
    lineHeight: 16,
    marginBottom: 9,
  },
  offerCodePill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  offerCodeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  inlineCardOfferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F7FA',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  inlineCardOfferText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#00838F',
  },

  /* PLACEHOLDER VIEWS FOR CONSULTS & INSURANCE */
  tabPlaceholderWrap: {
    paddingVertical: 36,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPlaceholderCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabPlaceholderIcon: {
    width: 72,
    height: 72,
    marginBottom: 16,
  },
  tabPlaceholderBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 12,
  },
  tabPlaceholderBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    letterSpacing: 0.8,
  },
  tabPlaceholderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  tabPlaceholderSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  specialtyChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  specialtyChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  specialtyChipText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  comingSoonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 20,
  },
  comingSoonPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#DC2626',
  },
  tabSwitchButton: {
    height: 44,
    backgroundColor: '#0F172A',
    paddingHorizontal: 24,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSwitchButtonText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  /* REPORT DELIVERY BOTTOM SHEET MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdropTouchable: {
    flex: 1,
  },
  bottomSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 22,
    minHeight: Math.round(Dimensions.get('window').height * 0.48),
    justifyContent: 'space-between',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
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
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontSize: 12.5,
    color: '#4B5563',
    marginTop: 4,
    lineHeight: 18,
  },
  deliveryOptionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  deliveryCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  deliveryCardActive: {
    borderColor: '#111827',
    borderWidth: 1.5,
    shadowOpacity: 0.08,
    elevation: 3,
  },
  deliveryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  deliveryCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 6,
    lineHeight: 17,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioOuterActive: {
    borderColor: '#111827',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#00838F',
  },
  fasterDeliveryTime: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00838F',
    marginTop: 4,
  },
  standardDeliveryTime: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
    marginTop: 4,
  },
  deliveryDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 10,
    width: '75%',
  },
  deliveryPriceText: {
    fontSize: 12,
    color: '#4B5563',
  },
  deliveryPriceBold: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
  },
  deliveryBanner: {
    backgroundColor: '#E0F7FA',
    borderRadius: 4,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryBannerText: {
    fontSize: 11.5,
    color: '#006064',
    fontWeight: '600',
    textAlign: 'center',
  },
  addToCartBtn: {
    height: 48,
    borderRadius: 8,
    backgroundColor: '#00838F',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  addToCartBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  /* STICKY BOTTOM CART BAR (#00838F & #FFFFFF) */
  stickyCartBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 10,
    zIndex: 99,
  },
  stickyCartLeft: {
    justifyContent: 'center',
  },
  stickyCartCountText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 2,
  },
  stickyCartPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stickyCartPriceText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
  },
  stickyCartChevronBadge: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyCartButton: {
    backgroundColor: '#00838F',
    borderRadius: 8,
    paddingHorizontal: 28,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  stickyCartButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  /* SELECT NUMBER OF PATIENTS MODAL */
  patientModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  patientSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
  },
  patientSheetTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    paddingBottom: 14,
  },
  patientSheetHeaderDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginBottom: 8,
  },
  patientOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  patientOptionNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  patientRadioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  patientRadioCircleActive: {
    borderColor: '#00838F',
    backgroundColor: '#00838F',
  },
  patientSheetBottomDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginTop: 8,
    marginBottom: 12,
  },
  patientRemoveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  patientRemoveBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#EF4444',
  },

  /* MULTI-STEP TEST BOOKING MODAL STYLES (Images 2, 3, 4) */
  stepModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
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
  sheetDragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 12,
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
  stepTestThumbnail: {
    width: 54,
    height: 54,
    borderRadius: 10,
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
    backgroundColor: '#E0F7FA',
  },
  editPatientText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#00838F',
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
    backgroundColor: '#00838F',
    paddingVertical: 13,
    paddingHorizontal: 38,
    borderRadius: 10,
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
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
    backgroundColor: '#E0F7FA',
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
    backgroundColor: '#00838F',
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
    color: '#10B981',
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
    backgroundColor: '#00838F',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
    shadowColor: '#00838F',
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

  /* BOOKING CONFIRMED FULL SCREEN MODAL STYLES (Confetti + Checkmark UI) */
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
    backgroundColor: 'rgba(13, 148, 136, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  successCheckInnerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#00838F',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00838F',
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
  bookingCardThumbnail: {
    width: 52,
    height: 52,
    borderRadius: 10,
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
    color: '#00838F',
  },
  backToHomeButton: {
    width: '100%',
    backgroundColor: '#00838F',
    paddingVertical: 15,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 6,
    shadowColor: '#00838F',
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

  /* FULL-SCREEN TEST DETAILS (Images 2, 3, 4) */
  testDetailsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    zIndex: 90,
  },
  testDetailsSafeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  testDetailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  testDetailsBackBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testDetailsHeaderTitle: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  testDetailsCartBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  testDetailsCartBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  testDetailsCartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  testDetailsScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  testDetailsHeroContainer: {
    width: '100%',
    height: 260,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
  },
  testDetailsHeroImage: {
    width: '100%',
    height: '100%',
  },
  testDetailsTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  testDetailsTitleCol: {
    flex: 1,
    paddingRight: 12,
  },
  testDetailsTitle: {
    fontSize: 17.5,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 3,
  },
  testDetailsSubtitle: {
    fontSize: 13.5,
    color: '#6B7280',
  },
  testDetailsActionIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  testDetailsCircleIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  testDetailsPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  testDetailsPriceBold: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
  },
  testDetailsPriceStrikethrough: {
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginLeft: 8,
    marginRight: 10,
  },
  testDetailsDiscountBadge: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  testDetailsDiscountBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  testDetailsAddToCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    height: 48,
    marginBottom: 10,
  },
  testDetailsAddToCartText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  testDetailsBookNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00838F',
    borderRadius: 12,
    height: 48,
    marginBottom: 16,
  },
  testDetailsBookNowLeft: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  testDetailsBookNowRpLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  testDetailsBookNowDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    marginHorizontal: 16,
  },
  testDetailsBookNowRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  testDetailsBookNowRightText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  testDetailsSectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
    marginTop: 12,
    marginBottom: 6,
  },
  testDetailsDescriptionText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#4B5563',
    marginBottom: 10,
  },
  testDetailsBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  testDetailsBulletDot: {
    fontSize: 15,
    color: '#4B5563',
    marginRight: 6,
    lineHeight: 20,
  },
  testDetailsBulletText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#4B5563',
    flex: 1,
  },
});
