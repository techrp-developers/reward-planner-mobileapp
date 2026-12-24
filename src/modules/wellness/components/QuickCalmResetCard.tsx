import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageSourcePropType,
} from 'react-native';
import LinearGradient from '../../common/components/AppGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Video, { type ReactVideoSource, type VideoRef } from 'react-native-video';
import { BREATH_PHASES } from '../constants/wellnessData';
import { useWellnessTheme } from '../constants/wellnessTheme';
import { fs, hitSlop, rs } from '../../../utils/responsive';

const TOTAL_CYCLES = 4;
const CYCLE_SECONDS = BREATH_PHASES.reduce((sum, p) => sum + p.seconds, 0);
const TOTAL_SESSION_SECONDS = CYCLE_SECONDS * TOTAL_CYCLES;
const TOTAL_SESSION_MS = TOTAL_SESSION_SECONDS * 1000;

const CALM_RESET_BG: ImageSourcePropType = require('../assets/calm/calm_reset_bg.jpg');

const BREATH_BUFFER_CONFIG = {
  minBufferMs: 2000,
  maxBufferMs: 16000,
  bufferForPlaybackMs: 100,
  bufferForPlaybackAfterRebufferMs: 100,
} as const;

const BREATH_AUDIO_SOURCE: ReactVideoSource = {
  uri: require('../assets/audio/box_breathing_4444.wav'),
  type: 'wav',
  bufferConfig: BREATH_BUFFER_CONFIG,
};

const PHASE_AUDIO_CUES = [
  'Bowl · 1s tick',
  'Bell · 1s tick',
  'Exhale · 1s tick',
  'Tone · 1s tick',
] as const;

const TOP_GLAZE_COLORS = [
  'rgba(255, 255, 255, 0.48)',
  'rgba(255, 255, 255, 0)',
];
const START_BTN_GRADIENT = ['#52AD74', '#2F7D4C'];
const STOP_BTN_GRADIENT = ['#2D5E43', '#1E4330'];

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function resolvePhaseState(elapsedSeconds: number): {
  phaseIndex: number;
  secondsLeftInPhase: number;
  cycleNumber: number;
} {
  const withinCycle = elapsedSeconds % CYCLE_SECONDS;
  let cursor = 0;
  for (let i = 0; i < BREATH_PHASES.length; i += 1) {
    const phaseDur = BREATH_PHASES[i].seconds;
    if (withinCycle < cursor + phaseDur) {
      return {
        phaseIndex: i,
        secondsLeftInPhase: cursor + phaseDur - withinCycle,
        cycleNumber: Math.min(
          TOTAL_CYCLES,
          Math.floor(elapsedSeconds / CYCLE_SECONDS) + 1,
        ),
      };
    }
    cursor += phaseDur;
  }
  return {
    phaseIndex: 0,
    secondsLeftInPhase: BREATH_PHASES[0].seconds,
    cycleNumber: 1,
  };
}

/**
 * Guided 4-4-4-4 box breathing reset card keeping the sunlit meditation scene
 * fixed in place while playing synchronized singing-bowl and 1s clock-tick audio.
 */
export function QuickCalmResetCard() {
  const w = useWellnessTheme();

  const [breathingActive, setBreathingActive] = useState(false);
  const [completedSession, setCompletedSession] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const videoRef = useRef<VideoRef>(null);
  const elapsedSecondsRef = useRef(0);
  elapsedSecondsRef.current = elapsedSeconds;

  const { phaseIndex, secondsLeftInPhase, cycleNumber } =
    resolvePhaseState(elapsedSeconds);
  const remainingSeconds = Math.max(0, TOTAL_SESSION_SECONDS - elapsedSeconds);
  const activePhase = BREATH_PHASES[phaseIndex] ?? BREATH_PHASES[0];
  const activePhaseCue =
    PHASE_AUDIO_CUES[phaseIndex] ?? PHASE_AUDIO_CUES[0];

  // Lightweight wall-clock second ticker keeping audio and phase guidance synced
  useEffect(() => {
    if (!breathingActive) {
      return;
    }

    const startWallMs = Date.now() - elapsedSecondsRef.current * 1000;
    const timer = setInterval(() => {
      const elapsedMs = Math.max(0, Date.now() - startWallMs);
      if (elapsedMs >= TOTAL_SESSION_MS) {
        clearInterval(timer);
        setBreathingActive(false);
        setCompletedSession(true);
        setElapsedSeconds(0);
        videoRef.current?.seek?.(0);
        return;
      }
      const wholeSec = Math.floor(elapsedMs / 1000);
      setElapsedSeconds(prev => (prev === wholeSec ? prev : wholeSec));
    }, 250);

    return () => clearInterval(timer);
  }, [breathingActive]);

  const handleToggleBreathing = useCallback(() => {
    if (!breathingActive) {
      setElapsedSeconds(0);
      setCompletedSession(false);
      setBreathingActive(true);
    } else {
      setBreathingActive(false);
      setElapsedSeconds(0);
      videoRef.current?.seek?.(0);
    }
  }, [breathingActive]);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next && breathingActive) {
      const offsetSec = elapsedSecondsRef.current % CYCLE_SECONDS;
      if (offsetSec > 0) {
        videoRef.current?.seek?.(offsetSec);
      }
    }
  }, [breathingActive, soundEnabled]);

  const audioPlaying = breathingActive && soundEnabled;

  const statusPillLabel = breathingActive
    ? `CYCLE ${cycleNumber} OF ${TOTAL_CYCLES}`
    : completedSession
    ? 'RESET COMPLETE'
    : '4-4-4-4 BOX BREATHING';

  const pillSurfaceStyle = w.isDark
    ? { backgroundColor: w.mutedPill, borderColor: w.cardBorder }
    : styles.lightGlassPill;
  const soundPillStyle = w.isDark
    ? {
        backgroundColor: soundEnabled ? w.surface : w.mutedPill,
        borderColor: w.cardBorder,
      }
    : styles.lightSoundPill;
  const pillTextColor = w.isDark ? w.text : '#1F2937';
  const cardBorderColor = w.isDark ? w.cardBorder : w.cardBorderStrong;
  const headlineColor = w.isDark ? '#F9FAFB' : '#111827';
  const subCueColor = w.isDark ? '#D1D5DB' : '#374151';
  const verticalRuleColor = w.isDark
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(17, 24, 39, 0.14)';

  return (
    <View style={styles.cardShadow}>
      <View
        style={[
          styles.card,
          {
            borderColor: cardBorderColor,
            backgroundColor: w.surface,
          },
        ]}
      >
        {/* Fixed Scenic Meditation Background */}
        <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
          <Image
            source={CALM_RESET_BG}
            style={styles.bgArtwork}
            resizeMode="cover"
          />
          <LinearGradient
            colors={TOP_GLAZE_COLORS}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.topGlaze}
          />
          {w.isDark ? <View style={styles.darkOverlay} /> : null}
        </View>

        {/* Preloaded audio engine keeps WAV buffered at 0s for instant Start playback */}
        <View pointerEvents="none" style={styles.hiddenAudioWrap}>
          <Video
            ref={videoRef}
            source={BREATH_AUDIO_SOURCE}
            bufferConfig={BREATH_BUFFER_CONFIG}
            paused={!audioPlaying}
            muted={!soundEnabled}
            repeat
            volume={1.0}
            disableFocus
            playInBackground={false}
            playWhenInactive={false}
            ignoreSilentSwitch="ignore"
            mixWithOthers="duck"
            style={styles.hiddenAudio}
            onError={err => {
              if (__DEV__) {
                console.warn('[QuickCalmReset] Audio playback error:', err);
              }
            }}
          />
        </View>

        <View style={styles.cardInner}>
          {/* Top Badge + Sound Toggle */}
          <View style={styles.topRow}>
            <View style={[styles.eyebrowPill, pillSurfaceStyle]}>
              <View
                style={[
                  styles.liveDot,
                  breathingActive ? styles.liveDotActive : styles.liveDotIdle,
                ]}
              />
              <Text style={[styles.eyebrowText, { color: pillTextColor }]}>
                {statusPillLabel}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                soundEnabled ? 'Mute calm sound' : 'Unmute calm sound'
              }
              hitSlop={hitSlop(8)}
              onPress={handleToggleSound}
              style={[styles.soundTogglePill, soundPillStyle]}
            >
              <MaterialCommunityIcons
                name={soundEnabled ? 'volume-high' : 'volume-off'}
                size={rs(14)}
                color={pillTextColor}
              />
              <Text style={[styles.soundToggleText, { color: pillTextColor }]}>
                {soundEnabled ? 'Sound on' : 'Muted'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Scenic Split Body stays in place; Start plays audio & updates live phase cue */}
          <View style={styles.splitRow}>
            <View style={styles.sceneSpacer} />

            <View
              style={[
                styles.verticalDivider,
                { backgroundColor: verticalRuleColor },
              ]}
            />

            <View style={styles.rightCol}>
              <Text style={[styles.titleText, { color: headlineColor }]}>
                {breathingActive
                  ? `${activePhase.label} · ${secondsLeftInPhase}s`
                  : completedSession
                  ? 'Box reset\ncomplete'
                  : '1-minute\nbox breathing'}
              </Text>

              {breathingActive ? (
                <Text
                  style={[styles.activeCueText, { color: subCueColor }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {formatCountdown(remainingSeconds)} ·{' '}
                  {soundEnabled ? activePhaseCue : 'Silent'}
                </Text>
              ) : null}

              <TouchableOpacity
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel={
                  breathingActive ? 'Stop breathing reset' : 'Start breathing reset'
                }
                onPress={handleToggleBreathing}
                style={styles.actionBtnShadow}
              >
                <LinearGradient
                  colors={
                    breathingActive ? STOP_BTN_GRADIENT : START_BTN_GRADIENT
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.actionBtn}
                >
                  <MaterialCommunityIcons
                    name={breathingActive ? 'stop' : 'play'}
                    size={rs(15)}
                    color="#FFFFFF"
                  />
                  <Text style={styles.actionBtnText}>
                    {breathingActive ? 'Stop' : 'Start'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardShadow: {
    borderRadius: rs(20),
    shadowColor: '#1E4631',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  card: {
    borderRadius: rs(20),
    borderWidth: 1,
    minHeight: rs(178),
    overflow: 'hidden',
  },
  cardInner: {
    flex: 1,
    paddingHorizontal: rs(13),
    paddingTop: rs(11),
    paddingBottom: rs(13),
    justifyContent: 'space-between',
    gap: rs(8),
  },
  bgArtwork: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: undefined,
    height: undefined,
  },
  topGlaze: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: rs(44),
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 21, 18, 0.56)',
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  lightGlassPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderColor: 'rgba(134, 162, 141, 0.28)',
  },
  lightSoundPill: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D6E4DC',
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(999),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: rs(3.5),
    gap: rs(6),
  },
  liveDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
  },
  liveDotIdle: {
    backgroundColor: '#2D8A4E',
  },
  liveDotActive: {
    backgroundColor: '#16A34A',
  },
  eyebrowText: {
    fontSize: fs(9.5),
    fontWeight: '700',
    letterSpacing: 0.45,
  },
  soundTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(999),
    borderWidth: 1,
    paddingHorizontal: rs(11),
    paddingVertical: rs(3.5),
    gap: rs(5),
  },
  soundToggleText: {
    fontSize: fs(10.5),
    fontWeight: '600',
  },
  splitRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rs(4),
  },
  sceneSpacer: {
    flex: 1.05,
  },
  verticalDivider: {
    width: 1,
    height: rs(78),
    marginRight: rs(14),
  },
  rightCol: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: rs(9),
  },
  titleText: {
    fontSize: fs(16),
    fontWeight: '700',
    lineHeight: rs(21),
    letterSpacing: -0.2,
  },
  activeCueText: {
    fontSize: fs(10.5),
    fontWeight: '600',
    marginTop: -rs(4),
  },
  actionBtnShadow: {
    borderRadius: rs(999),
    shadowColor: '#256B41',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(999),
    paddingHorizontal: rs(22),
    paddingVertical: rs(9),
    gap: rs(5),
  },
  actionBtnText: {
    fontSize: fs(13.5),
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
