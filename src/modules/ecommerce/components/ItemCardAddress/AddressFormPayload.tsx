import { useTranslation } from 'react-i18next';
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Dropdown } from "react-native-element-dropdown";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import AddressHeader from "./AddressHeader";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchAllStates } from "../../api/AddressApi";
import { useAlert } from "../alerts";
import { useAppTheme } from "../../../../theme/ThemeContext";

type AddressTag = "Home" | "Work" | "Other";

type StateOption = {
  state_id: number;
  state_name: string;
};

export type AddressFormPayload = {
  saveAs: AddressTag;
  flatHouseBuilding: string;
  areaLocality: string;
  fullAddress: string;
  landmark?: string;
  name?: string;
  phone?: string;
  pincode: string;
  city: string;
  state?: string;
  state_id?: number;
  isDefault?: boolean;
};

type Props = {
  visible: boolean;
  fullAddress: string;
  defaultName?: string;
  defaultPhone?: string;
  accountEmail?: string;
  title?: string;
  initialValues?: Partial<AddressFormPayload>;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (payload: AddressFormPayload) => Promise<void> | void;
};

const ADDRESS_TAGS: AddressTag[] = ["Home", "Work", "Other"];

const normalizePhone = (value: string | undefined) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits.slice(0, 10);
};

function useStates() {
  const [states, setStates] = useState<StateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = React.useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetchAllStates(forceRefresh);
      const nextStates = Array.isArray(res?.data) ? res.data : [];
      setStates(nextStates);
      setError(nextStates.length === 0);
    } catch {
      setStates([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { states, loading, error, retry: () => load(true) };
}

type FormFields = {
  saveAs: AddressTag;
  flatHouseBuilding: string;
  areaLocality: string;
  landmark: string;
  name: string;
  phone: string;
  pincode: string;
  city: string;
  stateId: number | null;
  stateName: string;
};

function buildInitialFields(
  initialValues: Partial<AddressFormPayload> | undefined,
  defaultName?: string,
  defaultPhone?: string
): FormFields {
  return {
    saveAs: initialValues?.saveAs ?? "Home",
    flatHouseBuilding: initialValues?.flatHouseBuilding ?? "",
    areaLocality: initialValues?.areaLocality ?? "",
    landmark: initialValues?.landmark ?? "",
    name: initialValues?.name ?? defaultName ?? "",
    phone: normalizePhone(initialValues?.phone ?? defaultPhone),
    pincode: initialValues?.pincode ?? "",
    city: initialValues?.city ?? "",
    stateId: initialValues?.state_id ?? null,
    stateName: initialValues?.state ?? "",
  };
}

function AddressDetailsSheet({
  visible,
  fullAddress,
  defaultName,
  defaultPhone,
  accountEmail = "",
  title,
  initialValues,
  submitLabel,
  onClose,
  onSubmit,
}: Props) {
  const { t: translateUi } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const alert = useAlert();
  const { isDark } = useAppTheme();
  const { states, loading: statesLoading, error: statesError, retry: retryStates } = useStates();

  const [fields, setFields] = useState<FormFields>(() =>
    buildInitialFields(initialValues, defaultName, defaultPhone)
  );
  const [isDefault, setIsDefault] = useState(initialValues?.isDefault ?? true);
  const submittingRef = useRef(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  // Re-sync fields if the record being edited changes while the sheet stays mounted.
  useEffect(() => {
    setFields(buildInitialFields(initialValues, defaultName, defaultPhone));
    setTouched({});
    setIsDefault(initialValues?.isDefault ?? true);
  }, [initialValues, defaultName, defaultPhone]);

  // Backfill pincode from a freeform address string (e.g. picked from the map) if not already set.
  useEffect(() => {
    if (fields.pincode || !fullAddress) return;
    const match = fullAddress.match(/(\d{6})/);
    if (match) {
      setFields(prev => ({ ...prev, pincode: match[1] }));
    }
  }, [fullAddress, fields.pincode]);

  // If only a state name was supplied (no id), resolve it once the states list loads.
  useEffect(() => {
    if (fields.stateId !== null || !fields.stateName || states.length === 0) return;
    const matched = states.find(
      s => s.state_name.toLowerCase() === fields.stateName.toLowerCase()
    );
    if (matched) {
      setFields(prev => ({ ...prev, stateId: matched.state_id }));
    }
  }, [fields.stateId, fields.stateName, states]);

  const setField = <K extends keyof FormFields>(key: K, value: FormFields[K]) => {
    setFields(prev => ({ ...prev, [key]: value }));
  };

  const markTouched = (key: string) => setTouched(prev => ({ ...prev, [key]: true }));

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    const flatHouseBuilding = fields.flatHouseBuilding.trim();
    const areaLocality = fields.areaLocality.trim();
    const pincode = fields.pincode.trim();
    const city = fields.city.trim();
    const name = fields.name.trim();
    const phone = fields.phone.trim();

    if (flatHouseBuilding && flatHouseBuilding.length < 2) e.flatHouseBuilding = translateUi('addressUi.minLength');

    if (!areaLocality) {
      e.areaLocality = translateUi('addressUi.localityRequired');
    } else if (areaLocality.length < 2) {
      e.areaLocality = translateUi('addressUi.minLength');
    }

    if (!pincode) {
      e.pincode = translateUi('addressUi.pincodeRequired');
    } else if (!/^[1-9]\d{5}$/.test(pincode)) {
      e.pincode = translateUi('addressUi.pincodeInvalid');
    }

    if (!city) {
      e.city = translateUi('addressUi.cityRequired');
    } else if (city.length < 2) {
      e.city = translateUi('addressUi.cityInvalid');
    }

    if (fields.stateId === null) e.stateId = translateUi('addressUi.stateRequired');

    if (!name) {
      e.name = translateUi('addressUi.nameRequired');
    } else if (name.length < 2) {
      e.name = translateUi('addressUi.nameInvalid');
    }

    if (!phone) {
      e.phone = translateUi('addressUi.phoneRequired');
    } else if (!/^[6-9]\d{9}$/.test(phone)) {
      e.phone = translateUi('addressUi.phoneInvalid');
    }

    return e;
  }, [fields, translateUi]);

  const canSubmit = Object.keys(errors).length === 0 && !submitting;

  if (!visible) return null;

  const handleSubmit = async () => {
    if (submittingRef.current) return;
    setTouched({
      flatHouseBuilding: true,
      areaLocality: true,
      pincode: true,
      city: true,
      stateId: true,
      name: true,
      phone: true,
    });

    if (!canSubmit) return;

    try {
      submittingRef.current = true;
      setSubmitting(true);
      await onSubmit({
        saveAs: fields.saveAs,
        flatHouseBuilding: fields.flatHouseBuilding.trim(),
        areaLocality: fields.areaLocality.trim(),
        fullAddress,
        landmark: fields.landmark.trim() || undefined,
        name: fields.name.trim(),
        phone: fields.phone.trim(),
        pincode: fields.pincode.trim(),
        city: fields.city.trim(),
        state_id: fields.stateId ?? undefined,
        state: fields.stateName.trim() || undefined,
        isDefault,
      });
    } catch (err: any) {
      console.error("Failed to save address:", err);
      alert.error(translateUi('failed'), err?.response?.data?.message || translateUi('addressUi.saveFailed'));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const colors = {
    background: isDark ? '#161616' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#292929',
    muted: isDark ? '#A0A0A0' : '#999999',
    border: isDark ? '#666666' : '#B8BAC4',
    soft: isDark ? '#222222' : '#F8F8F8',
  };
  const renderInput = (key: 'flatHouseBuilding' | 'areaLocality' | 'landmark' | 'pincode' | 'city' | 'name' | 'phone', label: string, maxLength: number) => (
    <View style={styles.field}>
      <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.muted}
        value={fields[key]} editable={!submitting} maxLength={maxLength}
        keyboardType={key === 'phone' ? 'phone-pad' : key === 'pincode' ? 'number-pad' : 'default'}
        onChangeText={value => setField(key, key === 'phone' || key === 'pincode' ? value.replace(/\D/g, '') : value)}
        onBlur={() => markTouched(key)} selectionColor={colors.text}
        style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: key === 'city' ? colors.soft : colors.background }, touched[key] && errors[key] ? styles.inputError : null]} />
      {touched[key] && errors[key] ? <Text style={styles.errorText}>{errors[key]}</Text> : null}
    </View>
  );
  return (
    <KeyboardAvoidingView style={[styles.screen, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AddressHeader title={title || translateUi('addressUi.addTitle')} onBack={onClose} disabled={submitting} />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{translateUi('addressUi.addressInfo')}</Text>
        {renderInput('flatHouseBuilding', translateUi('addressUi.flat'), 120)}
        {renderInput('areaLocality', translateUi('addressUi.locality'), 120)}
        {renderInput('landmark', translateUi('addressUi.landmark'), 100)}
        {renderInput('pincode', translateUi('addressUi.pincode'), 6)}
        <View style={styles.cityRow}>
          <View style={styles.column}>{renderInput('city', translateUi('addressUi.city'), 60)}</View>
          <View style={[styles.column, styles.field]}>
            <Dropdown accessibilityLabel={translateUi('addressUi.state')} style={[styles.input, { borderColor: colors.border, backgroundColor: colors.soft }, touched.stateId && errors.stateId ? styles.inputError : null]}
              data={states} labelField="state_name" valueField="state_id" value={fields.stateId} disable={statesLoading || statesError || submitting}
              placeholder={translateUi(statesLoading ? 'addressUi.loadingStates' : 'addressUi.state')}
              placeholderStyle={[styles.inputText, { color: colors.muted }]} selectedTextStyle={[styles.inputText, { color: colors.text }]}
              itemTextStyle={[styles.inputText, { color: colors.text }]} containerStyle={{ backgroundColor: colors.background, borderColor: colors.border }} activeColor={colors.soft}
              onChange={item => { setField('stateId', item.state_id); setField('stateName', item.state_name); markTouched('stateId'); }}
              renderRightIcon={() => statesLoading ? <ActivityIndicator size="small" color={colors.text} /> : <MaterialCommunityIcons name="chevron-down" size={18} color={colors.text} />} />
            {statesError ? <TouchableOpacity accessibilityRole="button" onPress={retryStates}><Text style={[styles.retryText, { color: colors.text }]}>{translateUi('addressUi.retryStates')}</Text></TouchableOpacity> : null}
            {touched.stateId && errors.stateId ? <Text style={styles.errorText}>{errors.stateId}</Text> : null}
          </View>
        </View>
        <View style={styles.chipRow}>
          {ADDRESS_TAGS.map(tag => {
            const active = fields.saveAs === tag;
            const color = active ? colors.background : colors.text;
            return <TouchableOpacity key={tag} accessibilityRole="radio" accessibilityState={{ checked: active }} disabled={submitting} onPress={() => setField('saveAs', tag)} style={[styles.chip, { borderColor: colors.text, backgroundColor: active ? colors.text : colors.background }]}>
              <MaterialCommunityIcons name={tag === 'Home' ? 'home-outline' : tag === 'Work' ? 'briefcase-outline' : 'map-marker-outline'} size={20} color={color} />
              <Text style={[styles.chipText, { color }]}>{translateUi('addressUi.' + tag.toLowerCase())}</Text>
            </TouchableOpacity>;
          })}
        </View>
        <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: isDefault }} disabled={submitting} onPress={() => setIsDefault(value => !value)} style={styles.defaultRow}>
          <MaterialCommunityIcons name={isDefault ? 'checkbox-marked' : 'checkbox-blank-outline'} size={25} color={colors.text} />
          <Text style={[styles.defaultText, { color: colors.text }]}>{translateUi('addressUi.markDefault')}</Text>
        </TouchableOpacity>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{translateUi('addressUi.contactInfo')}</Text>
        {renderInput('name', translateUi('name'), 120)}
        <TextInput accessibilityLabel={translateUi('addressUi.accountEmail')} editable={false} value={accountEmail} placeholder={translateUi('email')} placeholderTextColor={colors.muted} style={[styles.input, styles.field, { color: colors.text, borderColor: colors.border, backgroundColor: colors.soft }]} />
        {renderInput('phone', translateUi('phone'), 10)}
      </ScrollView>
      <View style={[styles.footer, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity accessibilityRole="button" disabled={submitting} onPress={handleSubmit} style={[styles.saveButton, { backgroundColor: colors.text }, submitting && styles.disabled]}>
          {submitting ? <ActivityIndicator color={colors.background} /> : <Text style={[styles.saveText, { color: colors.background }]}>{submitLabel || translateUi('addressUi.save')}</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
export default AddressDetailsSheet;
const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginTop: 10, marginBottom: 16 },
  field: { marginBottom: 16 },
  input: { minHeight: 50, borderWidth: 1, borderRadius: 7, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, fontWeight: '600' },
  inputText: { fontSize: 14, fontWeight: '600' },
  inputError: { borderColor: '#DC2626' },
  errorText: { color: '#DC2626', fontSize: 12, marginTop: 5 },
  cityRow: { flexDirection: 'row', gap: 16 },
  column: { flex: 1, minWidth: 0 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { minHeight: 44, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { fontSize: 14, fontWeight: '600' },
  defaultRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, marginVertical: 8 },
  defaultText: { flex: 1, fontSize: 14, fontWeight: '700' },
  retryText: { fontSize: 12, textDecorationLine: 'underline', paddingVertical: 8 },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  saveButton: { borderRadius: 999, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
