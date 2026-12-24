import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from '../../../../common/components/AppGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { OB_DARK, OB_LAYOUT, OB_LIGHT, softShadow, type ObPalette } from './theme';
import { useStepStyles } from '../../../utils/useStepTheme';
import type { OnboardingSvg } from './assets';

// ─── Layout ───────────────────────────────────────────────────────────────────

type StepOnboardingScreenProps = {
  progress: { index: number; total: number } | null;
  onBack: () => void;
  backLabel: string;
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  footer: React.ReactNode;
};

/**
 * Shared page shell: fixed header (back + progress), scrollable content and a
 * footer pinned above the system navigation inset so the CTA is always visible.
 */
export const StepOnboardingScreen = ({
  progress, onBack, backLabel, title, subtitle, children, footer,
}: StepOnboardingScreenProps) => {
  const { styles, isDark } = useObStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={{ paddingTop: insets.top + 8 }}>
        <OnboardingHeader progress={progress} onBack={onBack} backLabel={backLabel} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {!!title && (
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
        )}
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {children}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}>
        {footer}
      </View>
    </View>
  );
};

// ─── Header + progress ────────────────────────────────────────────────────────

export const OnboardingHeader = ({
  progress, onBack, backLabel,
}: Pick<StepOnboardingScreenProps, 'progress' | 'onBack' | 'backLabel'>) => {
  const { palette: OB, styles } = useObStyles();
  return (
  <View style={styles.header}>
    <TouchableOpacity
      style={styles.backBtn}
      onPress={onBack}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={backLabel}
      hitSlop={8}
    >
      <MaterialCommunityIcons name="chevron-left" size={24} color={OB.text} />
    </TouchableOpacity>
    {progress && (
      <View style={styles.progressWrap} pointerEvents="none">
        <OnboardingProgress index={progress.index} total={progress.total} />
      </View>
    )}
  </View>
  );
};

export const OnboardingProgress = ({ index, total }: { index: number; total: number }) => {
  const { styles } = useObStyles();
  return (
  <View
    style={styles.progress}
    accessible
    accessibilityRole="progressbar"
    accessibilityValue={{ min: 1, max: total, now: index + 1 }}
  >
    {Array.from({ length: total }, (_, i) => (
      <View key={i} style={[styles.progressLine, i <= index && styles.progressLineActive]} />
    ))}
  </View>
  );
};

// ─── Platform selection ───────────────────────────────────────────────────────

type PlatformSelectionCardProps = {
  label: string;
  hint?: string;
  icon: React.ReactNode;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
};

export const PlatformSelectionCard = ({
  label, hint, icon, selected, onPress, disabled,
}: PlatformSelectionCardProps) => {
  const { palette: OB, styles } = useObStyles();
  return (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="radio"
    accessibilityState={{ checked: selected, disabled }}
    accessibilityLabel={hint ? `${label}, ${hint}` : label}
    style={[styles.platformCard, selected && styles.platformCardSelected]}
  >
    <View style={styles.platformIcon}>{icon}</View>
    <View style={styles.platformCopy}>
      <Text style={styles.platformLabel}>{label}</Text>
      {!!hint && <Text style={styles.platformHint}>{hint}</Text>}
    </View>
    <MaterialCommunityIcons name={disabled ? 'lock-outline' : selected ? 'check-circle' : 'circle-outline'} size={20} color={selected ? OB.selected : OB.muted} />
  </TouchableOpacity>
  );
};

// ─── Illustrations ────────────────────────────────────────────────────────────

/** Renders an SVG asset fitted inside `width` × `height`, keeping its aspect ratio. */
export const SvgAsset = ({ asset, width, height }: { asset: OnboardingSvg; width: number; height: number }) => {
  const fitWidth = Math.min(width, height * asset.aspect);
  return <asset.Component width={fitWidth} height={fitWidth / asset.aspect} />;
};

/**
 * Large rounded-square app icon tile (Health Connect, Apple Health).
 * `fill` is for icons that already include their own tile background.
 */
export const AppIconTile = ({
  source, fallback, size = 132, fill, accessibilityLabel,
}: {
  source: OnboardingSvg | null;
  fallback: React.ReactNode;
  size?: number;
  fill?: boolean;
  accessibilityLabel: string;
}) => {
  const { styles } = useObStyles();
  const inner = fill ? size : size * 0.62;
  return (
    <View
      style={[
        styles.iconTile,
        softShadow(4, 0.1),
        { width: size, height: size, borderRadius: size * 0.24 },
        fill && styles.clip,
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {source ? <SvgAsset asset={source} width={inner} height={inner} /> : fallback}
    </View>
  );
};

/**
 * Centered illustration area. The supplied screenshot SVGs already include
 * their own phone bezel, so they render unframed (aspect ratio preserved);
 * the native mock fallback is drawn inside a phone frame.
 */
export const OnboardingIllustration = ({
  source, fallback, accessibilityLabel, frame = 'android',
}: {
  source: OnboardingSvg | null;
  fallback: React.ReactNode;
  accessibilityLabel: string;
  frame?: 'android' | 'ios';
}) => {
  const { styles } = useObStyles();
  const { width, height } = useWindowDimensions();
  const frameWidth = Math.min(width - OB_LAYOUT.padding * 2, 320);
  const frameHeight = Math.max(220, Math.min(300, height * 0.36));

  if (source) {
    return (
      <View
        style={styles.illustration}
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
      >
        <SvgAsset asset={source} width={frameWidth} height={frameHeight} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.phone,
        frame === 'ios' && styles.phoneIos,
        { width: frameWidth, height: frameHeight },
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.phoneScreen, frame === 'ios' && styles.phoneScreenIos]}>
        {fallback}
      </View>
    </View>
  );
};

// ─── Info card ────────────────────────────────────────────────────────────────

type Tone = 'info' | 'warning' | 'error';
const tones = (OB: ObPalette): Record<Tone, { bg: string; fg: string; icon: string }> => ({
  info: { bg: OB.lavender, fg: OB.lavenderText, icon: 'lightbulb-on-outline' },
  warning: { bg: OB.warningBg, fg: OB.warning, icon: 'alert-circle-outline' },
  error: { bg: OB.errorBg, fg: OB.error, icon: 'close-circle-outline' },
});

export const InstructionInfoCard = ({
  title, body, tone = 'info', action,
}: {
  title?: string;
  body: string;
  tone?: Tone;
  action?: { label: string; onPress: () => void };
}) => {
  const { palette: OB, styles } = useObStyles();
  const t = tones(OB)[tone];
  return (
    <View
      style={[styles.info, { backgroundColor: t.bg }]}
      accessibilityLiveRegion={tone === 'info' ? 'none' : 'polite'}
    >
      <View style={styles.infoIcon}>
        <MaterialCommunityIcons name={t.icon} size={20} color={t.fg} />
      </View>
      <View style={styles.flex}>
        {!!title && <Text style={[styles.infoTitle, { color: t.fg }]}>{title}</Text>}
        <Text style={styles.infoBody}>{body}</Text>
        {action && (
          <TouchableOpacity onPress={action.onPress} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.infoAction, { color: t.fg }]}>{action.label}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// ─── Buttons ──────────────────────────────────────────────────────────────────

export const GradientPrimaryButton = ({
  label, onPress, loading, disabled, leftIcon, rightIcon = 'arrow-right',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: string | null;
}) => {
  const { palette: OB, styles } = useObStyles();
  return (
  <TouchableOpacity
    activeOpacity={0.88}
    onPress={onPress}
    disabled={disabled || loading}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
    style={[styles.primaryWrap, (disabled && !loading) && styles.disabled]}
  >
    <LinearGradient
      colors={OB.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.primary}
    >
      {loading ? (
        <ActivityIndicator color={OB.bg} />
      ) : (
        <>
          {leftIcon}
          <Text style={styles.primaryText}>{label}</Text>
          {!!rightIcon && <MaterialCommunityIcons name={rightIcon} size={20} color={OB.bg} />}
        </>
      )}
    </LinearGradient>
  </TouchableOpacity>
  );
};

export const SecondaryLink = ({
  label, onPress, disabled,
}: { label: string; onPress: () => void; disabled?: boolean }) => {
  const { styles } = useObStyles();
  return (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    style={styles.secondary}
    hitSlop={6}
  >
    <Text style={[styles.secondaryText, disabled && styles.disabled]}>{label}</Text>
  </TouchableOpacity>
  );
};

// ─── Success ──────────────────────────────────────────────────────────────────

type Feature = { icon: string; label: string };

export const SetupFeatures = ({ rows }: { rows: Feature[] }) => {
  const { palette: OB, styles } = useObStyles();
  return (
    <View style={styles.features}>
      {rows.map(({ icon, label }, index) => (
        <View key={icon} style={[styles.featureRow, index > 0 && styles.divider]}>
          <MaterialCommunityIcons name={icon} size={22} color={OB.selected} />
          <Text style={styles.featureText}>{label}</Text>
        </View>
      ))}
    </View>
  );
};

export const OnboardingSuccess = ({ title, body, rows }: {
  title: string;
  body: string;
  rows: Feature[];
}) => {
  const { palette: OB, styles } = useObStyles();
  return (
    <>
      <View style={styles.successIcon}>
        <MaterialCommunityIcons name="check" size={30} color={OB.selected} />
      </View>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <Text style={styles.subtitle}>{body}</Text>
      <SetupFeatures rows={rows} />
    </>
  );
};

const createStyles = (OB: ObPalette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: OB.bg },
  flex: { flex: 1 },
  header: {
    height: 48,
    paddingHorizontal: OB_LAYOUT.padding - 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: { width: 44, height: 44, marginLeft: -8, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  progressWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center' },
  progressLine: { width: 24, height: 4, marginHorizontal: 2, borderRadius: 2, backgroundColor: OB.track },
  progressLineActive: { backgroundColor: OB.selected },

  scroll: { flexGrow: 1, paddingHorizontal: OB_LAYOUT.padding, paddingTop: 22, paddingBottom: 24 },
  title: { fontSize: 24, lineHeight: 31, fontWeight: '800', color: OB.text, marginBottom: 8 },
  subtitle: { fontSize: 14, lineHeight: 21, color: OB.muted, marginBottom: 24 },

  footer: { paddingHorizontal: OB_LAYOUT.padding, paddingTop: 8, gap: 4 },

  platformCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    minHeight: 74, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12,
    borderRadius: 16, borderWidth: 1, borderColor: OB.border, backgroundColor: OB.card,
  },
  platformCardSelected: { borderColor: OB.selected, backgroundColor: OB.selectedBg },
  platformIcon: { width: 32, alignItems: 'center' },
  platformCopy: { flex: 1, minWidth: 0 },
  platformLabel: { fontSize: 16, fontWeight: '700', color: OB.text },
  platformHint: { fontSize: 12, color: OB.muted, marginTop: 3 },

  iconTile: { backgroundColor: OB.white, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },

  phone: {
    alignSelf: 'center',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderWidth: 8,
    borderBottomWidth: 0,
    borderColor: '#1C1F2A',
    backgroundColor: '#1C1F2A',
    overflow: 'hidden',
    marginBottom: 18,
  },
  phoneIos: { borderColor: '#E4E7EF', backgroundColor: '#E4E7EF' },
  phoneScreen: {
    flex: 1,
    backgroundColor: '#F5F6FA',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  phoneScreenIos: { backgroundColor: '#F2F2F7' },

  info: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18, marginBottom: 12 },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: OB.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  infoBody: { fontSize: 13.5, lineHeight: 19, color: OB.muted },
  infoAction: { fontSize: 13.5, fontWeight: '700', marginTop: 8 },

  primaryWrap: { borderRadius: OB_LAYOUT.buttonRadius },
  primary: {
    minHeight: OB_LAYOUT.buttonHeight, paddingVertical: 12,
    borderRadius: OB_LAYOUT.buttonRadius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  primaryText: { fontSize: 16, fontWeight: '700', color: OB.bg, flexShrink: 1, textAlign: 'center' },
  disabled: { opacity: 0.45 },
  secondary: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 12 },
  secondaryText: { fontSize: 14, fontWeight: '600', color: OB.lavenderText },

  clip: { overflow: 'hidden' },
  illustration: { alignItems: 'center', marginBottom: 18 },
  successIcon: {
    width: 52, height: 52, borderRadius: 26, marginBottom: 18,
    backgroundColor: OB.selectedBg, alignItems: 'center', justifyContent: 'center',
  },
  features: {
    backgroundColor: OB.card, borderRadius: 16, borderWidth: 1, borderColor: OB.border, paddingHorizontal: 16,
  },
  featureRow: { flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 64, paddingVertical: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: OB.border },
  featureText: { flex: 1, fontSize: 14, lineHeight: 21, color: OB.text, fontWeight: '600' },
});

function useObStyles() {
  return useStepStyles(OB_LIGHT, OB_DARK, createStyles);
}
