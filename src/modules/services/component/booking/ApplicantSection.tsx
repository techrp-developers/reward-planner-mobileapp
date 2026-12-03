import React, { memo } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, type LayoutChangeEvent } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import type { ApplicantType, BookingApplicantProfile } from '../../types/ServiceBookingTypes';
import { relationshipLabel, type SomeoneElseInput } from '../../utils/bookingForm';
import { useServicesTheme } from '../../utils/useServicesTheme';

/** Values typed for "Myself" only where the profile has none (the server ignores the rest). */
export type SelfFallback = { name: string; mobile: string; email: string };

type Props = {
  options: ApplicantType[];
  relationships: string[];
  self: BookingApplicantProfile;
  applicantType: ApplicantType;
  onApplicantTypeChange: (type: ApplicantType) => void;
  someoneElse: SomeoneElseInput;
  onSomeoneElseChange: (next: SomeoneElseInput) => void;
  selfFallback: SelfFallback;
  onSelfFallbackChange: (next: SelfFallback) => void;
  errors: Record<string, string>;
  onLayout?: (event: LayoutChangeEvent) => void;
  disabled?: boolean;
};

const OPTION_LABELS: Record<ApplicantType, { title: string; icon: string }> = {
  self: { title: 'Myself', icon: 'person' },
  someone_else: { title: 'Someone else', icon: 'group' },
};

/** "Who is this service for?" — Myself (account details, read-only) or Someone else. */
function ApplicantSection({
  options,
  relationships,
  self,
  applicantType,
  onApplicantTypeChange,
  someoneElse,
  onSomeoneElseChange,
  selfFallback,
  onSelfFallbackChange,
  errors,
  onLayout,
  disabled,
}: Props) {
  const { colors, isDark } = useServicesTheme();
  const inputSurface = isDark ? colors.surfaceAlt : '#FAF9FF';

  const input = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    errorKey: string,
    extra: Partial<React.ComponentProps<typeof TextInput>> = {},
    required = true,
  ) => (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>
        {label}
        {required ? <Text style={styles.star}> *</Text> : null}
      </Text>
      <View style={[styles.inputWrap, { backgroundColor: inputSurface, borderColor: errors[errorKey] ? '#DC2626' : colors.border }]}>
        <TextInput
          editable={!disabled}
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={colors.subtle}
          autoCorrect={false}
          style={[styles.inputText, { color: colors.text }]}
          accessibilityLabel={label}
          {...extra}
        />
      </View>
      {errors[errorKey] ? <Text style={styles.errorText}>{errors[errorKey]}</Text> : null}
    </View>
  );

  const readOnlyRow = (icon: string, value: string | null, fallback: React.ReactNode) =>
    value ? (
      <View style={styles.readOnlyRow}>
        <MaterialIcons name={icon} size={18} color={colors.muted} />
        <Text style={[styles.readOnlyText, { color: colors.text }]} numberOfLines={1}>{value}</Text>
      </View>
    ) : (
      fallback
    );

  return (
    <View onLayout={onLayout} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">Who is this service for?</Text>

      <View style={styles.optionRow}>
        {options.map(option => {
          const selected = applicantType === option;
          return (
            <TouchableOpacity
              key={option}
              disabled={disabled}
              onPress={() => onApplicantTypeChange(option)}
              style={[
                styles.option,
                { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.iconBg : inputSurface },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
            >
              <MaterialIcons name={OPTION_LABELS[option].icon} size={18} color={selected ? colors.primary : colors.muted} />
              <Text style={[styles.optionText, { color: selected ? colors.primary : colors.text }]}>{OPTION_LABELS[option].title}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {errors.applicant_type ? <Text style={styles.errorText}>{errors.applicant_type}</Text> : null}

      {applicantType === 'self' ? (
        <View style={[styles.selfBox, { backgroundColor: inputSurface }]}>
          <Text style={[styles.selfNote, { color: colors.muted }]}>From your account. Update these in your profile.</Text>
          {readOnlyRow('badge', self.name,
            input('Full name', selfFallback.name, text => onSelfFallbackChange({ ...selfFallback, name: text }), 'applicant.name', { autoCapitalize: 'words' }))}
          {readOnlyRow('phone-iphone', self.mobile,
            input('Mobile number', selfFallback.mobile, text => onSelfFallbackChange({ ...selfFallback, mobile: text }), 'applicant.mobile', { keyboardType: 'phone-pad', maxLength: 14 }))}
          {readOnlyRow('mail-outline', self.email,
            input('Email', selfFallback.email, text => onSelfFallbackChange({ ...selfFallback, email: text }), 'applicant.email', { keyboardType: 'email-address', autoCapitalize: 'none' }, false))}
        </View>
      ) : (
        <View>
          {input('Applicant full name', someoneElse.name, text => onSomeoneElseChange({ ...someoneElse, name: text }), 'applicant.name', { autoCapitalize: 'words', placeholder: 'As on their documents' })}
          {input('Mobile number', someoneElse.mobile, text => onSomeoneElseChange({ ...someoneElse, mobile: text }), 'applicant.mobile', { keyboardType: 'phone-pad', maxLength: 14, placeholder: '10-digit mobile' })}
          {input('Email', someoneElse.email, text => onSomeoneElseChange({ ...someoneElse, email: text }), 'applicant.email', { keyboardType: 'email-address', autoCapitalize: 'none', placeholder: 'Optional' }, false)}
          <Text style={[styles.label, styles.relationshipLabel, { color: colors.text }]}>
            Relationship to you<Text style={styles.star}> *</Text>
          </Text>
          <View style={styles.chips}>
            {relationships.map(value => {
              const selected = someoneElse.relationship === value;
              return (
                <TouchableOpacity
                  key={value}
                  disabled={disabled}
                  onPress={() => onSomeoneElseChange({ ...someoneElse, relationship: value })}
                  style={[styles.chip, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.iconBg : inputSurface }]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                >
                  <Text style={[styles.chipText, { color: selected ? colors.primary : colors.text }]}>{relationshipLabel(value)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {errors['applicant.relationship'] ? <Text style={styles.errorText}>{errors['applicant.relationship']}</Text> : null}
          <Text style={[styles.ownerNote, { color: colors.muted }]}>You stay the account holder for this booking.</Text>
        </View>
      )}
    </View>
  );
}

export default memo(ApplicantSection);

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  heading: { fontSize: 16, fontWeight: '700' },
  optionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1.4,
  },
  optionText: { fontSize: 14, fontWeight: '600' },
  selfBox: { marginTop: 12, borderRadius: 12, padding: 12, gap: 8 },
  selfNote: { fontSize: 12 },
  readOnlyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  readOnlyText: { flex: 1, fontSize: 14, fontWeight: '500' },
  field: { marginTop: 12 },
  label: { fontSize: 13, fontWeight: '500' },
  relationshipLabel: { marginTop: 14 },
  star: { color: '#E11D48', fontWeight: '600' },
  inputWrap: { marginTop: 6, borderWidth: 1.2, borderRadius: 10, minHeight: 46, justifyContent: 'center', paddingHorizontal: 12 },
  inputText: { fontSize: 14, padding: 0, margin: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { borderWidth: 1.2, borderRadius: 18, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '500' },
  errorText: { marginTop: 5, fontSize: 12, color: '#DC2626', fontWeight: '500' },
  ownerNote: { marginTop: 12, fontSize: 12 },
});
