import React, { memo, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type KeyboardTypeOptions,
  type LayoutChangeEvent,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import type { BookingAnswer, BookingAnswers, BookingField } from '../../types/ServiceBookingTypes';
import { conditionValues, isFieldRequired, isFieldVisible, SUPPORTED_INPUT_TYPES } from '../../utils/bookingForm';
import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = {
  fields: BookingField[];
  answers: BookingAnswers;
  errors: Record<string, string>;
  onChange: (key: string, value: BookingAnswer) => void;
  /** Reports each field's y offset inside the form so the screen can scroll to the first error. */
  onFieldLayout?: (key: string, y: number) => void;
  disabled?: boolean;
};

/** Turns typed digits into YYYY-MM-DD as the customer types (no timezone involved). */
export const formatDateInput = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
};

const KEYBOARDS: Partial<Record<BookingField['input_type'], KeyboardTypeOptions>> = {
  number: 'decimal-pad',
  email: 'email-address',
  mobile: 'phone-pad',
  date: 'number-pad',
};

/** Renders a published booking form. Every rule comes from the API; nothing is service-specific. */
function DynamicBookingForm({ fields, answers, errors, onChange, onFieldLayout, disabled }: Props) {
  const { colors, isDark } = useServicesTheme();
  const [picker, setPicker] = useState<BookingField | null>(null);
  const values = useMemo(() => conditionValues(fields, answers), [fields, answers]);
  const inputSurface = isDark ? colors.surfaceAlt : '#FAF9FF';

  const renderInput = (field: BookingField) => {
    const value = answers[field.key];
    const error = errors[field.key];
    const borderColor = error ? '#DC2626' : colors.border;

    switch (field.input_type) {
      case 'radio':
        return (
          <View style={styles.choiceWrap} accessibilityRole="radiogroup">
            {(field.options || []).map(option => {
              const selected = value === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  disabled={disabled}
                  onPress={() => onChange(field.key, option.value)}
                  style={[
                    styles.choice,
                    { borderColor: selected ? colors.primary : borderColor, backgroundColor: selected ? colors.iconBg : inputSurface },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                >
                  <MaterialIcons name={selected ? 'radio-button-checked' : 'radio-button-unchecked'} size={18} color={selected ? colors.primary : colors.subtle} />
                  <Text style={[styles.choiceText, { color: colors.text }]}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );
      case 'checkbox': {
        if (field.options && field.options.length) {
          const chosen = Array.isArray(value) ? value : [];
          return (
            <View style={styles.choiceWrap}>
              {field.options.map(option => {
                const checked = chosen.includes(option.value);
                return (
                  <TouchableOpacity
                    key={option.value}
                    disabled={disabled}
                    onPress={() => onChange(field.key, checked ? chosen.filter(v => v !== option.value) : [...chosen, option.value])}
                    style={[
                      styles.choice,
                      { borderColor: checked ? colors.primary : borderColor, backgroundColor: checked ? colors.iconBg : inputSurface },
                    ]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                  >
                    <MaterialIcons name={checked ? 'check-box' : 'check-box-outline-blank'} size={18} color={checked ? colors.primary : colors.subtle} />
                    <Text style={[styles.choiceText, { color: colors.text }]}>{option.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        }
        const ticked = value === true;
        return (
          <TouchableOpacity
            disabled={disabled}
            onPress={() => onChange(field.key, !ticked)}
            style={styles.tickRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ticked }}
            accessibilityLabel={field.label}
          >
            <MaterialIcons name={ticked ? 'check-box' : 'check-box-outline-blank'} size={22} color={ticked ? colors.primary : colors.subtle} />
            <Text style={[styles.tickText, { color: colors.text }]}>{field.placeholder || field.label}</Text>
          </TouchableOpacity>
        );
      }
      case 'dropdown': {
        const label = (field.options || []).find(option => option.value === value)?.label;
        return (
          <TouchableOpacity
            disabled={disabled}
            onPress={() => setPicker(field)}
            style={[styles.inputWrap, styles.selectRow, { backgroundColor: inputSurface, borderColor }]}
            accessibilityRole="button"
            accessibilityLabel={`${field.label}${label ? `, ${label}` : ''}`}
          >
            <Text style={[styles.inputText, { color: label ? colors.text : colors.subtle }]} numberOfLines={1}>
              {label || field.placeholder || 'Select'}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color={colors.muted} />
          </TouchableOpacity>
        );
      }
      case 'textarea':
        return (
          <View style={[styles.inputWrap, styles.textAreaWrap, { backgroundColor: inputSurface, borderColor }]}>
            <TextInput
              editable={!disabled}
              multiline
              value={typeof value === 'string' ? value : ''}
              onChangeText={text => onChange(field.key, text)}
              placeholder={field.placeholder || undefined}
              placeholderTextColor={colors.subtle}
              maxLength={field.validation.max_length ?? 2000}
              style={[styles.inputText, styles.textArea, { color: colors.text }]}
              textAlignVertical="top"
              accessibilityLabel={field.label}
            />
          </View>
        );
      default: {
        const isDate = field.input_type === 'date';
        const upperFormat = field.input_type === 'text' && Boolean(field.validation.format);
        return (
          <View style={[styles.inputWrap, { backgroundColor: inputSurface, borderColor }]}>
            <TextInput
              editable={!disabled}
              value={value === null || value === undefined ? '' : String(value)}
              onChangeText={text => onChange(field.key, isDate ? formatDateInput(text) : text)}
              placeholder={field.placeholder || (isDate ? 'YYYY-MM-DD' : undefined)}
              placeholderTextColor={colors.subtle}
              keyboardType={KEYBOARDS[field.input_type] ?? 'default'}
              autoCapitalize={upperFormat ? 'characters' : field.input_type === 'email' ? 'none' : 'sentences'}
              autoCorrect={false}
              maxLength={isDate ? 10 : field.input_type === 'mobile' ? 14 : field.validation.max_length ?? 255}
              style={[styles.inputText, { color: colors.text }]}
              accessibilityLabel={field.label}
            />
          </View>
        );
      }
    }
  };

  return (
    <View>
      {fields.map(field => {
        if (!isFieldVisible(field, values)) return null;
        const supported = SUPPORTED_INPUT_TYPES.has(field.input_type);
        const required = isFieldRequired(field, values);
        const error = errors[field.key];
        return (
          <View
            key={field.key}
            style={styles.field}
            onLayout={(event: LayoutChangeEvent) => onFieldLayout?.(field.key, event.nativeEvent.layout.y)}
          >
            {field.input_type === 'checkbox' && !field.options?.length && !field.placeholder ? null : (
              <Text style={[styles.label, { color: colors.text }]}>
                {field.label}
                {required ? <Text style={styles.star}> *</Text> : null}
              </Text>
            )}
            {supported ? (
              renderInput(field)
            ) : (
              <Text style={styles.errorText}>
                This question can't be answered in this version of the app. Please update the app to continue.
              </Text>
            )}
            {field.help_text ? <Text style={[styles.help, { color: colors.muted }]}>{field.help_text}</Text> : null}
            {error ? <Text style={styles.errorText} accessibilityLiveRegion="polite">{error}</Text> : null}
          </View>
        );
      })}

      <Modal visible={Boolean(picker)} transparent animationType="fade" onRequestClose={() => setPicker(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setPicker(null)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text, borderBottomColor: colors.divider }]}>{picker?.label}</Text>
            <FlatList
              data={picker?.options || []}
              keyExtractor={option => option.value}
              renderItem={({ item: option }) => {
                const selected = picker ? answers[picker.key] === option.value : false;
                return (
                  <TouchableOpacity
                    style={[styles.optionRow, { borderBottomColor: colors.divider }]}
                    onPress={() => {
                      if (picker) onChange(picker.key, option.value);
                      setPicker(null);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.optionText, { color: selected ? colors.primary : colors.text }, selected && styles.optionSelected]}>
                      {option.label}
                    </Text>
                    {selected ? <MaterialIcons name="check" size={18} color={colors.primary} /> : null}
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export default memo(DynamicBookingForm);

const styles = StyleSheet.create({
  field: { marginTop: 14 },
  label: { fontSize: 13, fontWeight: '500' },
  star: { color: '#E11D48', fontWeight: '600' },
  inputWrap: {
    marginTop: 6,
    borderWidth: 1.2,
    borderRadius: 10,
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inputText: { fontSize: 14, padding: 0, margin: 0, flex: 1 },
  textAreaWrap: { minHeight: 96, paddingVertical: 10, justifyContent: 'flex-start' },
  textArea: { minHeight: 76 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 42,
  },
  choiceText: { fontSize: 13.5, fontWeight: '500' },
  tickRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 4 },
  tickText: { flex: 1, fontSize: 13.5 },
  help: { marginTop: 5, fontSize: 12, lineHeight: 16 },
  errorText: { marginTop: 5, fontSize: 12, color: '#DC2626', fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.38)', justifyContent: 'center', paddingHorizontal: 24 },
  modalCard: { borderRadius: 12, paddingVertical: 8, maxHeight: 420 },
  modalTitle: { fontSize: 14, fontWeight: '600', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionText: { fontSize: 14, flex: 1 },
  optionSelected: { fontWeight: '600' },
});
