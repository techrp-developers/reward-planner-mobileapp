import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  PanResponder,
  ViewStyle,
} from 'react-native';
import { useServicesTheme } from '../../utils/useServicesTheme';

const PRIMARY = '#3545A3';
const PRIMARY_DARK = '#080B26';
const TEXT_SECONDARY = '#6B7280';
const TEXT_MUTED = '#9CA3AF';
const BORDER_LIGHT = '#F0F0F0';
const ACCENT_LIGHT = '#E3E7FA';
const TRACK_H = 5;
const THUMB_SIZE = 22;
const HIT = THUMB_SIZE + 18;

// ─── Value formatters ─────────────────────────────────────────────

function fmtSlider(v: number, prefix: string, suffix: string): string {
  if (prefix === '₹') {
    if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
    if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
    if (v >= 1000) return `₹${(v / 1000).toFixed(0)}K`;
    return `₹${Math.round(v)}`;
  }
  const n = Number.isInteger(v) ? v.toString() : v.toFixed(1);
  return `${prefix}${n}${suffix}`;
}

function fmtRange(v: number, prefix: string, suffix: string): string {
  if (prefix === '₹') {
    if (v >= 10000000) return `₹${(v / 10000000).toFixed(0)}Cr`;
    if (v >= 100000) return `₹${(v / 100000).toFixed(0)}L`;
    if (v >= 1000) return `₹${(v / 1000).toFixed(0)}K`;
    return `₹${v}`;
  }
  const n = Number.isInteger(v) ? v.toString() : v.toFixed(0);
  return `${prefix}${n}${suffix}`;
}

const BTN_SHADOW = Platform.select({
  ios: {
    shadowColor: '#080B26',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  android: { elevation: 3 },
}) as ViewStyle;

// ─── Gradient Button ──────────────────────────────────────────────
interface GradientButtonProps {
  label: string;
  onPress: () => void;
  style?: ViewStyle;
}
export const GradientButton: React.FC<GradientButtonProps> = ({ label, onPress, style }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.gradientBtn, BTN_SHADOW, style]}>
    <View style={styles.gradientBtnInner}>
      <Text style={styles.gradientBtnText}>{label}</Text>
    </View>
  </TouchableOpacity>
);

// ─── Input Field ──────────────────────────────────────────────────
interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  prefix?: string;
  suffix?: string;
  keyboardType?: 'numeric' | 'default';
  placeholder?: string;
}
export const InputField: React.FC<InputFieldProps> = ({
  label, value, onChangeText, prefix, suffix, keyboardType = 'numeric', placeholder = '0',
}) => {
  const servicesTheme = useServicesTheme();

  return (
  <View style={styles.inputContainer}>
    <Text style={[styles.inputLabel, { color: servicesTheme.colors.muted }]}>{label}</Text>
    <View style={[styles.inputRow, { backgroundColor: servicesTheme.colors.surfaceAlt, borderColor: servicesTheme.colors.borderSoft }]}>
      {prefix ? <Text style={[styles.inputAddon, { color: servicesTheme.colors.primary }]}>{prefix}</Text> : null}
      <TextInput
        style={[styles.input, { color: servicesTheme.colors.text }]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={servicesTheme.colors.subtle}
      />
      {suffix ? <Text style={[styles.inputAddon, { color: servicesTheme.colors.primary }]}>{suffix}</Text> : null}
    </View>
  </View>
  );
};

// ─── Premium Draggable Slider Row ─────────────────────────────────
interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  prefix?: string;
  suffix?: string;
}
export const SliderRow: React.FC<SliderRowProps> = ({
  label, value, min, max, step, onChange, prefix = '', suffix = '',
}) => {
  const servicesTheme = useServicesTheme();
  const trackWidthRef = useRef(0);
  const startPxRef = useRef(0);
  // always-fresh ref so PanResponder closure sees current value
  const valueRef = useRef(value);
  valueRef.current = value;

  const [dragging, setDragging] = useState(false);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startPxRef.current =
          ((valueRef.current - min) / (max - min)) * trackWidthRef.current;
        setDragging(true);
      },
      onPanResponderMove: (_, g) => {
        const tw = trackWidthRef.current;
        if (!tw) return;
        const px = Math.max(0, Math.min(tw, startPxRef.current + g.dx));
        const raw = min + (px / tw) * (max - min);
        const snapped = Math.round(raw / step) * step;
        const clamped = parseFloat(
          Math.max(min, Math.min(max, snapped)).toFixed(2),
        );
        onChange(clamped);
      },
      onPanResponderRelease: () => setDragging(false),
      onPanResponderTerminate: () => setDragging(false),
    }),
  ).current;

  const handleMinus = () =>
    onChange(Math.max(min, parseFloat((value - step).toFixed(2))));
  const handlePlus = () =>
    onChange(Math.min(max, parseFloat((value + step).toFixed(2))));

  const pct = ((value - min) / (max - min)) * 100;

  return (
    <View style={styles.sliderContainer}>
      {/* Label + current value pill */}
      <View style={styles.sliderHeader}>
        <Text style={[styles.sliderLabel, { color: servicesTheme.colors.muted }]}>{label}</Text>
        <View style={styles.valuePill}>
          <Text style={styles.valuePillText}>{fmtSlider(value, prefix, suffix)}</Text>
        </View>
      </View>

      {/* Track area */}
      <View
        style={styles.trackArea}
        onLayout={e => {
          trackWidthRef.current = e.nativeEvent.layout.width;
        }}
      >
        {/* Background track */}
        <View style={[styles.trackBg, { backgroundColor: servicesTheme.colors.divider }]} />

        {/* Gradient fill */}
        <View style={[styles.trackFill, { width: `${pct}%` as any }]} />

        {/* Draggable thumb */}
        <View
          style={[styles.thumbHitArea, { left: `${pct}%` as any }]}
          {...pan.panHandlers}
        >
          {dragging && (
            <View style={styles.valueBubble}>
              <Text style={styles.valueBubbleText}>
                {fmtSlider(value, prefix, suffix)}
              </Text>
            </View>
          )}
          <View style={[styles.thumb, dragging && styles.thumbActive]} />
        </View>
      </View>

      {/* Min · step controls · Max */}
      <View style={styles.sliderFooter}>
        <Text style={[styles.rangeText, { color: servicesTheme.colors.subtle }]}>{fmtRange(min, prefix, suffix)}</Text>
        <View style={styles.stepRow}>
          <TouchableOpacity
            onPress={handleMinus}
            style={[styles.stepBtn, { backgroundColor: servicesTheme.colors.surfaceAlt }]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.stepBtnText}>−</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handlePlus}
            style={[styles.stepBtn, { backgroundColor: servicesTheme.colors.surfaceAlt }]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.stepBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.rangeText, { color: servicesTheme.colors.subtle }]}>{fmtRange(max, prefix, suffix)}</Text>
      </View>
    </View>
  );
};

// ─── Result Card ──────────────────────────────────────────────────
interface ResultItem {
  label: string;
  value: string;
  highlight?: boolean;
}
interface ResultCardProps {
  items: ResultItem[];
}
export const ResultCard: React.FC<ResultCardProps> = ({ items }) => {
  const servicesTheme = useServicesTheme();

  return (
    <View style={styles.resultCard}>
      {items.map((item, i) =>
        item.highlight ? (
          <View key={i} style={[styles.resultRow, styles.resultHighlight, { backgroundColor: servicesTheme.isDark ? '#111831' : '#EEF1FF' }]}>
            <Text style={[styles.resultLabel, { color: servicesTheme.colors.textStrong, fontWeight: '700' }]}>{item.label}</Text>
            <Text style={[styles.resultValue, styles.resultValueHighlight]}>{item.value}</Text>
          </View>
        ) : (
          <View
            key={i}
            style={[
              styles.resultRow,
              i < items.length - 1 && styles.resultRowBorder,
              i < items.length - 1 && { borderBottomColor: servicesTheme.colors.divider },
            ]}
          >
            <Text style={[styles.resultLabel, { color: servicesTheme.colors.muted }]}>{item.label}</Text>
            <Text style={[styles.resultValue, { color: servicesTheme.colors.textStrong }]}>{item.value}</Text>
          </View>
        ),
      )}
    </View>
  );
};

// ─── Section Header ───────────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
}
export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle }) => {
  const servicesTheme = useServicesTheme();

  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
      {subtitle ? <Text style={[styles.sectionSubtitle, { color: servicesTheme.colors.muted }]}>{subtitle}</Text> : null}
    </View>
  );
};

// ─── Donut Summary ────────────────────────────────────────────────
interface DonutProps {
  invested: number;
  returns: number;
  size?: number;
}
export const DonutSummary: React.FC<DonutProps> = ({
  invested,
  returns,
  size = 120,
}) => {
  const servicesTheme = useServicesTheme();
  const total = invested + returns;
  const returnsPct = total > 0 ? ((returns / total) * 100).toFixed(0) : '50';

  return (
    <View style={[styles.donutContainer, { width: size, height: size }]}>
      <View style={styles.donutOuter}>
        <View style={[styles.donutInner, { backgroundColor: servicesTheme.colors.surface }]}>
          <Text style={styles.donutPct}>{returnsPct}%</Text>
          <Text style={styles.donutLabel}>Returns</Text>
        </View>
      </View>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────

const FONT = { fontFamily: 'Manrope' } as const;

const styles = StyleSheet.create({
  // ── Button
  gradientBtn: { borderRadius: 26, overflow: 'hidden', marginTop: 14 },
  gradientBtnInner: { height: 52, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: PRIMARY },
  gradientBtnText: { ...FONT, color: '#fff', fontSize: 16, fontWeight: '700' },

  // ── Input
  inputContainer: { marginBottom: 14 },
  inputLabel: { ...FONT, fontSize: 13.5, fontWeight: '600', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    height: 52,
  },
  inputAddon: { ...FONT, fontSize: 16, fontWeight: '700', marginRight: 4 },
  input: { ...FONT, flex: 1, fontSize: 16, fontWeight: '600', height: '100%' },

  // ── Slider
  sliderContainer: { marginBottom: 20 },
  sliderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sliderLabel: { ...FONT, fontSize: 14, fontWeight: '600', flex: 1, paddingRight: 8 },
  valuePill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: '#EEF1FF' },
  valuePillText: { ...FONT, fontSize: 14, fontWeight: '800', color: PRIMARY },

  trackArea: { height: HIT, justifyContent: 'center' },
  trackBg: { position: 'absolute', left: 0, right: 0, height: TRACK_H, borderRadius: 999 },
  trackFill: { position: 'absolute', left: 0, height: TRACK_H, borderRadius: 999, backgroundColor: PRIMARY },

  thumbHitArea: { position: 'absolute', width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center', marginLeft: -(HIT / 2) },
  valueBubble: {
    position: 'absolute',
    bottom: HIT / 2 + THUMB_SIZE / 2 + 6,
    backgroundColor: PRIMARY_DARK,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    elevation: 5,
  },
  valueBubbleText: { ...FONT, fontSize: 12, fontWeight: '800', color: '#fff' },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#fff',
    borderWidth: 3,
    borderColor: PRIMARY,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  thumbActive: { transform: [{ scale: 1.2 }], borderColor: PRIMARY_DARK },

  sliderFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  rangeText: { ...FONT, fontSize: 12, color: TEXT_MUTED, fontWeight: '600' },
  stepRow: { flexDirection: 'row', gap: 10 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 18, color: PRIMARY, fontWeight: '700', lineHeight: 21 },

  // ── Result list (lives inside a Card)
  resultCard: { marginTop: 2 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 4 },
  resultHighlight: { borderRadius: 14, paddingHorizontal: 14, marginTop: 6 },
  resultRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER_LIGHT },
  resultLabel: { ...FONT, fontSize: 14, fontWeight: '500', flex: 1, paddingRight: 8 },
  resultValue: { ...FONT, fontSize: 15, fontWeight: '700' },
  resultValueHighlight: { fontSize: 17, color: PRIMARY, fontWeight: '800' },

  // ── Section header
  sectionHeader: { marginBottom: 16 },
  sectionTitle: { ...FONT, fontSize: 18, fontWeight: '800' },
  sectionSubtitle: { ...FONT, fontSize: 13.5, marginTop: 2, fontWeight: '500' },

  // ── Donut
  donutContainer: { alignItems: 'center', justifyContent: 'center' },
  donutOuter: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    borderWidth: 12,
    borderColor: ACCENT_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY,
  },
  donutInner: { width: '70%', height: '70%', borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  donutPct: { ...FONT, fontSize: 18, fontWeight: '800', color: PRIMARY },
  donutLabel: { ...FONT, fontSize: 10, color: TEXT_SECONDARY, fontWeight: '600' },
});
