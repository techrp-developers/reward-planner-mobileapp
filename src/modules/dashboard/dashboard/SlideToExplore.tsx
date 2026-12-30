import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../../theme/ThemeContext';
import { fs, rs } from '../../../utils/responsive';

export interface SlideToExploreProps {
  imageUrl?: string | null;
  textColor?: string | null;
  label?: string;
  onComplete: () => void;
  onSlidingChange?: (sliding: boolean) => void;
  resetKey?: number;
  maxWidth?: number;
}

const TRACK_PADDING = rs(5);
const KNOB_SIZE = rs(46);
const TRACK_HEIGHT = KNOB_SIZE + TRACK_PADDING * 2;
const TRIGGER_THRESHOLD = 0.65;
const SHIMMER_WIDTH = rs(84);

function SlideToExplore({
  imageUrl,
  textColor,
  label = 'Slide to Explore',
  onComplete,
  onSlidingChange,
  resetKey = 0,
  maxWidth,
}: SlideToExploreProps) {
  const [failedImage, setFailedImage] = useState<string>();
  const hasArtwork = imageUrl && failedImage !== imageUrl;
  const { isDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const trackWidth = maxWidth ?? Math.min(windowWidth - rs(112), rs(256));

  const [measuredWidth, setMeasuredWidth] = useState(trackWidth);
  const [isDragging, setIsDragging] = useState(false);
  const maxTravel = Math.max(0, measuredWidth - KNOB_SIZE - TRACK_PADDING * 2);

  const translateX = useRef(new Animated.Value(0)).current;
  const idleNudge = useRef(new Animated.Value(0)).current;
  const shimmerProgress = useRef(new Animated.Value(0)).current;
  const chevronPulse = useRef(new Animated.Value(0)).current;

  const maxTravelRef = useRef(maxTravel);
  maxTravelRef.current = maxTravel;

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const onSlidingChangeRef = useRef(onSlidingChange);
  onSlidingChangeRef.current = onSlidingChange;

  const triggeredRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    },
    [],
  );

  // Continuous flowing prompt animation ("please slide") while idle.
  // Pauses cleanly as soon as the user begins dragging so touch tracking stays exact.
  useEffect(() => {
    if (isDragging || triggeredRef.current) {
      idleNudge.stopAnimation();
      shimmerProgress.stopAnimation();
      chevronPulse.stopAnimation();
      idleNudge.setValue(0);
      return;
    }

    shimmerProgress.setValue(0);
    chevronPulse.setValue(0);
    idleNudge.setValue(0);

    const flowLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(shimmerProgress, {
            toValue: 1,
            duration: 1450,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(idleNudge, {
              toValue: 6,
              duration: 520,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(idleNudge, {
              toValue: 0,
              duration: 520,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(chevronPulse, {
            toValue: 1,
            duration: 1200,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(550),
      ]),
    );

    flowLoop.start();
    return () => {
      flowLoop.stop();
    };
  }, [chevronPulse, idleNudge, isDragging, resetKey, shimmerProgress]);

  const resetSlider = useCallback(
    (animated = false) => {
      triggeredRef.current = false;
      setIsDragging(false);
      if (animated) {
        Animated.spring(translateX, {
          toValue: 0,
          tension: 120,
          friction: 14,
          useNativeDriver: true,
        }).start();
      } else {
        translateX.setValue(0);
      }
    },
    [translateX],
  );

  useEffect(() => {
    resetSlider(false);
  }, [resetKey, resetSlider]);

  const playNudge = useCallback(() => {
    const nudgeDistance = Math.min(20, maxTravelRef.current * 0.25);
    if (nudgeDistance <= 0) return;
    Animated.sequence([
      Animated.timing(translateX, {
        toValue: nudgeDistance,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        tension: 160,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();
  }, [translateX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !triggeredRef.current,
        onMoveShouldSetPanResponder: (_, g) =>
          !triggeredRef.current && Math.abs(g.dx) > 3 && Math.abs(g.dx) >= Math.abs(g.dy),
        onMoveShouldSetPanResponderCapture: (_, g) =>
          !triggeredRef.current && Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          setIsDragging(true);
          onSlidingChangeRef.current?.(true);
        },
        onPanResponderMove: (_, g) => {
          if (triggeredRef.current) return;
          const clamped = Math.max(0, Math.min(maxTravelRef.current, g.dx));
          translateX.setValue(clamped);
        },
        onPanResponderRelease: (_, g) => {
          setIsDragging(false);
          onSlidingChangeRef.current?.(false);
          if (triggeredRef.current) return;

          const limit = maxTravelRef.current;
          const currentDx = Math.max(0, Math.min(limit, g.dx));

          if (Math.abs(g.dx) < 6) {
            playNudge();
            return;
          }

          if (
            limit > 0 &&
            (currentDx >= limit * TRIGGER_THRESHOLD ||
              (g.vx > 0.8 && currentDx > limit * 0.35))
          ) {
            triggeredRef.current = true;
            Animated.timing(translateX, {
              toValue: limit,
              duration: 130,
              useNativeDriver: true,
            }).start(() => {
              onCompleteRef.current();
              if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
              resetTimerRef.current = setTimeout(() => resetSlider(false), 350);
            });
          } else {
            resetSlider(true);
          }
        },
        onPanResponderTerminate: () => {
          setIsDragging(false);
          onSlidingChangeRef.current?.(false);
          if (!triggeredRef.current) resetSlider(true);
        },
      }),
    [playNudge, resetSlider, translateX],
  );

  const combinedKnobTranslateX = Animated.add(translateX, idleNudge);

  const dragLabelOpacity = translateX.interpolate({
    inputRange: [0, Math.max(1, maxTravel * 0.65)],
    outputRange: [1, 0.15],
    extrapolate: 'clamp',
  });

  const shimmerTranslateX = shimmerProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-SHIMMER_WIDTH, measuredWidth + SHIMMER_WIDTH],
  });

  const firstChevronOpacity = chevronPulse.interpolate({
    inputRange: [0, 0.2, 0.5, 0.8, 1],
    outputRange: [0.45, 1, 0.55, 0.45, 0.45],
  });
  const secondChevronOpacity = chevronPulse.interpolate({
    inputRange: [0, 0.25, 0.55, 0.85, 1],
    outputRange: [0.35, 0.45, 1, 0.45, 0.35],
  });
  const chevronFlowX = chevronPulse.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [-1, 2.5, -1],
  });

  const palette = isDark
    ? {
        trackBg: '#FFFFFF',
        trackBorder: 'rgba(255,255,255,0.22)',
        knobBg: '#09090B',
        knobBorder: 'rgba(255,255,255,0.28)',
        knobIcon: '#FFFFFF',
        label: '#171717',
        shadow: '#000000',
      }
    : {
        trackBg: '#FFFFFF',
        trackBorder: '#E5E5E5',
        knobBg: '#09090B',
        knobBorder: 'transparent',
        knobIcon: '#FFFFFF',
        label: '#171717',
        shadow: '#000000',
      };

  return (
    <View style={styles.outer}>
      <View
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - measuredWidth) > 1) setMeasuredWidth(w);
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Slide right to activate"
        accessibilityActions={[{ name: 'activate', label }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'activate') onCompleteRef.current();
        }}
        style={[
          styles.track,
          {
            width: trackWidth,
            backgroundColor: palette.trackBg,
            borderColor: hasArtwork ? '#E8AE42' : palette.trackBorder,
            shadowColor: palette.shadow,
          },
        ]}
        {...panResponder.panHandlers}
      >
        {hasArtwork && imageUrl ? (
          <Image
            key={imageUrl}
            source={{ uri: imageUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessible={false}
            onError={() => setFailedImage(imageUrl)}
          />
        ) : null}
        {/* Flowing shimmer beam encouraging the user to slide right */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerWrap,
            { transform: [{ translateX: shimmerTranslateX }] },
          ]}
        >
          <LinearGradient
            colors={[
              'rgba(255,255,255,0)',
              'rgba(0,0,0,0.06)',
              'rgba(255,255,255,0)',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.shimmerGradient}
          />
        </Animated.View>

        <Animated.Text
          style={[
            styles.label,
            hasArtwork ? { transform: [{ translateY: -rs(7) }] } : null,
            { color: hasArtwork ? textColor || '#FFFFFF' : palette.label, opacity: dragLabelOpacity },
          ]}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          numberOfLines={1}
          pointerEvents="none"
        >
          {label}
        </Animated.Text>

        <Animated.View
          style={[
            styles.knob,
            {
              backgroundColor: hasArtwork ? '#FFF5DD' : palette.knobBg,
              borderColor: hasArtwork ? '#F5CB78' : palette.knobBorder,
              transform: [{ translateX: combinedKnobTranslateX }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.chevronPair,
              { transform: [{ translateX: chevronFlowX }] },
            ]}
          >
            <Animated.View style={{ opacity: hasArtwork ? 1 : firstChevronOpacity }}>
              <MaterialCommunityIcons
                name="chevron-right"
                size={rs(19)}
                color={hasArtwork ? '#211509' : palette.knobIcon}
                style={styles.chevronFirst}
              />
            </Animated.View>
            <Animated.View style={{ opacity: hasArtwork ? 1 : secondChevronOpacity }}>
              <MaterialCommunityIcons
                name="chevron-right"
                size={rs(19)}
                color={hasArtwork ? '#211509' : palette.knobIcon}
                style={styles.chevronSecond}
              />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

export default React.memo(SlideToExplore);

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    borderWidth: 1,
    padding: TRACK_PADDING,
    justifyContent: 'center',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.09,
        shadowRadius: 14,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  shimmerWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: SHIMMER_WIDTH,
  },
  shimmerGradient: {
    flex: 1,
  },
  label: {
    textAlign: 'center',
    paddingLeft: KNOB_SIZE * 0.78,
    paddingRight: rs(12),
    fontSize: fs(14),
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  knob: {
    position: 'absolute',
    left: TRACK_PADDING,
    top: TRACK_PADDING,
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronPair: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronFirst: {
    marginRight: -rs(5),
  },
  chevronSecond: {
    marginLeft: -rs(5),
  },
});
