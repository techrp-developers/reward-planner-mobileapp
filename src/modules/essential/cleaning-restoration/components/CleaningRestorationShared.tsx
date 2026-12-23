import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { createCareStyles, lightPalette, radii, statusColorFor } from '../theme/cleaningRestorationTokens';

/** Screen frame: safe area, a centred title with a back (or close) button, and an optional step indicator. */
export function Page({
  title,
  back,
  children,
  progress,
  steps,
  currentStep = 0,
  close = false,
<<<<<<< HEAD
=======
  rightAction,
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
}: {
  title: string;
  back: () => void;
  children: React.ReactNode;
  progress?: string;
  /** Numbered step indicator; `currentStep` is zero-based. */
  steps?: string[];
  currentStep?: number;
  close?: boolean;
<<<<<<< HEAD
=======
  rightAction?: React.ReactNode;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
}) {
  const { styles, CARE } = useCommonStyles();
  return (
    <SafeAreaView edges={['top']} style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={back}
          accessibilityRole="button"
          accessibilityLabel={close ? 'Close' : 'Go back'}
          hitSlop={6}
          style={styles.back}
        >
<<<<<<< HEAD
          <MaterialIcons name={close ? 'close' : 'arrow-back'} size={24} color={CARE.text} />
=======
          <MaterialIcons name={close ? 'close' : 'chevron-left'} size={24} color={CARE.text} />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>{title}</Text>
        </View>
<<<<<<< HEAD
        <View style={styles.headerSpacer} />
=======
        {rightAction ?? <View style={styles.headerSpacer} />}
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
      </View>
      {!!steps?.length && <EnquiryProgressStepper steps={steps} currentStep={currentStep} />}
      {!!progress && <View accessibilityLabel={progress} accessibilityRole="progressbar" style={styles.progressTrack}>{[1, 2, 3].map(index => <View key={index} style={[styles.progressSegment, index <= Number(progress.match(/\d+/)?.[0] || 0) && styles.progressActive]} />)}</View>}
      {children}
    </SafeAreaView>
  );
}

/** Completed steps are yellow with a check, the current one black, upcoming ones outlined. */
export const EnquiryProgressStepper = React.memo(function EnquiryProgressStepper({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  const { styles, CARE } = useCommonStyles();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${currentStep + 1} of ${steps.length}: ${steps[currentStep] || ''}`}
      style={styles.stepper}
    >
      <View style={styles.stepCircles}>
        {steps.map((label, index) => {
          const done = index < currentStep;
          const active = index === currentStep;
          return (
            <React.Fragment key={label}>
              {index > 0 && <View style={[styles.stepLine, index <= currentStep && styles.stepLineDone]} />}
              <View style={[styles.stepCircle, done && styles.stepCircleDone, active && styles.stepCircleActive]}>
                {done
                  ? <MaterialIcons name="check" size={17} color={lightPalette.ink} />
                  : <Text style={[styles.stepNumber, active && { color: CARE.onInk }]}>{index + 1}</Text>}
              </View>
            </React.Fragment>
          );
        })}
      </View>
      <View style={styles.stepLabels}>
        {steps.map((label, index) => (
          <Text
            key={label}
            numberOfLines={1}
            style={[styles.stepLabel, index <= currentStep && styles.stepLabelActive, index === 0 && styles.stepLabelFirst, index === steps.length - 1 && styles.stepLabelLast]}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
});

/** Full-width primary action: black with white text and a yellow arrow (yellow in dark mode). */
export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  testID,
  arrow = true,
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  arrow?: boolean;
  /** A leading icon, such as "plus". */
  icon?: string;
}) {
  const { styles, CARE, isDark } = useCommonStyles();
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={loading ? `${label}, loading` : label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.button, inactive && styles.buttonDisabled, pressed && styles.buttonPressed]}
    >
      <View style={styles.buttonContent}>
        {loading && <ActivityIndicator color={CARE.onInk} />}
        {!loading && !!icon && <MaterialCommunityIcons name={icon} size={22} color={CARE.onInk} />}
        <Text style={styles.buttonText} numberOfLines={1}>{label}</Text>
      </View>
      {arrow && !loading && (
        <MaterialCommunityIcons
          name="arrow-right"
          size={24}
          color={inactive ? CARE.onInk : isDark ? lightPalette.ink : lightPalette.brand}
          style={styles.buttonArrow}
        />
      )}
    </Pressable>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  const { styles, CARE } = useCommonStyles();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={styles.errorBanner}>
      <MaterialIcons name="error-outline" size={18} color={CARE.error} />
      <Text style={styles.errorBannerText}>{message}</Text>
    </View>
  );
}

/** A card section's heading: an icon on a cream tile, a title, and optional subtitle or badge. */
export function SectionHeading({ icon, title, subtitle, badge, onEdit }: { icon: string; title: string; subtitle?: string; badge?: string; onEdit?: () => void }) {
  const { styles, CARE } = useCommonStyles();
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionIcon}><MaterialCommunityIcons name={icon} size={19} color={CARE.text} /></View>
      <View style={styles.sectionCopy}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      {!!badge && <View style={styles.sectionBadge}><Text style={styles.sectionBadgeText}>{badge}</Text></View>}
      {!!onEdit && <EditButton label={title} onPress={onEdit} />}
    </View>
  );
}

export function EditButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { styles, CARE } = useCommonStyles();
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Edit ${label.toLowerCase()}`} hitSlop={8} onPress={onPress} style={styles.editButton}>
      <MaterialCommunityIcons name="pencil-outline" size={14} color={CARE.text} />
      <Text style={styles.editText}>Edit</Text>
    </TouchableOpacity>
  );
}

/** A status pill coloured by the service's status code; unknown codes are neutral. */
export function EnquiryStatusBadge({ status, label }: { status: string; label: string }) {
  const { styles } = useCommonStyles();
  const colors = statusColorFor(status);
  return (
    <View accessibilityLabel={`Status: ${label}`} style={[styles.status, { backgroundColor: colors.background }]}>
      <View style={[styles.statusDot, { backgroundColor: colors.text }]} />
      <Text numberOfLines={1} style={[styles.statusText, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

export const useCommonStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  page: { flex: 1, backgroundColor: CARE.surface },
<<<<<<< HEAD
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerSpacer: { width: 48, height: 48 },
  headerText: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 19, lineHeight: 25, fontWeight: '700', color: CARE.text, textAlign: 'center', letterSpacing: -0.3 },
=======
  header: { minHeight: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerSpacer: { width: 48, height: 48 },
  headerText: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 17, lineHeight: 25, fontWeight: '700', color: CARE.text, textAlign: 'center', letterSpacing: -0.3 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  progressTrack: { flexDirection: 'row', gap: 4, paddingHorizontal: 20, paddingBottom: 8 },
  progressSegment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: CARE.border },
  progressActive: { backgroundColor: CARE.accent },

  stepper: { paddingHorizontal: 24, paddingTop: 4, paddingBottom: 12 },
  stepCircles: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  stepCircle: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: '#C9CCD3', backgroundColor: CARE.surface, alignItems: 'center', justifyContent: 'center' },
  stepCircleActive: { borderColor: CARE.ink, backgroundColor: CARE.ink },
  stepCircleDone: { borderColor: CARE.accent, backgroundColor: CARE.accent },
  stepNumber: { color: CARE.muted, fontSize: 13, fontWeight: '700' },
  stepLine: { flex: 1, height: 2, borderRadius: 1, backgroundColor: CARE.border, marginHorizontal: 6 },
  stepLineDone: { backgroundColor: CARE.accent },
  stepLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  stepLabel: { width: 70, textAlign: 'center', color: CARE.muted, fontSize: 11.5, fontWeight: '500' },
  stepLabelFirst: { marginLeft: -12 },
  stepLabelLast: { marginRight: -12 },
  stepLabelActive: { color: CARE.text, fontWeight: '700' },

  body: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
<<<<<<< HEAD
  title: { fontSize: 19, fontWeight: '700', color: CARE.text, marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: CARE.text, marginBottom: 8, marginTop: 14 },
  text: { color: CARE.text, fontSize: 14.5, lineHeight: 21 },
  muted: { color: CARE.muted, fontSize: 13.5, lineHeight: 20 },
=======
  title: { fontSize: 17, fontWeight: '700', color: CARE.text, marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: CARE.text, marginBottom: 8, marginTop: 14 },
  text: { color: CARE.text, fontSize: 14, lineHeight: 21 },
  muted: { color: CARE.muted, fontSize: 13, lineHeight: 20 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  input: {
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radii.input,
    minHeight: 50,
    paddingHorizontal: 16,
    color: CARE.text,
    backgroundColor: CARE.surfaceSoft,
<<<<<<< HEAD
    fontSize: 15.5,
=======
    fontSize: 14,
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  },
  error: { color: CARE.error, fontSize: 13, marginTop: 6, flexShrink: 1 },
  button: {
    backgroundColor: CARE.ink,
    borderRadius: radii.button,
<<<<<<< HEAD
    minHeight: 56,
=======
    minHeight: 50,
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 52,
  },
  buttonDisabled: { backgroundColor: lightPalette.disabled },
  buttonPressed: { transform: [{ scale: 0.985 }], opacity: 0.92 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
<<<<<<< HEAD
  buttonText: { color: CARE.onInk, fontSize: 17, fontWeight: '700' },
=======
  buttonText: { color: CARE.onInk, fontSize: 15, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  buttonArrow: { position: 'absolute', right: 20 },
  outline: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: CARE.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: CARE.error === lightPalette.error ? lightPalette.errorSurface : '#4D2424',
    marginBottom: 12,
  },
  errorBannerText: { color: CARE.error, flex: 1, fontSize: 14, lineHeight: 19 },

  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  sectionIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center' },
  sectionCopy: { flex: 1 },
<<<<<<< HEAD
  sectionTitle: { color: CARE.text, fontSize: 16.5, lineHeight: 22, fontWeight: '700' },
  sectionSubtitle: { color: CARE.muted, fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  sectionBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: CARE.surfaceSoft },
  sectionBadgeText: { color: CARE.muted, fontSize: 11.5, fontWeight: '700' },
  editButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: CARE.surfaceSoft },
  editText: { color: CARE.text, fontSize: 12.5, fontWeight: '700' },

  status: { minHeight: 28, maxWidth: '100%', borderRadius: 14, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12.5, fontWeight: '700', flexShrink: 1 },
=======
  sectionTitle: { color: CARE.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  sectionSubtitle: { color: CARE.muted, fontSize: 13, lineHeight: 17, marginTop: 2 },
  sectionBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: CARE.surfaceSoft },
  sectionBadgeText: { color: CARE.muted, fontSize: 11.5, fontWeight: '700' },
  editButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: CARE.surfaceSoft },
  editText: { color: CARE.text, fontSize: 13, fontWeight: '700' },

  status: { minHeight: 28, maxWidth: '100%', borderRadius: 14, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
}));
