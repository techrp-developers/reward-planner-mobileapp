import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = {
  /** 1 Details · 2 Review & Pay · 3 Documents */
  step: 1 | 2 | 3;
  /**
   * Show the Documents step. Leave false when the booking has no documents so
   * the journey never implies an upload that isn't needed.
   */
  showDocuments?: boolean;
  /** Called only for a step the caller has explicitly made safe to revisit. */
  onStepPress?: (step: 1 | 2 | 3) => void;
  canNavigateToStep?: (step: 1 | 2 | 3) => boolean;
};

const STEPS = ['Details', 'Review & Pay', 'Documents'] as const;

/** Booking journey progress: Details → Review & Pay → Documents (when applicable). */
function BookingProgress({ step, showDocuments = true, onStepPress, canNavigateToStep }: Props) {
  const { colors } = useServicesTheme();
  const steps = showDocuments ? STEPS : STEPS.slice(0, 2);

  return (
    <View
      style={[styles.wrap, { backgroundColor: colors.surface, borderBottomColor: colors.divider }]}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${steps.length}: ${steps[step - 1] ?? ''}`}
    >
      {steps.map((label, index) => {
        const number = index + 1;
        const destinationStep = number as 1 | 2 | 3;
        const done = number < step;
        const active = number === step;
        const canNavigate = !active && Boolean(onStepPress)
          && (canNavigateToStep?.(destinationStep) ?? destinationStep < step);
        const tone = done || active ? colors.primary : colors.subtle;
        return (
          <React.Fragment key={label}>
            {index > 0 ? (
              <View style={[styles.line, { backgroundColor: number <= step ? colors.primary : colors.divider }]} />
            ) : null}
            <Pressable
              style={({ pressed }) => [styles.step, pressed && canNavigate && styles.stepPressed]}
              disabled={!canNavigate}
              onPress={() => onStepPress?.(destinationStep)}
              accessibilityRole="button"
              accessibilityLabel={canNavigate ? `Go to step ${number}: ${label}` : `Step ${number}: ${label}`}
              accessibilityState={{ disabled: !canNavigate, selected: active }}
            >
              <View
                style={[
                  styles.dot,
                  { borderColor: tone },
                  (done || active) && { backgroundColor: colors.primary },
                ]}
              >
                {done ? (
                  <MaterialIcons name="check" size={14} color="#FFFFFF" />
                ) : (
                  <Text style={[styles.dotText, { color: active ? '#FFFFFF' : tone }]}>{number}</Text>
                )}
              </View>
              <Text style={[styles.label, { color: active ? colors.text : colors.muted }, active && styles.labelActive]}>
                {label}
              </Text>
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

export default memo(BookingProgress);

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, minHeight: 44, paddingHorizontal: 2 },
  stepPressed: { opacity: 0.72 },
  dot: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontSize: 10, fontWeight: '700' },
  label: { fontSize: 11.5, fontWeight: '500', flexShrink: 1 },
  labelActive: { fontWeight: '700' },
  line: { flex: 1, height: 1 },
});
