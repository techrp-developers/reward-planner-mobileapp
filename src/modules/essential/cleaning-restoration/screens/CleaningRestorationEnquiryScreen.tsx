import { createCareStyles } from '../theme/cleaningRestorationTokens';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary, type Asset } from 'react-native-image-picker';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../../common/auth/context/AuthContext';
import api from '../../../common/auth/api/axios';
import type { HomeStackParamList } from '../../../services/navigation/type';
import {
  getCategoryForm,
  getCustomerEnquiries,
  getCleaningRestorationError,
  submitEnquiry,
  uploadEnquiryPhoto,
  validateEnquiryPhoto,
  isFormFieldActive,
  type Answer,
  type CatalogueItem,
  type FormField,
} from '../api/cleaningRestorationAPI';
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { ErrorBanner, Page, PrimaryButton, useCommonStyles } from '../components/CleaningRestorationShared';
import { elevation, footerContentPadding } from '../theme/cleaningRestorationTokens';

type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationEnquiry'>;
type Address = {
  address_id: string | number;
  address1?: string;
  city?: string;
  zipcode?: string;
  address_type?: string;
};
type PhotoDraft = {
  id: string;
  asset: Asset;
  status: 'uploading' | 'uploaded' | 'failed';
  reference?: string;
  url?: string;
  progress?: number;
  error?: string;
};
type ItemDraft = {
  categoryId: string;
  itemName: string;
  quantity: string;
  answers: Record<string, Answer>;
  fields: FormField[];
  notes: string;
  photos: PhotoDraft[];
};

const EMPTY_ITEM = (categoryId = ''): ItemDraft => ({ categoryId, itemName: '', quantity: '1', answers: {}, fields: [], notes: '', photos: [] });
const hasValue = (value: Answer | undefined) =>
  value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0);

function isTreatmentField(field: FormField) {
  return field.fieldGroup?.toUpperCase() === 'TREATMENT';
}

function validateAnswer(field: FormField, value: Answer | undefined): string | undefined {
  if (!hasValue(value)) return field.isRequired ? 'This field is required.' : undefined;
  if (field.inputType === 'NUMBER' && (typeof value !== 'string' && typeof value !== 'number' || !Number.isFinite(Number(value)))) return 'Enter a valid number.';
  if (field.inputType === 'TEXT' && typeof value === 'string' && value.length > 1000) return 'Enter at most 1000 characters.';
  return undefined;
}

function displayAnswer(field: FormField, value: Answer | undefined): string | undefined {
  if (!hasValue(value)) return undefined;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const values = Array.isArray(value) ? value : [value];
  return values.map(entry => field.options?.find(option => option.code === String(entry))?.label || String(entry)).join(', ');
}

export function validateEnquiry(input: {
  itemName: string;
  quantity: string;
  name: string;
  mobile: string;
  city: string;
  pin: string;
  answers: Record<string, Answer>;
  fields: FormField[];
}) {
  const errors: Record<string, string> = {};
  if (!input.itemName.trim() || input.itemName.trim().length > 150) errors.itemName = 'Enter an item name (up to 150 characters).';
  if (!/^\d+$/.test(input.quantity) || Number(input.quantity) < 1 || Number(input.quantity) > 99) errors.quantity = 'Enter a quantity from 1 to 99.';
  if (!input.name.trim() || input.name.trim().length > 150) errors.name = 'Enter your name (up to 150 characters).';
  if (!/^[6-9]\d{9}$/.test(input.mobile.trim())) errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  if (!input.city.trim() || input.city.trim().length > 150) errors.city = 'Enter your city or area.';
  if (!/^\d{6}$/.test(input.pin.trim())) errors.pin = 'Enter a six-digit PIN code.';
  input.fields.forEach(field => {
    const error = validateAnswer(field, input.answers[field.fieldKey]);
    if (error) errors[field.fieldKey] = error;
  });
  return errors;
}

export default function CleaningRestorationEnquiryScreen({ navigation, route }: Props) {
  const { styles, CARE, visualColors } = useStyles();
  const { styles: common } = useCommonStyles();
  const { providerId, providerName, serviceType } = route.params;
  const availableCategories = React.useMemo(() => {
    if (route.params.categories?.length) return route.params.categories;
    return route.params.category ? [route.params.category] : [];
  }, [route.params.categories, route.params.category]);
  const [activeCategoryId, setActiveCategoryId] = React.useState(
    () => String(availableCategories[0]?.id || ''),
  );
  const category = availableCategories.find(item => String(item.id) === activeCategoryId) || availableCategories[0];
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const form = useQuery({
    queryKey: ['cleaning-restoration', 'form', String(category?.id)],
    queryFn: () => getCategoryForm(String(category?.id)),
    enabled: !!category,
    retry: false,
  });
  const fields = form.data?.filter(isFormFieldActive);
  const treatmentFields = fields?.filter(isTreatmentField) || [];
  const detailFields = fields?.filter(field => !isTreatmentField(field)) || [];
  const addresses = useQuery({
    queryKey: ['cleaning-restoration', 'addresses'],
    queryFn: async () => {
      const response = await api.get('/v1/auth/addresses');
      return (Array.isArray(response.data?.data) ? response.data.data : []) as Address[];
    },
    retry: false,
  });
  const [step, setStep] = React.useState(0);
  const [footerHeight, setFooterHeight] = React.useState(0);
  const [focusedInput, setFocusedInput] = React.useState('');
  const [currentItem, setCurrentItem] = React.useState<ItemDraft>(() => EMPTY_ITEM(String(category?.id || '')));
  const [savedItems, setSavedItems] = React.useState<ItemDraft[]>([]);
  const [name, setName] = React.useState(user?.name ?? '');
  const [mobile, setMobile] = React.useState(() => (user?.phone || '').replace(/[^\d]/g, '').slice(-10));
  const [city, setCity] = React.useState('');
  const [pin, setPin] = React.useState('');
  const [addressId, setAddressId] = React.useState('');
  const [customerNotes, setCustomerNotes] = React.useState('');
  const [pickup, setPickup] = React.useState(true);
  const [consent, setConsent] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState('');
  const [pending, setPending] = React.useState(false);
  const pendingRef = React.useRef(false);
  const [uncertain, setUncertain] = React.useState(false);
  const [checked, setChecked] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const [recent, setRecent] = React.useState<Awaited<ReturnType<typeof getCustomerEnquiries>>['items'] | null>(null);
  const scrollRef = React.useRef<ScrollView>(null);
  const inputRefs = React.useRef<Record<string, TextInput | null>>({});
  const fieldPositions = React.useRef<Record<string, number>>({});
  const firstItemInput = React.useRef<TextInput>(null);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [step]);

  const setItemValue = (key: keyof ItemDraft, value: ItemDraft[keyof ItemDraft]) =>
    setCurrentItem(previous => ({ ...previous, [key]: value }));
  const selectCategory = (nextCategory: CatalogueItem) => {
    setActiveCategoryId(String(nextCategory.id));
    setCurrentItem(previous => ({
      ...previous,
      categoryId: String(nextCategory.id),
      answers: {},
      fields: [],
    }));
    setErrors({});
  };
  const setAnswer = (key: string, value: Answer) =>
    setCurrentItem(previous => ({ ...previous, answers: { ...previous.answers, [key]: value } }));
  const errorText = (key: string) => errors[key] ? <View style={styles.inlineError}><MaterialCommunityIcons name="alert-circle-outline" size={16} color={CARE.error} /><Text accessibilityRole="alert" style={common.error}>{errors[key]}</Text></View> : null;
  const revealFirstError = (nextErrors: Record<string, string>) => {
    const first = Object.keys(nextErrors)[0];
    if (first) scrollRef.current?.scrollTo({ y: Math.max((fieldPositions.current[first] || 0) - 24, 0), animated: true });
  };
  const setFieldPosition = (key: string, y: number) => { fieldPositions.current[key] = y; };
  const scrollToField = (key: string) => {
    scrollRef.current?.scrollTo({ y: Math.max((fieldPositions.current[key] || 0) - 24, 0), animated: true });
  };
  const validateSingle = (key: string) => {
    const value = currentItem.answers[key];
    const field = fields?.find(item => item.fieldKey === key);
    let error: string | undefined;
    if (field) error = validateAnswer(field, value);
    else if (key === 'itemName' && !currentItem.itemName.trim()) error = 'Enter an item name.';
    else if (key === 'quantity' && (!/^\d+$/.test(currentItem.quantity) || Number(currentItem.quantity) < 1 || Number(currentItem.quantity) > 99)) error = 'Enter a quantity from 1 to 99.';
    else if (key === 'name' && !name.trim()) error = 'Enter your name.';
    else if (key === 'mobile' && !/^[6-9]\d{9}$/.test(mobile.trim())) error = 'Enter a valid 10-digit Indian mobile number.';
    else if (key === 'city' && !city.trim()) error = 'Enter your city or area.';
    else if (key === 'pin' && !/^\d{6}$/.test(pin.trim())) error = 'Enter a six-digit PIN code.';
    setErrors(previous => {
      const next = { ...previous };
      if (error) next[key] = error;
      else delete next[key];
      return next;
    });
  };

  const validateTreatments = () => {
    const next: Record<string, string> = {};
    treatmentFields.forEach(field => {
      const error = validateAnswer(field, currentItem.answers[field.fieldKey]);
      if (error) next[field.fieldKey] = error;
    });
    setErrors(next);
    if (Object.keys(next).length) revealFirstError(next);
    return Object.keys(next).length === 0;
  };
  const validateItem = () => {
    const next: Record<string, string> = {};
    if (!currentItem.itemName.trim() || currentItem.itemName.trim().length > 150) next.itemName = 'Enter an item name (up to 150 characters).';
    if (!/^\d+$/.test(currentItem.quantity) || Number(currentItem.quantity) < 1 || Number(currentItem.quantity) > 99) next.quantity = 'Enter a quantity from 1 to 99.';
    detailFields.forEach(field => {
      const error = validateAnswer(field, currentItem.answers[field.fieldKey]);
      if (error) next[field.fieldKey] = error;
    });
    if (currentItem.notes.length > 4000) next.notes = 'Enter at most 4000 characters.';
    setErrors(next);
    if (Object.keys(next).length) revealFirstError(next);
    return Object.keys(next).length === 0;
  };
  const validateContact = () => {
    const next: Record<string, string> = {};
    if (!name.trim() || name.trim().length > 150) next.name = 'Enter your name (up to 150 characters).';
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    if (!city.trim() || city.trim().length > 150) next.city = 'Enter your city or area.';
    if (!/^\d{6}$/.test(pin.trim())) next.pin = 'Enter a six-digit PIN code.';
    if (customerNotes.length > 4000) next.customerNotes = 'Enter at most 4000 characters.';
    setErrors(next);
    if (Object.keys(next).length) revealFirstError(next);
    return Object.keys(next).length === 0;
  };

  const addAnotherItem = () => {
    if (currentItem.photos.some(photo => photo.status === 'uploading' || photo.status === 'failed')) {
      setMessage('Retry or remove each photo that has not uploaded before adding another item.');
      return;
    }
    if (savedItems.length + 1 >= 10) {
      setMessage('An enquiry can contain up to 10 items.');
      return;
    }
    if (!validateItem()) return;
    setSavedItems(previous => [...previous, currentItem]);
    const firstCategoryId = String(availableCategories[0]?.id || '');
    setActiveCategoryId(firstCategoryId);
    setCurrentItem(EMPTY_ITEM(firstCategoryId));
    setErrors({});
    setStep(0);
  };
  const editSavedItem = (index: number) => {
    const item = savedItems[index];
    if (!item) return;
    setActiveCategoryId(item.categoryId);
    setCurrentItem(item);
    setSavedItems(previous => previous.filter((_, itemIndex) => itemIndex !== index));
    setStep(0);
    setErrors({});
    setMessage('');
  };

  const toggleOption = (field: FormField, code: string) => {
    const current = currentItem.answers[field.fieldKey];
    if (field.inputType === 'MULTI_SELECT' || field.inputType === 'CHECKBOX') {
      const previous = Array.isArray(current) ? current : [];
      setAnswer(field.fieldKey, previous.includes(code) ? previous.filter(value => value !== code) : [...previous, code]);
    } else {
      setAnswer(field.fieldKey, code);
    }
    setErrors(previous => { const next = { ...previous }; delete next[field.fieldKey]; return next; });
  };

  const updatePhoto = (id: string, update: Partial<PhotoDraft>) => {
    setCurrentItem(previous => ({
      ...previous,
      photos: previous.photos.map(photo => photo.id === id ? { ...photo, ...update } : photo),
    }));
  };

  const uploadPhoto = async (photo: PhotoDraft): Promise<void> => {
    updatePhoto(photo.id, { status: 'uploading', error: undefined, progress: 0 });
    try {
      const asset = photo.asset;
      const mimeType = asset.type || '';
      const invalid = validateEnquiryPhoto(asset.fileSize, mimeType);
      if (invalid) throw new Error(invalid);
      const fileName = asset.fileName || `enquiry-photo-${Date.now()}.${mimeType.split('/')[1]}`;
      const uploaded = await uploadEnquiryPhoto(
        asset.uri || '',
        fileName,
        mimeType,
        asset.fileSize,
        progress => updatePhoto(photo.id, { progress }),
      );
      updatePhoto(photo.id, { status: 'uploaded', reference: uploaded.reference, url: uploaded.url, progress: 100 });
    } catch (error) {
      const errorMessage = getCleaningRestorationError(error).message || 'The photo could not be uploaded. Retry or remove it.';
      updatePhoto(photo.id, { status: 'failed', reference: undefined, url: undefined, error: errorMessage });
      setMessage(errorMessage);
    }
  };

  const addPhotos = async (source: 'camera' | 'library') => {
    const availableSlots = Math.max(0, 5 - currentItem.photos.length);
    if (!availableSlots) return;
    try {
      const result = source === 'camera'
        ? await launchCamera({ mediaType: 'photo', quality: 0.8, saveToPhotos: true })
        : await launchImageLibrary({ mediaType: 'photo', selectionLimit: availableSlots, quality: 0.8 });
      if (result.didCancel) return;
      if (result.errorCode) {
        setMessage(result.errorMessage || 'Photos could not be opened. Please try again.');
        return;
      }
      const picked = (result.assets || []).filter(asset => !!asset.uri);
      const additions = picked.slice(0, availableSlots).map((asset, index): PhotoDraft => ({
        id: `${Date.now()}-${index}-${asset.uri}`,
        asset,
        status: 'uploading',
        progress: 0,
      }));
      if (!additions.length) {
        setMessage('No readable photo was selected.');
        return;
      }
      setItemValue('photos', [...currentItem.photos, ...additions]);
      for (const photo of additions) await uploadPhoto(photo);
    } catch (error) {
      setMessage(getCleaningRestorationError(error).message || 'Photos could not be opened. Please try again.');
    }
  };

  const checkEnquiries = async () => {
    setChecking(true);
    try {
      const page = await getCustomerEnquiries(1, 20);
      setRecent(page.items);
      setChecked(true);
      setMessage('');
    } catch {
      setMessage('Could not load your enquiries. Please try again before resubmitting.');
    } finally {
      setChecking(false);
    }
  };

  const submit = async () => {
    if (pendingRef.current || !fields || form.isFetching || form.isError || (uncertain && !checked) ||
      [...savedItems, currentItem].some(item => item.photos.some(photo => photo.status === 'uploading'))) return;
    if (!validateContact()) return;
    const allItems = [...savedItems, currentItem];
    if (allItems.length < 1 || allItems.length > 10) {
      setMessage('An enquiry must contain between 1 and 10 items.');
      return;
    }
    if (allItems.some(item => !item.categoryId || item.photos.some(photo => photo.status !== 'uploaded' || !photo.reference))) {
      setMessage('Upload or remove every selected photo before submitting your enquiry.');
      return;
    }
    pendingRef.current = true;
    setPending(true);
    setMessage('');
    let sent = false;
    try {
      const uniqueCategoryIds = [...new Set(allItems.map(item => item.categoryId))];
      const forms = await Promise.all(uniqueCategoryIds.map(async id => ({
        id,
        fields: (await getCategoryForm(id)).filter(isFormFieldActive),
      })));
      const fieldsByCategory = new Map(forms.map(entry => [entry.id, entry.fields]));
      const payloadItems = allItems.map(item => {
        const payloadAnswers: Record<string, Answer> = {};
        (fieldsByCategory.get(item.categoryId) || []).forEach(field => {
          const value = item.answers[field.fieldKey];
          if (hasValue(value)) payloadAnswers[field.fieldKey] = field.inputType === 'NUMBER' ? Number(value) : value;
        });
        return {
          categoryId: item.categoryId,
          itemName: item.itemName.trim(),
          quantity: Number(item.quantity),
          answers: payloadAnswers,
          ...(item.photos.length
            ? { photos: item.photos.map(photo => photo.reference as string) }
            : {}),
          ...(item.notes.trim() ? { itemNotes: item.notes.trim() } : {}),
        };
      });
      sent = true;
      const result = await submitEnquiry({
        providerId,
        serviceTypeId: String(serviceType.id),
        customerName: name.trim(),
        customerMobile: mobile.trim(),
        cityArea: city.trim(),
        pincode: pin.trim(),
        ...(addressId ? { addressId } : {}),
        pickupRequired: pickup,
        ...(consent ? { partnerShareConsent: true } : {}),
        ...(customerNotes.trim() ? { customerNotes: customerNotes.trim() } : {}),
        items: payloadItems,
      });
      navigation.replace('CleaningRestorationConfirmation', {
        enquiryNo: result.enquiryNo,
        enquiryId: result.enquiryId,
        status: result.status,
        providerName,
        serviceType,
        categories: availableCategories.filter(entry => allItems.some(item => item.categoryId === String(entry.id))),
      });
    } catch (error) {
      const serviceError = getCleaningRestorationError(error);
      if (serviceError.status === 503 && serviceError.code === 'EXTERNAL_SERVICES_NOT_CONFIGURED') {
        setMessage('This service is temporarily unavailable. Your details are still saved on this screen.');
      } else if (serviceError.status === 400 && serviceError.errors) {
        const aliases: Record<string, string> = {
          customerName: 'name',
          customerMobile: 'mobile',
          cityArea: 'city',
          pincode: 'pin',
          'items.0.itemName': 'itemName',
          'items.0.quantity': 'quantity',
          'items.0.itemNotes': 'notes',
        };
        const mapped: Record<string, string> = {};
        Object.entries(serviceError.errors).forEach(([key, value]) => {
          const field = aliases[key] || key.replace(/^items\.\d+\.answers\./, '');
          mapped[field] = String(value);
        });
        setErrors(previous => ({ ...previous, ...mapped }));
        revealFirstError(mapped);
        setMessage(serviceError.message || 'Please check the highlighted details and try again.');
      } else if (sent && !serviceError.status) {
        setUncertain(true);
        setChecked(false);
        setMessage('We could not confirm whether your enquiry was received. Check your enquiries before submitting again.');
      } else {
        setMessage(serviceError.message || 'We could not send your enquiry. Your details are still here. Please try again.');
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const keyboardFields = detailFields.filter(field => field.inputType === 'TEXT' || field.inputType === 'NUMBER');
  const renderField = (field: FormField) => {
    const value = currentItem.answers[field.fieldKey];
    const isTreatment = isTreatmentField(field);
    const isMultiSelect = field.inputType === 'MULTI_SELECT' || field.inputType === 'CHECKBOX';
    const isSingleSelect = field.inputType === 'SELECT' || field.inputType === 'RADIO';
    const fieldIndex = keyboardFields.findIndex(input => input.fieldKey === field.fieldKey);
    const nextKeyboardField = fieldIndex >= 0 ? keyboardFields[fieldIndex + 1]?.fieldKey : undefined;
    const options = field.options || [];
    return (
      <View
        key={field.fieldKey}
        onLayout={event => setFieldPosition(field.fieldKey, event.nativeEvent.layout.y)}
        style={styles.field}
      >
        {!isTreatment && <Text style={common.label}>{field.label}{field.isRequired ? ' *' : ''}</Text>}
        {field.inputType === 'TEXT' && (
          <TextInput
            ref={ref => { inputRefs.current[field.fieldKey] = ref; }}
            accessibilityLabel={field.label}
            style={[common.input, focusedInput === field.fieldKey && styles.inputFocused, !!errors[field.fieldKey] && styles.inputError]}
            value={typeof value === 'string' ? value : ''}
            onChangeText={text => setAnswer(field.fieldKey, text)}
            onBlur={() => { setFocusedInput(''); validateSingle(field.fieldKey); }}
            maxLength={1000}
            returnKeyType={nextKeyboardField ? 'next' : 'done'}
            onSubmitEditing={() => nextKeyboardField && inputRefs.current[nextKeyboardField]?.focus()}
            onFocus={() => { setFocusedInput(field.fieldKey); scrollToField(field.fieldKey); }}
            onLayout={event => setFieldPosition(field.fieldKey, event.nativeEvent.layout.y)}
          />
        )}
        {field.inputType === 'NUMBER' && (
          <TextInput
            ref={ref => { inputRefs.current[field.fieldKey] = ref; }}
            accessibilityLabel={field.label}
            style={[common.input, focusedInput === field.fieldKey && styles.inputFocused, !!errors[field.fieldKey] && styles.inputError]}
            value={value === undefined ? '' : String(value)}
            keyboardType="decimal-pad"
            onChangeText={text => setAnswer(field.fieldKey, text)}
            onBlur={() => { setFocusedInput(''); validateSingle(field.fieldKey); }}
            onLayout={event => setFieldPosition(field.fieldKey, event.nativeEvent.layout.y)}
            onFocus={() => { setFocusedInput(field.fieldKey); scrollToField(field.fieldKey); }}
            returnKeyType={nextKeyboardField ? 'next' : 'done'}
            onSubmitEditing={() => nextKeyboardField && inputRefs.current[nextKeyboardField]?.focus()}
          />
        )}
        {field.inputType === 'BOOLEAN' && (
          <View style={styles.switchRow}>
            <Text style={common.text}>{value === true ? 'Yes' : value === false ? 'No' : 'Choose yes or no'}</Text>
            <Switch
              accessibilityLabel={field.label}
              value={value === true}
              onValueChange={selected => setAnswer(field.fieldKey, selected)}
              trackColor={{ false: visualColors.cD5D2C9, true: CARE.accent }}
            />
          </View>
        )}
        {(isSingleSelect || isMultiSelect) && (
          <View style={isTreatment ? styles.treatmentOptions : styles.optionList}>
            {options.map(option => {
              const selected = Array.isArray(value) ? value.includes(option.code) : value === option.code;
              return (
                <TouchableOpacity
                  key={option.code}
                  accessibilityRole={isMultiSelect ? 'checkbox' : 'radio'}
                  accessibilityLabel={option.label}
                  accessibilityState={isMultiSelect ? { checked: selected } : { selected }}
                  onPress={() => toggleOption(field, option.code)}
                  style={[styles.option, isTreatment && styles.treatmentOption, selected && styles.optionSelected]}
                >
                  {isMultiSelect && <MaterialCommunityIcons name={selected ? 'checkbox-marked' : 'checkbox-blank-outline'} size={21} color={selected ? CARE.text : CARE.muted} />}
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {!!field.helpText && <Text style={common.muted}>{field.helpText}</Text>}
        {errorText(field.fieldKey)}
      </View>
    );
  };

  const renderTreatmentStep = () => {
    if (!category) return <ErrorBanner message="Select at least one service category to continue." />;
    return (
      <>
      {availableCategories.length > 1 && (
        <>
          <Text style={common.title}>Choose a category for this item</Text>
          <View style={styles.categoryChoices}>
            {availableCategories.map(item => {
              const selected = String(item.id) === String(category.id);
              return (
                <TouchableOpacity
                  key={String(item.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={item.name}
                  accessibilityState={{ selected }}
                  onPress={() => selectCategory(item)}
                  style={[styles.categoryChoice, selected && styles.optionSelected]}
                >
                  <CleaningRestorationArtwork item={item} size={38} />
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{item.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
      <View style={styles.categorySummary}>
        <CleaningRestorationArtwork item={category} size={44} />
        <View style={styles.categoryCopy}>
          <Text style={styles.categoryName}>{category.name}</Text>
        </View>
      </View>
      <Text style={common.title}>Tell us what this item needs</Text>
      {treatmentFields.length
        ? treatmentFields.map(renderField)
        : <Text style={common.muted}>No additional service options are required for this category.</Text>}
      </>
    );
  };

  const renderItemStep = () => (
    <>
      {!!savedItems.length && (
        <View style={styles.savedItems}>
          <Text style={styles.savedItemsTitle}>Added items</Text>
          {savedItems.map((item, index) => (
            <View key={`${item.itemName}-${index}`} style={styles.savedItemRow}>
              <MaterialCommunityIcons name="check-circle-outline" size={18} color={CARE.success} />
              <Text style={styles.savedItemText}>{availableCategories.find(entry => String(entry.id) === item.categoryId)?.name || 'Item'} · {item.itemName} · Qty {item.quantity}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Edit ${item.itemName}`} onPress={() => editSavedItem(index)} style={styles.savedItemAction}>
                <MaterialCommunityIcons name="pencil-outline" size={18} color={CARE.text} />
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove ${item.itemName}`} onPress={() => setSavedItems(previous => previous.filter((_, itemIndex) => itemIndex !== index))} style={styles.savedItemAction}>
                <MaterialCommunityIcons name="close" size={18} color={CARE.muted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      <Text style={common.title}>About your item</Text>
      <Text style={common.label}>Item name *</Text>
      <TextInput
        ref={firstItemInput}
        accessibilityLabel="Item name"
        testID="item-name"
        style={[common.input, focusedInput === 'itemName' && styles.inputFocused, !!errors.itemName && styles.inputError]}
        value={currentItem.itemName}
        onChangeText={text => setItemValue('itemName', text)}
        onBlur={() => { setFocusedInput(''); validateSingle('itemName'); }}
        onLayout={event => setFieldPosition('itemName', event.nativeEvent.layout.y)}
        onFocus={() => { setFocusedInput('itemName'); scrollToField('itemName'); }}
        placeholder="For example, leather handbag"
        maxLength={150}
        returnKeyType="next"
        onSubmitEditing={() => inputRefs.current.quantity?.focus()}
      />
      {errorText('itemName')}
      <Text style={common.label}>Quantity *</Text>
      <View style={styles.stepper} onLayout={event => setFieldPosition('quantity', event.nativeEvent.layout.y)}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Decrease quantity" style={styles.stepperButton} onPress={() => setItemValue('quantity', String(Math.max(1, Number(currentItem.quantity || 1) - 1)))}>
          <MaterialCommunityIcons name="minus" size={20} color={CARE.text} />
        </TouchableOpacity>
        <TextInput
          ref={ref => { inputRefs.current.quantity = ref; }}
          accessibilityLabel="Quantity"
          testID="item-quantity"
          style={[common.input, styles.stepperInput]}
          value={currentItem.quantity}
          keyboardType="number-pad"
          maxLength={2}
          onChangeText={text => setItemValue('quantity', text.replace(/[^\d]/g, ''))}
          onBlur={() => validateSingle('quantity')}
          onFocus={() => scrollToField('quantity')}
          returnKeyType="next"
          onSubmitEditing={() => inputRefs.current[keyboardFields[0]?.fieldKey || '']?.focus()}
        />
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Increase quantity" style={styles.stepperButton} onPress={() => setItemValue('quantity', String(Math.min(99, Number(currentItem.quantity || 0) + 1)))}>
          <MaterialCommunityIcons name="plus" size={20} color={CARE.text} />
        </TouchableOpacity>
      </View>
      {errorText('quantity')}
      {!!detailFields.length && <><Text style={common.title}>Details</Text>{detailFields.map(renderField)}</>}
      <Text style={common.label}>Notes (optional)</Text>
      <TextInput
        accessibilityLabel="Item notes"
        style={[common.input, styles.notes]}
        value={currentItem.notes}
        onChangeText={text => setItemValue('notes', text)}
        onBlur={() => currentItem.notes.length > 4000 && setErrors(previous => ({ ...previous, notes: 'Enter at most 4000 characters.' }))}
        onLayout={event => setFieldPosition('notes', event.nativeEvent.layout.y)}
        onFocus={() => scrollToField('notes')}
        multiline
        placeholder="Anything else we should know?"
        maxLength={4000}
      />
      {errorText('notes')}
      <View style={styles.photoHeading}>
        <Text style={common.label}>Photos (optional)</Text>
        <Text style={common.muted}>{currentItem.photos.length}/5</Text>
      </View>
      <Text style={styles.photoHint}>PNG, JPEG or WebP · up to 5 MB each. Photos upload securely before submission.</Text>
      <View style={styles.photoRow}>
        {currentItem.photos.map((photo, index) => (
          <View key={photo.id} style={styles.photoItem}>
            <View style={styles.photoThumb}>
              <Image source={{ uri: photo.url || photo.asset.uri }} style={styles.photo} accessibilityLabel={`Selected item photo ${index + 1}`} />
              {photo.status === 'uploading' && (
                <View style={styles.photoProgress}>
                  <ActivityIndicator accessibilityLabel="Uploading photo" color="#FFFFFF" />
                  <Text style={styles.photoProgressText}>{photo.progress || 0}%</Text>
                </View>
              )}
              {photo.status === 'uploaded' && <View style={styles.uploadedBadge}><MaterialCommunityIcons name="check" size={14} color={CARE.surface} /></View>}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${index + 1}`}
                style={styles.removePhoto}
                hitSlop={8}
                onPress={() => setItemValue('photos', currentItem.photos.filter(entry => entry.id !== photo.id))}
              >
                <MaterialCommunityIcons name="close" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <Text style={styles.photoStatus}>
              {photo.status === 'uploading' ? `Uploading ${photo.progress || 0}%` : photo.status === 'uploaded' ? 'Uploaded' : photo.error || 'Upload failed'}
            </Text>
            {photo.status === 'failed' && (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Retry photo ${index + 1} upload`} onPress={() => uploadPhoto(photo)} style={styles.photoRetry}>
                <Text style={styles.photoRetryText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {currentItem.photos.length < 5 && (
          <>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Take a photo" onPress={() => addPhotos('camera')} style={styles.addPhoto}>
              <MaterialCommunityIcons name="camera-outline" size={22} color={CARE.text} />
              <Text style={styles.addPhotoText}>Take photo</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Choose photos from gallery" onPress={() => addPhotos('library')} style={styles.addPhoto}>
              <MaterialCommunityIcons name="image-multiple-outline" size={22} color={CARE.text} />
              <Text style={styles.addPhotoText}>Choose from gallery</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
      {savedItems.length + 1 < 10 && (
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Add another item" onPress={addAnotherItem} style={styles.addItem}>
        <MaterialCommunityIcons name="plus-circle-outline" size={20} color={CARE.text} />
        <Text style={styles.addItemText}>Add another item</Text>
      </TouchableOpacity>
      )}
    </>
  );

  const renderContactStep = () => (
    <>
      <Text style={common.title}>Your details</Text>
      <Text style={common.muted}>We’ll use these details to follow up about your enquiry.</Text>
      <Text style={common.label}>Name *</Text>
      <TextInput
        accessibilityLabel="Name"
        testID="customer-name"
        ref={ref => { inputRefs.current.name = ref; }}
        style={[common.input, focusedInput === 'name' && styles.inputFocused, !!errors.name && styles.inputError]}
        value={name}
        onChangeText={setName}
        onBlur={() => { setFocusedInput(''); validateSingle('name'); }}
        onLayout={event => setFieldPosition('name', event.nativeEvent.layout.y)}
        onFocus={() => { setFocusedInput('name'); scrollToField('name'); }}
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => inputRefs.current.mobile?.focus()}
      />
      {errorText('name')}
      <Text style={common.label}>Mobile number *</Text>
      <TextInput
        accessibilityLabel="Mobile number"
        testID="customer-mobile"
        ref={ref => { inputRefs.current.mobile = ref; }}
        style={[common.input, focusedInput === 'mobile' && styles.inputFocused, !!errors.mobile && styles.inputError]}
        value={mobile}
        onChangeText={text => setMobile(text.replace(/[^\d]/g, '').slice(0, 10))}
        onBlur={() => { setFocusedInput(''); validateSingle('mobile'); }}
        onLayout={event => setFieldPosition('mobile', event.nativeEvent.layout.y)}
        onFocus={() => { setFocusedInput('mobile'); scrollToField('mobile'); }}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        maxLength={10}
        returnKeyType="next"
        onSubmitEditing={() => inputRefs.current.city?.focus()}
      />
      {errorText('mobile')}
      {!!addresses.data?.length && (
        <>
          <Text style={common.label}>Saved address (optional)</Text>
          <View style={styles.addressList}>
            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityLabel="None, enter address manually"
              accessibilityState={{ selected: !addressId }}
              onPress={() => setAddressId('')}
              style={[styles.addressCard, !addressId && styles.optionSelected]}
            ><Text style={styles.optionText}>Use a different address</Text></TouchableOpacity>
            {addresses.data.map(address => (
              <TouchableOpacity
                key={String(address.address_id)}
                accessibilityRole="radio"
                accessibilityLabel={`${address.address_type || 'Saved address'}${address.address1 ? `, ${address.address1}` : ''}`}
                accessibilityState={{ selected: addressId === String(address.address_id) }}
                onPress={() => {
                  setAddressId(String(address.address_id));
                  setCity(address.city || '');
                  setPin(address.zipcode || '');
                }}
                style={[styles.addressCard, addressId === String(address.address_id) && styles.optionSelected]}
              >
                <MaterialCommunityIcons name={address.address_type?.toLowerCase() === "work" ? "briefcase-outline" : "home-outline"} size={20} color={CARE.text} /><Text style={styles.addressText}>{address.address_type || 'Saved address'}{address.address1 ? ` · ${address.address1}` : ''}{address.city ? `, ${address.city}` : ''}{address.zipcode ? ` - ${address.zipcode}` : ''}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {!!addressId && <Text style={styles.prefillHint}>City and PIN were filled from this address. You can edit either field.</Text>}
        </>
      )}
      <Text style={common.label}>City / area *</Text>
      <TextInput
        accessibilityLabel="City or area"
        testID="customer-city"
        ref={ref => { inputRefs.current.city = ref; }}
        style={[common.input, focusedInput === 'city' && styles.inputFocused, !!errors.city && styles.inputError]}
        value={city}
        onChangeText={setCity}
        onBlur={() => { setFocusedInput(''); validateSingle('city'); }}
        onLayout={event => setFieldPosition('city', event.nativeEvent.layout.y)}
        onFocus={() => { setFocusedInput('city'); scrollToField('city'); }}
        autoComplete="address-line2"
        textContentType="addressCity"
        returnKeyType="next"
        onSubmitEditing={() => inputRefs.current.pin?.focus()}
      />
      {errorText('city')}
      <Text style={common.label}>PIN code *</Text>
      <TextInput
        accessibilityLabel="PIN code"
        testID="customer-pin"
        ref={ref => { inputRefs.current.pin = ref; }}
        style={[common.input, focusedInput === 'pin' && styles.inputFocused, !!errors.pin && styles.inputError]}
        value={pin}
        onChangeText={text => setPin(text.replace(/[^\d]/g, '').slice(0, 6))}
        onBlur={() => { setFocusedInput(''); validateSingle('pin'); }}
        onLayout={event => setFieldPosition('pin', event.nativeEvent.layout.y)}
        onFocus={() => { setFocusedInput('pin'); scrollToField('pin'); }}
        keyboardType="number-pad"
        textContentType="postalCode"
        autoComplete="postal-code"
        maxLength={6}
        returnKeyType="done"
      />
      {errorText('pin')}
      <Text style={common.label}>Customer notes (optional)</Text>
      <TextInput
        accessibilityLabel="Customer notes"
        style={[common.input, styles.notes, !!errors.customerNotes && styles.inputError]}
        value={customerNotes}
        onChangeText={setCustomerNotes}
        onLayout={event => setFieldPosition('customerNotes', event.nativeEvent.layout.y)}
        onFocus={() => scrollToField('customerNotes')}
        multiline
        placeholder="Anything else we should know?"
        maxLength={4000}
      />
      {errorText('customerNotes')}
      <Text style={common.label}>Pickup preference</Text>
      <View style={styles.segmented}>
        {[{ label: 'Pickup needed', value: true }, { label: 'I’ll drop it off', value: false }].map(option => (
          <TouchableOpacity
            key={option.label}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: pickup === option.value }}
            onPress={() => setPickup(option.value)}
            style={[styles.segment, pickup === option.value && styles.segmentSelected]}
          >
            <MaterialCommunityIcons name={option.value ? "truck-outline" : "store-outline"} size={20} color={CARE.text} /><Text style={[styles.segmentText, pickup === option.value && styles.segmentTextSelected]}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        testID="consent"
        accessibilityRole="checkbox"
        accessibilityLabel={`Allow ${providerName} to contact me about this enquiry`}
        accessibilityState={{ checked: consent }}
        onPress={() => setConsent(previous => !previous)}
        onLayout={event => setFieldPosition('consent', event.nativeEvent.layout.y)}
        style={styles.consent}
      >
        <View style={[styles.checkbox, consent && styles.checkboxSelected]}>
          {consent && <MaterialCommunityIcons name="check" size={18} color={CARE.text} />}
        </View>
        <Text style={styles.consentText}>Allow {providerName} to contact me about this enquiry.</Text>
      </TouchableOpacity>
      <Text style={[common.title, styles.reviewHeading]}>Review your enquiry</Text>
      <View style={styles.reviewCard}>
        <Text style={styles.reviewLabel}>{providerName} · {serviceType.name}</Text>
        <Text style={common.muted}>{name} · {mobile}</Text>
        <Text style={common.muted}>{city}, {pin}</Text>
        <Text style={common.muted}>Pickup: {pickup ? 'Requested' : 'Not requested'}</Text>
        {!!customerNotes.trim() && <Text style={common.muted}>Note: {customerNotes.trim()}</Text>}
        {[...savedItems, currentItem].map((item, index) => (
          <View key={`${item.itemName}-${index}`} style={styles.reviewItem}>
            <Text style={styles.reviewItemName}>
              {availableCategories.find(entry => String(entry.id) === item.categoryId)?.name || 'Item'} · {item.itemName || 'Your item'} · Qty {item.quantity}
            </Text>
            {item.fields.map(field => {
              const value = displayAnswer(field, item.answers[field.fieldKey]);
              return value ? <Text key={field.fieldKey} style={common.muted}>{field.label}: {value}</Text> : null;
            })}
            {!!item.notes.trim() && <Text style={common.muted}>Notes: {item.notes.trim()}</Text>}
            {!!item.photos.length && (
              <View style={styles.reviewPhotos}>
                {item.photos.map((photo, photoIndex) => (
                  <Image key={photo.id} source={{ uri: photo.url || photo.asset.uri }} accessibilityLabel={`Uploaded photo ${photoIndex + 1}`} style={styles.reviewPhoto} />
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
      {uncertain && (
        <View style={styles.uncertainCard}>
          <Text style={common.text}>Before trying again, check whether we received your enquiry.</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => checkEnquiries()} disabled={checking} style={styles.checkButton}>
            {checking ? <ActivityIndicator color={CARE.text} /> : <Text style={styles.addItemText}>Check my enquiries</Text>}
          </TouchableOpacity>
          {recent && (recent.length ? (
            <View style={styles.recentList}>
              {recent.map(item => (
                <Text key={item.id} style={styles.recentLine}>
                  {item.enquiryNo} · {item.status}{typeof item.itemCount === 'number' ? ` · ${item.itemCount} item${item.itemCount === 1 ? '' : 's'}` : ''}
                </Text>
              ))}
              <Text style={common.muted}>If your request is listed, do not submit it again.</Text>
            </View>
          ) : <Text style={common.muted}>No recent enquiries found.</Text>)}
        </View>
      )}
    </>
  );

  const continueStep = () => {
    setMessage('');
    if (step === 0 && validateTreatments()) {
      if (!category || !fields) return;
      setErrors({});
      setCurrentItem(previous => ({
        ...previous,
        categoryId: String(category.id),
        fields,
      }));
      setStep(1);
    } else if (step === 1 && validateItem()) {
      setErrors({});
      setStep(2);
    } else if (step === 2) {
      submit();
    }
  };
  const footerLabel = step < 2 ? 'Next' : 'Submit enquiry';
  const isFormLoading = !!category && form.isLoading;
  const uploadsInProgress = [...savedItems, currentItem].some(item => item.photos.some(photo => photo.status === 'uploading'));
  const footerDisabled = pending || isFormLoading || !category || !!form.isError || uploadsInProgress || (uncertain && !checked);

  return (
    <Page
      title={step === 0 ? 'Choose treatment' : step === 1 ? 'Item details' : 'Your details & review'}
      progress={`Step ${step + 1} of 3`}
      back={() => step === 0 ? navigation.goBack() : setStep(current => current - 1)}
    >
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[common.body, styles.formBody, { paddingBottom: footerContentPadding(footerHeight) }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {isFormLoading
            ? <View accessibilityLabel="Loading enquiry form" style={styles.formSkeleton}><ActivityIndicator color={visualColors.c8A6A1C} /><View style={styles.skeletonBlock} /><View style={styles.skeletonBlock} /></View>
            : form.isError
              ? <View style={styles.formError}><Text style={common.text}>We couldn’t load the item details.</Text><TouchableOpacity accessibilityRole="button" onPress={() => form.refetch()} style={styles.checkButton}><Text style={styles.addItemText}>Try again</Text></TouchableOpacity></View>
              : step === 0 ? renderTreatmentStep() : step === 1 ? renderItemStep() : renderContactStep()}
        </ScrollView>
        <View onLayout={event => setFooterHeight(event.nativeEvent.layout.height)} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {message ? <ErrorBanner message={message} /> : null}
          {step === 2 && <Text style={styles.footerSummary}>{savedItems.length + 1} item{savedItems.length ? 's' : ''} · {pickup ? 'Pickup requested' : 'Drop-off'}</Text>}
          {step === 2 ? (
            <PrimaryButton testID="submit-enquiry" label={footerLabel} loading={pending} disabled={footerDisabled} onPress={continueStep} />
          ) : (
            <PrimaryButton label={footerLabel} disabled={footerDisabled} onPress={continueStep} />
          )}
        </View>
      </KeyboardAvoidingView>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE, visualColors }) => StyleSheet.create({
  flex: { flex: 1 },
  inputFocused: { borderWidth: 2, borderColor: CARE.accent },
  inputError: { borderWidth: 2, borderColor: CARE.error },
  sectionCard: { backgroundColor: CARE.surfaceSoft, padding: 16, borderRadius: 18, marginBottom: 16 },
  inlineError: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  formBody: { paddingTop: 16, paddingBottom: 32 },
  categorySummary: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: CARE.accentSoft, borderRadius: 999, padding: 4, paddingRight: 16, marginBottom: 24 },
  categoryCopy: { flexShrink: 1, marginLeft: 10 },
  categoryName: { color: CARE.text, fontSize: 17, fontWeight: '700', marginBottom: 3 },
  categoryChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  categoryChoice: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: CARE.border, borderRadius: 16, backgroundColor: CARE.surface },
  field: { marginTop: 4 },
  optionList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.surface, paddingHorizontal: 14, paddingVertical: 9 },
  optionSelected: { backgroundColor: CARE.accentSoft, borderColor: visualColors.cFFCC43 },
  optionText: { color: CARE.text, fontSize: 14 },
  optionTextSelected: { fontWeight: '700' },
  treatmentOptions: { gap: 10, marginTop: 16, marginBottom: 16 },
  treatmentOption: { width: '100%', minHeight: 60, flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepperButton: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: CARE.border, alignItems: 'center', justifyContent: 'center' },
  stepperInput: { flex: 1, textAlign: 'center' },
  switchRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  notes: { minHeight: 88, textAlignVertical: 'top', paddingTop: 14 },
  photoHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  photoHint: { color: CARE.muted, fontSize: 13, marginTop: -4, marginBottom: 10 },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoItem: { width: 76, alignItems: 'center' },
  photoThumb: { width: 76, height: 76, borderRadius: 14, overflow: 'visible' },
  photo: { width: 76, height: 76, borderRadius: 14, backgroundColor: CARE.surfaceSoft },
  uploadedBadge: { position: 'absolute', bottom: 4, left: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: CARE.success, alignItems: 'center', justifyContent: 'center' },
  photoProgress: { position: 'absolute', bottom: 8, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: visualColors.c333333AA, borderRadius: 14, padding: 6 },
  photoProgressText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  removePhoto: { position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: visualColors.c333333, alignItems: 'center', justifyContent: 'center' },
  photoStatus: { color: CARE.muted, fontSize: 10, textAlign: 'center', marginTop: 4 },
  photoRetry: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  photoRetryText: { color: CARE.text, fontSize: 12, fontWeight: '700' },
  addPhoto: { minWidth: 150, minHeight: 76, borderWidth: 1, borderStyle: 'dashed', borderColor: visualColors.cAAA69C, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 4 },
  addPhotoText: { color: CARE.text, fontSize: 11, fontWeight: '600' },
  addItem: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 },
  addItemText: { color: CARE.text, fontWeight: '700', fontSize: 14 },
  savedItems: { padding: 12, borderRadius: 14, backgroundColor: CARE.surfaceSoft, marginBottom: 12 },
  savedItemsTitle: { color: CARE.text, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  savedItemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  savedItemText: { color: CARE.text, fontSize: 13 },
  savedItemAction: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  segmented: { flexDirection: 'row', gap: 8, marginTop: 2 },
  segment: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: CARE.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  segmentSelected: { backgroundColor: CARE.accentSoft, borderColor: visualColors.cFFCC43 },
  segmentText: { color: CARE.muted, fontSize: 13, textAlign: 'center' },
  segmentTextSelected: { color: CARE.text, fontWeight: '700' },
  addressText: { flex: 1, color: CARE.text, fontSize: 14 },
  addressList: { gap: 8 },
  addressCard: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.surface },
  prefillHint: { color: visualColors.c596C51, fontSize: 13, marginTop: 8 },
  consent: { flexDirection: 'row', alignItems: 'center', marginTop: 20, minHeight: 48 },
  checkbox: { width: 26, height: 26, borderWidth: 1.5, borderColor: visualColors.c8D8981, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  checkboxSelected: { backgroundColor: CARE.accent, borderColor: CARE.accent },
  consentText: { flex: 1, color: CARE.text, fontSize: 14, lineHeight: 20, marginLeft: 12 },
  reviewHeading: { marginTop: 24 },
  reviewCard: { padding: 16, borderRadius: 18, backgroundColor: CARE.surfaceSoft, gap: 8 },
  reviewPhotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  reviewPhoto: { width: 64, height: 64, borderRadius: 10, backgroundColor: CARE.border },
  reviewDivider: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: CARE.border, marginVertical: 6 },
  reviewLabel: { color: CARE.text, fontSize: 15, fontWeight: '700' },
  reviewItem: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border, paddingTop: 8, gap: 2 },
  reviewItemName: { color: CARE.text, fontWeight: '600' },
  uncertainCard: { marginTop: 16, borderRadius: 16, padding: 14, backgroundColor: CARE.accentSoft, gap: 8 },
  recentList: { gap: 8 },
  recentLine: { color: CARE.text, fontSize: 13, lineHeight: 19 },
  checkButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 8 },
  footer: { paddingTop: 12, paddingHorizontal: 20, backgroundColor: CARE.surface, ...elevation.footer },
  footerSummary: { color: CARE.muted, textAlign: 'center', marginBottom: 8, fontSize: 12 },
  formSkeleton: { minHeight: 280, justifyContent: 'center', gap: 16 },
  skeletonBlock: { height: 80, borderRadius: 16, backgroundColor: visualColors.cF1F0EC },
  formError: { padding: 18, borderRadius: 16, backgroundColor: CARE.surfaceSoft, gap: 8 },
}));
