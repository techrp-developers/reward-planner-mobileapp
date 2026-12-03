import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
};

const STEPS = ['Details', 'Review & Pay', 'Documents'] as const;

/** Booking journey progress: Details → Review & Pay → Documents (when applicable). */
function BookingProgress({ step, showDocuments = true }: Props) {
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
        const done = number < step;
        const active = number === step;
        const tone = done || active ? colors.primary : colors.subtle;
        return (
          <React.Fragment key={label}>
            {index > 0 ? (
              <View style={[styles.line, { backgroundColor: number <= step ? colors.primary : colors.divider }]} />
            ) : null}
            <View style={styles.step}>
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
              <Text style={[styles.label, { color: active ? colors.text : colors.muted }, active && styles.labelActive]} numberOfLines={1}>
                {label}
              </Text>
            </View>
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
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  step: { alignItems: 'center', width: 84 },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontSize: 12, fontWeight: '700' },
  label: { marginTop: 5, fontSize: 12, fontWeight: '500' },
  labelActive: { fontWeight: '700' },
  line: { flex: 1, height: 2, marginTop: 12, borderRadius: 1 },
});
