import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { BREATH_PHASES } from '../constants/wellnessData';
import { useWellnessTheme } from '../constants/wellnessTheme';
import { fs, rs } from '../../../utils/responsive';

const VIEWBOX_SIZE = 160;
const CX = VIEWBOX_SIZE / 2;
const CY = VIEWBOX_SIZE / 2;
const RING_RADIUS = 74;
const RING_STROKE = 3.2;
const WEDGE_RADIUS = 72.1;
const TICK_OUTER_RADIUS = 72.6;
const CARDINAL_TICK_INNER_RADIUS = 60.2;
const MINOR_TICK_INNER_RADIUS = 67.6;
const HAND_LENGTH = 61.5;
const HAND_STROKE = 4.6;
const HUB_RADIUS = 5.6;

interface Point {
  x: number;
  y: number;
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDegClockwiseFromTop: number,
): Point {
  const rad = ((angleDegClockwiseFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeSectorPath(startDeg: number, endDeg: number): string {
  const delta = endDeg - startDeg;
  if (delta <= 0.05) {
    return '';
  }
  const safeEnd = Math.min(endDeg, startDeg + 359.9);
  const start = polarToCartesian(CX, CY, WEDGE_RADIUS, startDeg);
  const end = polarToCartesian(CX, CY, WEDGE_RADIUS, safeEnd);
  const largeArc = safeEnd - startDeg > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${start.x.toFixed(2)} ${start.y.toFixed(
    2,
  )} A ${WEDGE_RADIUS} ${WEDGE_RADIUS} 0 ${largeArc} 1 ${end.x.toFixed(
    2,
  )} ${end.y.toFixed(2)} Z`;
}

function buildRadialTicksPath(cardinal: boolean): string {
  const segments: string[] = [];
  for (let sec = 0; sec < 16; sec += 1) {
    const isCardinal = sec % 4 === 0;
    if (isCardinal !== cardinal) {
      continue;
    }
    const deg = sec * 22.5;
    const outer = polarToCartesian(CX, CY, TICK_OUTER_RADIUS, deg);
    const inner = polarToCartesian(
      CX,
      CY,
      isCardinal ? CARDINAL_TICK_INNER_RADIUS : MINOR_TICK_INNER_RADIUS,
      deg,
    );
    segments.push(
      `M ${outer.x.toFixed(2)} ${outer.y.toFixed(2)} L ${inner.x.toFixed(
        2,
      )} ${inner.y.toFixed(2)}`,
    );
  }
  return segments.join(' ');
}

const CARDINAL_TICKS_PATH = buildRadialTicksPath(true);
const MINOR_TICKS_PATH = buildRadialTicksPath(false);

const QUADRANT_LAYOUTS: ReadonlyArray<{
  phaseIndex: number;
  label: string;
  boxStyleKey: 'qTopRight' | 'qBottomRight' | 'qBottomLeft' | 'qTopLeft';
}> = [
  { phaseIndex: 0, label: BREATH_PHASES[0].label, boxStyleKey: 'qTopRight' },
  { phaseIndex: 1, label: BREATH_PHASES[1].label, boxStyleKey: 'qBottomRight' },
  { phaseIndex: 2, label: BREATH_PHASES[2].label, boxStyleKey: 'qBottomLeft' },
  { phaseIndex: 3, label: BREATH_PHASES[3].label, boxStyleKey: 'qTopLeft' },
];

export interface BoxBreathingClockProps {
  size?: number;
  sweepDegrees: number;
  activePhaseIndex: number;
  active: boolean;
}

/**
 * Analog 4-4-4-4 box breathing clock dial in minimal monochrome white and sage,
 * featuring 16 inward ticks, clockwise wedge sweep, center hub, sweep hand, and
 * inner quadrant labels.
 */
export function BoxBreathingClock({
  size = rs(120),
  sweepDegrees,
  activePhaseIndex,
  active,
}: BoxBreathingClockProps) {
  const w = useWellnessTheme();

  const normalizedSweep = active
    ? Math.max(0, Math.min(359.9, sweepDegrees))
    : 0;
  const phaseStartDeg = activePhaseIndex * 90;
  const phaseEndDeg = phaseStartDeg + 90;

  const doneWedgePath =
    active && phaseStartDeg > 0 ? describeSectorPath(0, phaseStartDeg) : '';
  const activeSweptEnd = Math.max(phaseStartDeg, normalizedSweep);
  const activeWedgePath =
    active && activeSweptEnd > phaseStartDeg
      ? describeSectorPath(phaseStartDeg, activeSweptEnd)
      : '';
  const aheadWedgePath =
    active && phaseEndDeg > activeSweptEnd
      ? describeSectorPath(activeSweptEnd, phaseEndDeg)
      : '';

  const handTip = polarToCartesian(CX, CY, HAND_LENGTH, normalizedSweep);
  const handPath = `M ${CX} ${CY} L ${handTip.x.toFixed(
    2,
  )} ${handTip.y.toFixed(2)}`;

  const boxStyles: Record<
    'qTopRight' | 'qBottomRight' | 'qBottomLeft' | 'qTopLeft',
    ViewStyle
  > = {
    qTopRight: styles.qTopRight,
    qBottomRight: styles.qBottomRight,
    qBottomLeft: styles.qBottomLeft,
    qTopLeft: styles.qTopLeft,
  };

  return (
    <View
      style={[
        styles.clockFrame,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: w.cardBorder,
          backgroundColor: w.calmClockFace,
        },
      ]}
    >
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      >
        {/* Minimal light-tinted circular dial face */}
        <Circle cx={CX} cy={CY} r={RING_RADIUS} fill={w.calmClockFace} />

        {/* Quadrant progression wedges behind the sweeping hand */}
        {doneWedgePath ? (
          <Path d={doneWedgePath} fill={w.calmClockWedgeDone} />
        ) : null}
        {aheadWedgePath ? (
          <Path d={aheadWedgePath} fill={w.calmClockWedgeAhead} />
        ) : null}
        {activeWedgePath ? (
          <Path d={activeWedgePath} fill={w.calmClockWedgeActive} />
        ) : null}

        {/* Outer circular border ring */}
        <Circle
          cx={CX}
          cy={CY}
          r={RING_RADIUS}
          fill="none"
          stroke={w.calmClockOuterBorder}
          strokeWidth={RING_STROKE}
        />

        {/* 12 minor 1-second radial ticks & 4 cardinal boundary ticks */}
        <Path
          d={MINOR_TICKS_PATH}
          stroke={w.calmClockMinorTick}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <Path
          d={CARDINAL_TICKS_PATH}
          stroke={w.calmClockCardinalTick}
          strokeWidth={2.5}
          strokeLinecap="round"
        />

        {/* Clock sweep hand and solid center hub */}
        <Path
          d={handPath}
          stroke={w.calmClockHand}
          strokeWidth={HAND_STROKE}
          strokeLinecap="round"
        />
        <Circle cx={CX} cy={CY} r={HUB_RADIUS} fill={w.calmClockHand} />
      </Svg>

      {/* Four quadrant phase labels positioned symmetrically inside the dial */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {QUADRANT_LAYOUTS.map(quadrant => {
          const isCurrent = active && activePhaseIndex === quadrant.phaseIndex;
          return (
            <View
              key={quadrant.label}
              style={[styles.quadrantLabelBox, boxStyles[quadrant.boxStyleKey]]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[
                  styles.quadrantLabelText,
                  isCurrent
                    ? styles.quadrantLabelTextActive
                    : styles.quadrantLabelTextIdle,
                  {
                    color:
                      !active || isCurrent
                        ? w.calmClockLabelActive
                        : w.calmClockLabelIdle,
                  },
                ]}
              >
                {quadrant.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clockFrame: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  quadrantLabelBox: {
    position: 'absolute',
    width: '32%',
    height: '20%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qTopRight: {
    left: '52%',
    top: '24%',
  },
  qBottomRight: {
    left: '52%',
    top: '56%',
  },
  qBottomLeft: {
    left: '16%',
    top: '56%',
  },
  qTopLeft: {
    left: '16%',
    top: '24%',
  },
  quadrantLabelText: {
    fontSize: fs(9.5),
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  quadrantLabelTextActive: {
    fontWeight: '800',
  },
  quadrantLabelTextIdle: {
    fontWeight: '700',
  },
});
