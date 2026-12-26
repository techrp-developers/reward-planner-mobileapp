import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as SvgModule from 'react-native-svg';
import Video, { type ReactVideoSource } from 'react-native-video';
import { fs, rs } from '../../../utils/responsive';
import {
  computeCoachLayout,
  type CoachStepDefinition,
  type SpotlightRect,
  type TargetRect,
} from './dashboardCoachSteps';

const Svg = SvgModule.default;
const SvgPath = SvgModule.Path;
const SvgPolygon = SvgModule.Polygon;
const SvgCircle = SvgModule.Circle;
const SvgEllipse = SvgModule.Ellipse;
const SvgDefs = SvgModule.Defs;
const SvgLinearGradient = SvgModule.LinearGradient;
const SvgRadialGradient = SvgModule.RadialGradient;
const SvgStop = SvgModule.Stop;
const SvgG = SvgModule.G;

const HAS_SVG_PRIMITIVES = Boolean(
  Svg && SvgPath && SvgPolygon && SvgCircle,
);

const HAS_SVG_GRADIENTS = Boolean(
  SvgDefs && SvgLinearGradient && SvgRadialGradient && SvgStop && SvgG,
);

const VOICE_BUFFER_CONFIG = {
  minBufferMs: 400,
  maxBufferMs: 6000,
  bufferForPlaybackMs: 50,
  bufferForPlaybackAfterRebufferMs: 50,
} as const;

export interface DashboardCoachTourProps {
  visible: boolean;
  steps: readonly CoachStepDefinition[];
  stepIndex: number;
  targetRect: TargetRect | null;
  containerWidth?: number;
  containerHeight?: number;
  onNext: () => void;
  onBack?: () => void;
  onSkip: () => void;
  onDone: () => void;
}

function buildRoundedCutoutScrimPath(
  width: number,
  height: number,
  spot: SpotlightRect | null,
): string {
  const outer = `M0 0 H${width} V${height} H0 Z`;
  if (!spot) return outer;

  const r = Math.max(0, Math.min(spot.rx, spot.width / 2, spot.height / 2));
  const { x, y, width: w, height: h } = spot;

  if (r <= 0.5) {
    return `${outer} M${x} ${y} H${x + w} V${y + h} H${x} Z`;
  }

  const inner = [
    `M${x + r} ${y}`,
    `H${x + w - r}`,
    `A${r} ${r} 0 0 1 ${x + w} ${y + r}`,
    `V${y + h - r}`,
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
    `H${x + r}`,
    `A${r} ${r} 0 0 1 ${x} ${y + h - r}`,
    `V${y + r}`,
    `A${r} ${r} 0 0 1 ${x + r} ${y}`,
    'Z',
  ].join(' ');

  return `${outer} ${inner}`;
}

function DashboardCoachTour({
  visible,
  steps,
  stepIndex,
  targetRect,
  containerWidth,
  containerHeight,
  onNext,
  onSkip,
  onDone,
}: DashboardCoachTourProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const overlayWidth =
    containerWidth && containerWidth > 0 ? containerWidth : windowWidth;
  const overlayHeight =
    containerHeight && containerHeight > 0 ? containerHeight : windowHeight;

  const arrowMotion = useRef(new Animated.Value(0)).current;
  const haloPulse = useRef(new Animated.Value(0)).current;
  const charMotion = useRef(new Animated.Value(0)).current;
  const cloudFloat = useRef(new Animated.Value(0)).current;
  const sceneEnter = useRef(new Animated.Value(0)).current;

  const safeIndex = Math.max(
    0,
    Math.min(stepIndex, Math.max(0, steps.length - 1)),
  );
  const activeStep = steps[safeIndex];
  const isLast = safeIndex >= steps.length - 1;
  const handleAdvance = isLast ? onDone : onNext;

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onSkip();
      return true;
    });
    return () => sub.remove();
  }, [onSkip, visible]);

  useEffect(() => {
    if (!visible) return;

    arrowMotion.setValue(0);
    haloPulse.setValue(0);
    charMotion.setValue(0);
    cloudFloat.setValue(0);

    const arrowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowMotion, {
          toValue: 1,
          duration: 620,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(arrowMotion, {
          toValue: 0,
          duration: 620,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const haloLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloPulse, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(haloPulse, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const charLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(charMotion, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(charMotion, {
          toValue: 0,
          duration: 1050,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const cloudLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudFloat, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cloudFloat, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    arrowLoop.start();
    haloLoop.start();
    charLoop.start();
    cloudLoop.start();

    return () => {
      arrowLoop.stop();
      haloLoop.stop();
      charLoop.stop();
      cloudLoop.stop();
    };
  }, [arrowMotion, charMotion, cloudFloat, haloPulse, visible]);

  useEffect(() => {
    if (!visible) return;
    sceneEnter.setValue(0);
    Animated.spring(sceneEnter, {
      toValue: 1,
      tension: 110,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, [safeIndex, sceneEnter, visible]);

  const layout = useMemo(() => {
    if (!activeStep) {
      return computeCoachLayout({
        target: null,
        windowWidth: overlayWidth,
        windowHeight: overlayHeight,
        topInset: insets.top,
        bottomInset: insets.bottom,
        estimatedCardHeight: 182,
        shape: 'rounded',
      });
    }

    return computeCoachLayout({
      target: targetRect,
      windowWidth: overlayWidth,
      windowHeight: overlayHeight,
      topInset: insets.top,
      bottomInset: insets.bottom,
      estimatedCardHeight: 182,
      shape: activeStep.shape,
      spotlightInsetX: activeStep.spotlightInsetX,
      spotlightPad: activeStep.spotlightPad,
    });
  }, [
    activeStep,
    insets.bottom,
    insets.top,
    overlayHeight,
    overlayWidth,
    targetRect,
  ]);

  const voiceSource = useMemo<ReactVideoSource | null>(
    () =>
      activeStep?.voiceAudio
        ? {
            uri: activeStep.voiceAudio,
            type: 'wav',
            bufferConfig: VOICE_BUFFER_CONFIG,
          }
        : null,
    [activeStep?.voiceAudio],
  );

  if (!visible || !activeStep) {
    return null;
  }

  const arrowShiftX = layout.arrow
    ? arrowMotion.interpolate({
        inputRange: [0, 1],
        outputRange: [0, layout.arrow.dirX * 5],
      })
    : 0;
  const arrowShiftY = layout.arrow
    ? arrowMotion.interpolate({
        inputRange: [0, 1],
        outputRange: [0, layout.arrow.dirY * 5],
      })
    : 0;

  const haloOpacity = haloPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 0.44],
  });

  const cloudTranslateY = cloudFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3.5],
  });

  const charTranslateY =
    activeStep.motionType === 'bob' || activeStep.motionType === 'sway'
      ? charMotion.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -4],
        })
      : 0;
  const charTranslateX =
    activeStep.motionType === 'nudgeRight'
      ? charMotion.interpolate({ inputRange: [0, 1], outputRange: [0, 4] })
      : activeStep.motionType === 'nudgeLeft'
        ? charMotion.interpolate({ inputRange: [0, 1], outputRange: [0, -4] })
        : 0;
  const charRotate =
    activeStep.motionType === 'sway'
      ? charMotion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-2.5deg'] })
      : activeStep.motionType === 'tilt'
        ? charMotion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '3deg'] })
        : '0deg';

  const scrimPath = buildRoundedCutoutScrimPath(
    overlayWidth,
    overlayHeight,
    layout.spotlight,
  );

  const arrowPathD = layout.arrow
    ? `M${layout.arrow.startX} ${layout.arrow.startY} Q${layout.arrow.ctrlX} ${layout.arrow.ctrlY} ${layout.arrow.shaftEndX} ${layout.arrow.shaftEndY}`
    : '';

  const arrowPolygonPoints = layout.arrow
    ? `${layout.arrow.tipX},${layout.arrow.tipY} ${layout.arrow.leftWingX},${layout.arrow.leftWingY} ${layout.arrow.notchX},${layout.arrow.notchY} ${layout.arrow.rightWingX},${layout.arrow.rightWingY}`
    : '';

  const arrowAccentColor = activeStep.accentColor || '#FBBF24';

  return (
    <View
      style={styles.overlayRoot}
      accessibilityViewIsModal
      importantForAccessibility="yes"
      accessibilityLabel={`Dashboard guide, step ${safeIndex + 1} of ${steps.length}`}
    >
      {/* Dimmed Scrim with Pixel-Aligned Spotlight Cutout */}
      {HAS_SVG_PRIMITIVES ? (
        <Svg
          width={overlayWidth}
          height={overlayHeight}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <SvgPath
            d={scrimPath}
            fill="rgba(13, 18, 36, 0.76)"
            fillRule="evenodd"
          />
        </Svg>
      ) : (
        <View style={styles.fallbackScrim} pointerEvents="none" />
      )}

      {/* Step-Synced Guide Character Voice Playback */}
      {voiceSource && (
        <View pointerEvents="none" style={styles.hiddenAudioWrap}>
          <Video
            key={`${activeStep.id}-${safeIndex}`}
            source={voiceSource}
            bufferConfig={VOICE_BUFFER_CONFIG}
            paused={!visible}
            repeat={false}
            volume={1.0}
            disableFocus
            playInBackground={false}
            playWhenInactive={false}
            ignoreSilentSwitch="ignore"
            mixWithOthers="duck"
            style={styles.hiddenAudio}
            onError={err => {
              if (__DEV__) {
                console.warn('[DashboardCoachTour] Voice playback error:', err);
              }
            }}
          />
        </View>
      )}

      {/* Full-Screen Tap Target: Tap anywhere on screen to move to next step */}
      <Pressable
        style={styles.tapAnywhereLayer}
        onPress={handleAdvance}
        accessibilityRole="button"
        accessibilityLabel={
          isLast
            ? `${activeStep.message}, tap anywhere to finish dashboard guide`
            : `${activeStep.message}, tap anywhere for next step`
        }
        accessibilityHint={activeStep.voiceScript}
      />

      {/* Animated Gold Spotlight Ring */}
      {layout.spotlight && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.spotlightFrame,
            {
              left: layout.spotlight.x,
              top: layout.spotlight.y,
              width: layout.spotlight.width,
              height: layout.spotlight.height,
              borderRadius: layout.spotlight.rx,
              opacity: haloOpacity,
            },
          ]}
        />
      )}

      {/* Animated Swept Glowing Ribbon Directional Arrow */}
      {layout.arrow && HAS_SVG_PRIMITIVES && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                { translateX: arrowShiftX as any },
                { translateY: arrowShiftY as any },
              ],
            },
          ]}
        >
          <Svg width={overlayWidth} height={overlayHeight}>
            {HAS_SVG_GRADIENTS && (
              <SvgDefs>
                <SvgLinearGradient
                  id="coachRibbonArrowGrad"
                  x1={`${layout.arrow.startX}`}
                  y1={`${layout.arrow.startY}`}
                  x2={`${layout.arrow.endX}`}
                  y2={`${layout.arrow.endY}`}
                  gradientUnits="userSpaceOnUse"
                >
                  <SvgStop offset="0%" stopColor="#FFFFFF" />
                  <SvgStop offset="55%" stopColor="#FEF08A" />
                  <SvgStop offset="100%" stopColor="#F59E0B" />
                </SvgLinearGradient>
              </SvgDefs>
            )}
            <SvgPath
              d={arrowPathD}
              stroke={arrowAccentColor}
              strokeWidth={7.5}
              strokeLinecap="round"
              fill="none"
              opacity={0.34}
            />
            <SvgPath
              d={arrowPathD}
              stroke={HAS_SVG_GRADIENTS ? 'url(#coachRibbonArrowGrad)' : '#FEF08A'}
              strokeWidth={3.2}
              strokeLinecap="round"
              fill="none"
            />
            <SvgCircle
              cx={layout.arrow.startX}
              cy={layout.arrow.startY}
              r={4.5}
              fill="#FFFFFF"
              stroke="#F59E0B"
              strokeWidth={1.8}
            />
            <SvgPolygon
              points={arrowPolygonPoints}
              fill="#FEF08A"
              stroke="#FFFFFF"
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      )}

      {/* Fallback arrow badge when react-native-svg is unavailable */}
      {layout.arrow && !HAS_SVG_PRIMITIVES && (
        <View
          pointerEvents="none"
          style={[
            styles.fallbackArrowBadge,
            {
              left: layout.arrow.endX - 16,
              top:
                layout.placement === 'below'
                  ? layout.arrow.endY
                  : layout.arrow.endY - 30,
              backgroundColor: arrowAccentColor,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={layout.placement === 'below' ? 'arrow-up-bold' : 'arrow-down-bold'}
            size={18}
            color="#FFFFFF"
          />
        </View>
      )}

      {/* Card-Free Larger 3D Character Cutout with Ground Shadow & Key-Light Aura */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.charContainer,
          {
            left: layout.charRect.x,
            top: layout.charRect.y,
            width: layout.charRect.width,
            height: layout.charRect.height,
            opacity: sceneEnter,
            transform: [
              { translateX: charTranslateX as any },
              { translateY: charTranslateY as any },
              { rotate: charRotate as any },
            ],
          },
        ]}
      >
        {HAS_SVG_PRIMITIVES && HAS_SVG_GRADIENTS && (
          <Svg
            width={layout.charRect.width + 20}
            height={layout.charRect.height + 16}
            style={styles.charAuraSvg}
          >
            <SvgDefs>
              <SvgRadialGradient id="charRimAura" cx="50%" cy="46%" r="50%">
                <SvgStop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                <SvgStop offset="62%" stopColor="#E0E7FF" stopOpacity="0.12" />
                <SvgStop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </SvgRadialGradient>
              <SvgRadialGradient id="charFloorShadow" cx="50%" cy="50%" r="50%">
                <SvgStop offset="0%" stopColor="#000000" stopOpacity="0.58" />
                <SvgStop offset="68%" stopColor="#000000" stopOpacity="0.22" />
                <SvgStop offset="100%" stopColor="#000000" stopOpacity="0" />
              </SvgRadialGradient>
            </SvgDefs>
            <SvgCircle
              cx={(layout.charRect.width + 20) / 2}
              cy={(layout.charRect.height + 12) / 2}
              r={(layout.charRect.width + 20) * 0.48}
              fill="url(#charRimAura)"
            />
            {SvgEllipse && (
              <SvgEllipse
                cx={(layout.charRect.width + 20) / 2}
                cy={layout.charRect.height + 6}
                rx={layout.charRect.width * 0.36}
                ry={9}
                fill="url(#charFloorShadow)"
              />
            )}
          </Svg>
        )}
        <Image
          source={activeStep.image}
          style={styles.charImage}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>

      {/* Text-Only Floating Guidance Label Beside 3D Character (No Cloud Card) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.cloudContainer,
          {
            left: layout.cloudRect.x,
            top: layout.cloudRect.y,
            width: layout.cloudRect.width,
            height: layout.cloudRect.height,
            opacity: sceneEnter,
            transform: [{ translateY: cloudTranslateY as any }],
          },
        ]}
      >
        <View style={styles.cloudTextArea}>
          <Text style={styles.cloudMessage} numberOfLines={2}>
            {activeStep.message}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

export default React.memo(DashboardCoachTour);

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 24,
  },
  hiddenAudioWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 1,
    height: 1,
    opacity: 0.01,
    overflow: 'hidden',
  },
  hiddenAudio: {
    width: 1,
    height: 1,
  },
  tapAnywhereLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
  },
  fallbackScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 18, 36, 0.76)',
  },
  spotlightFrame: {
    position: 'absolute',
    borderWidth: 2.4,
    borderColor: '#FACC15',
    ...Platform.select({
      ios: {
        shadowColor: '#FACC15',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.72,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  fallbackArrowBadge: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  charContainer: {
    position: 'absolute',
    zIndex: 24,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  charAuraSvg: {
    position: 'absolute',
  },
  charImage: {
    width: '100%',
    height: '100%',
  },
  cloudContainer: {
    position: 'absolute',
    zIndex: 26,
  },
  cloudTextArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rs(6),
  },
  cloudMessage: {
    fontSize: fs(14),
    lineHeight: fs(18),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
});
