import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useAppTheme } from '../../../theme/ThemeContext';
import { fs, rs } from '../../../utils/responsive';

export interface RadialTargetGaugeProps {
  percent: number;
  size?: number;
  onPress?: () => void;
}

const TICK_COUNT = 60;

// Subtle inner/outer length variation for active ticks, matching the organic
// dial silhouette in the design reference while keeping inactive ticks uniform.
const ACTIVE_OUTER_OFFSETS = [7, 0, 5, 2, 8, 1, 6, 3, 0, 7, 2, 5];
const ACTIVE_INNER_OFFSETS = [5, 1, 4, 0, 6, 2, 0, 5, 2, 4, 1, 6];

const DOT_FONT: Record<string, readonly string[]> = {
  '0': [
    '01110',
    '10001',
    '10011',
    '10101',
    '11001',
    '10001',
    '01110',
  ],
  '1': [
    '00100',
    '01100',
    '00100',
    '00100',
    '00100',
    '00100',
    '01110',
  ],
  '2': [
    '01110',
    '10001',
    '00001',
    '00110',
    '01000',
    '10000',
    '11111',
  ],
  '3': [
    '01110',
    '10001',
    '00001',
    '00110',
    '00001',
    '10001',
    '01110',
  ],
  '4': [
    '00010',
    '00110',
    '01010',
    '10010',
    '11111',
    '00010',
    '00010',
  ],
  '5': [
    '11111',
    '10000',
    '11110',
    '00001',
    '00001',
    '10001',
    '01110',
  ],
  '6': [
    '01110',
    '10000',
    '10000',
    '11110',
    '10001',
    '10001',
    '01110',
  ],
  '7': [
    '11111',
    '00001',
    '00010',
    '00100',
    '01000',
    '01000',
    '01000',
  ],
  '8': [
    '01110',
    '10001',
    '10001',
    '01110',
    '10001',
    '10001',
    '01110',
  ],
  '9': [
    '01110',
    '10001',
    '10001',
    '01111',
    '00001',
    '00001',
    '01110',
  ],
  '%': [
    '11001',
    '11010',
    '00010',
    '00100',
    '01000',
    '01011',
    '10011',
  ],
};

function DotMatrixPercent({
  value,
  color,
  dotSize,
}: {
  value: number;
  color: string;
  dotSize: number;
}) {
  const chars = `${value}%`.split('');
  const cols = 5;
  const rows = 7;
  const step = dotSize * 2.55;
  const radius = dotSize;
  const charWidth = (cols - 1) * step + radius * 2;
  const charGap = step * 1.15;
  const totalWidth = chars.length * charWidth + Math.max(0, chars.length - 1) * charGap;
  const totalHeight = (rows - 1) * step + radius * 2;

  return (
    <Svg
      width={totalWidth}
      height={totalHeight}
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      accessible={false}
    >
      {chars.map((char, charIdx) => {
        const glyph = DOT_FONT[char] ?? DOT_FONT['0'];
        const offsetX = charIdx * (charWidth + charGap);
        return glyph.map((rowPattern, rowIdx) =>
          rowPattern.split('').map((bit, colIdx) => {
            if (bit !== '1') return null;
            return (
              <Circle
                key={`${charIdx}-${rowIdx}-${colIdx}`}
                cx={offsetX + radius + colIdx * step}
                cy={radius + rowIdx * step}
                r={radius}
                fill={color}
              />
            );
          }),
        );
      })}
    </Svg>
  );
}

function RadialTargetGauge({
  percent,
  size = rs(224),
  onPress,
}: RadialTargetGaugeProps) {
  const { isDark } = useAppTheme();
  const clampedPercent = useMemo(
    () => Math.max(0, Math.min(100, Math.round(Number.isFinite(percent) ? percent : 0))),
    [percent],
  );
  const activeTickCount = Math.round((clampedPercent / 100) * TICK_COUNT);

  const activeColor = isDark ? '#FFFFFF' : '#5B1FD6';
  const inactiveColor = isDark ? 'rgba(255,255,255,0.28)' : '#D5CBEB';
  const subtitleColor = isDark ? '#D1D5DB' : '#475569';

  const center = size / 2;
  const baseOuterRadius = size * 0.44;
  const baseInnerRadius = size * 0.375;

  const ticks = useMemo(() => {
    return Array.from({ length: TICK_COUNT }, (_, i) => {
      const isActive = i < activeTickCount;
      const angleDeg = i * (360 / TICK_COUNT) - 90;
      const rad = (angleDeg * Math.PI) / 180;
      const outerBoost = isActive ? ACTIVE_OUTER_OFFSETS[i % ACTIVE_OUTER_OFFSETS.length] : 0;
      const innerBoost = isActive ? ACTIVE_INNER_OFFSETS[i % ACTIVE_INNER_OFFSETS.length] : 0;
      const rOut = baseOuterRadius + outerBoost;
      const rIn = baseInnerRadius - innerBoost;

      return {
        key: i,
        isActive,
        x1: center + rIn * Math.cos(rad),
        y1: center + rIn * Math.sin(rad),
        x2: center + rOut * Math.cos(rad),
        y2: center + rOut * Math.sin(rad),
      };
    });
  }, [activeTickCount, baseInnerRadius, baseOuterRadius, center]);

  const subtitle = clampedPercent >= 100 ? 'Daily target\ncompleted' : 'Daily target\nin progress';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Daily target ${clampedPercent} percent. Open step tracker`}
      style={[styles.wrapper, { width: size, height: size }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {ticks.map((tick) => (
          <Line
            key={tick.key}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.isActive ? activeColor : inactiveColor}
            strokeWidth={tick.isActive ? 2.4 : 2.1}
            strokeLinecap="round"
          />
        ))}
      </Svg>

      <View style={styles.centerContent} pointerEvents="none">
        <DotMatrixPercent
          value={clampedPercent}
          color={activeColor}
          dotSize={Math.max(1.4, size * 0.0075)}
        />
        <Text style={[styles.subtitle, { color: subtitleColor }]}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default React.memo(RadialTargetGauge);

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rs(16),
  },
  subtitle: {
    marginTop: rs(8),
    fontSize: fs(13),
    lineHeight: rs(18),
    fontWeight: '500',
    textAlign: 'center',
  },
});
