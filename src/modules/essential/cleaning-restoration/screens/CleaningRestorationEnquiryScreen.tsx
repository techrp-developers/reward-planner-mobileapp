import { createCareStyles } from '../theme/cleaningRestorationTokens';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { launchCamera, launchImageLibrary, type Asset } from 'react-native-image-picker';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../../common/auth/context/AuthContext';
import api from '../../../common/auth/api/axios';
<<<<<<< HEAD
import type { HomeStackParamList } from '../../../services/navigation/type';
=======
import type { CleaningRestorationParamList } from '../navigation';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import {
  getCategoryForm,
  getCategoryFormWithPricing,
  getCustomerEnquiries,
  getPricingEstimate,
  getCleaningRestorationError,
  submitEnquiry,
  uploadEnquiryPhoto,
  validateEnquiryPhoto,
  isFormFieldActive,
  normalizePhotoFile,
  type Answer,
  type CatalogueItem,
  type EstimateRequest,
  type FormField,
  type PricingEstimate,
  type PricingOption,
} from '../api/cleaningRestorationAPI';
import { ARTWORK, serviceKindOf, treatmentArtwork } from '../assets/cleaningRestorationAssets';
import CleaningRestorationArtwork, { artworkBackgroundFor, iconNameFor } from '../components/CleaningRestorationArtwork';
import { EditButton, ErrorBanner, Page, PrimaryButton, SectionHeading, useCommonStyles } from '../components/CleaningRestorationShared';
import ServiceArtwork from '../components/ServiceArtwork';
import { AddOnRow, EstimateBar, EstimateHeroCard, PriceNote, PricingBreakdown, ServiceOptionCard, estimateRows } from '../components/CleaningRestorationPricing';
import {
  applicableOptions,
  estimateHeadline,
  estimateRequestItems,
  itemPriceText,
  pickupFeeText,
  priceChangeMessage,
  reconcileSelection,
  selectionSummary,
  serviceChoiceRequired,
  splitOptions,
  treatmentCodesFrom,
} from '../utils/cleaningRestorationPricing';
import { footerContentPadding, lightPalette } from '../theme/cleaningRestorationTokens';

<<<<<<< HEAD
type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationEnquiry'>;
=======
type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationEnquiry'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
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
  /** The main service picked from the published prices, if any. */
  serviceCode?: string;
  addOnServiceCodes: string[];
  /** The version of the displayed price, sent so the server can detect a change. */
  pricingVersion?: number;
  /** The category's published options when the item was edited (labels on review). */
  pricingOptions: PricingOption[];
};

const EMPTY_ITEM = (categoryId = ''): ItemDraft => ({ categoryId, itemName: '', quantity: '1', answers: {}, fields: [], notes: '', photos: [], addOnServiceCodes: [], pricingOptions: [] });
const NO_OPTIONS: PricingOption[] = [];
const PICKUP_FEE_PENDING = 'Pickup & delivery fee is confirmed on call and is not included in the estimate.';

/** The value after it has stopped changing for `delay` ms (the estimate waits for the customer to finish). */
function useDebouncedValue<T>(value: T, delay: number) {
  const [settled, setSettled] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
const hasValue = (value: Answer | undefined) =>
  value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0);

// Steps. SERVICE is shown only when the category has published prices.
const TREATMENT = 0;
const SERVICE = 1;
const ITEM = 2;
const DETAILS = 3;
const REVIEW = 4;
const STEP_TITLES = ['Choose treatment', 'Choose service', 'Item details', 'Your details', 'Review enquiry'];
const STEP_LABELS = ['Treatment', 'Service', 'Item', 'Details', 'Review'];
const CONTACT_ERROR_KEYS = new Set(['name', 'mobile', 'city', 'pin', 'customerNotes', 'addressId', 'pickupRequired', 'partnerShareConsent']);

const TREATMENT_DESCRIPTIONS: Record<string, string> = {
  DEEP_CLEANING: 'A thorough clean, inside and out.',
  STAIN_REMOVAL: 'Target marks with careful treatment.',
  ODOUR_REMOVAL: 'Refresh and reduce unwanted odours.',
  REPAIR: 'Care for wear and damage.',
  CONDITIONING: 'Nourish and protect the finish.',
  COLOUR_RESTORATION: 'Refresh faded colour and finish.',
};
const OPTION_ICONS: Record<string, string> = {
  DEEP_CLEANING: 'spray-bottle',
  STAIN_REMOVAL: 'water-outline',
  ODOUR_REMOVAL: 'air-filter',
  REPAIR: 'hammer-wrench',
  CONDITIONING: 'bottle-tonic-outline',
  COLOUR_RESTORATION: 'palette-outline',
  DUST: 'broom',
  STAINS: 'water-outline',
  FADED_COLOUR: 'palette-outline',
  SCRATCHES: 'gesture',
  CRACKS_DAMAGE: 'image-broken-variant',
  BAD_SMELL: 'emoticon-sick-outline',
  WATER_DAMAGE: 'water-alert-outline',
  GENERAL_MAINTENANCE: 'tools',
};
const optionIcon = (code: string, fallback: string) => OPTION_ICONS[code.toUpperCase()] || fallback;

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
  const { providerId, serviceType } = route.params;
  const availableCategories = React.useMemo(() => {
    if (route.params.categories?.length) return route.params.categories;
    return route.params.category ? [route.params.category] : [];
  }, [route.params.categories, route.params.category]);
  const [activeCategoryId, setActiveCategoryId] = React.useState(
    () => String(availableCategories[0]?.id || ''),
  );
  const category = availableCategories.find(item => String(item.id) === activeCategoryId) || availableCategories[0];
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const form = useQuery({
    queryKey: ['cleaning-restoration', 'form', String(category?.id), providerId],
    queryFn: () => getCategoryFormWithPricing(String(category?.id), providerId),
    enabled: !!category,
    retry: false,
  });
  const fields = form.data?.fields.filter(isFormFieldActive);
  // Published prices: the form's copy (with this customer's coins) once loaded, else the category list's.
  const categoryOptions = React.useMemo(
    () => (form.data ? form.data.pricingOptions : category?.pricingOptions) || NO_OPTIONS,
    [form.data, category],
  );
  const categoryPricing = form.data?.pricing ?? category?.pricing ?? null;
  // The Service step appears only when this category has published prices.
  const hasServiceStep = categoryOptions.length > 0;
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

  const [priceNotice, setPriceNotice] = React.useState('');
  const currentTreatments = treatmentCodesFrom(currentItem.answers);
  const treatmentKey = currentTreatments.join('|');
  const currentOptions = React.useMemo(
    () => applicableOptions(categoryOptions, treatmentKey ? treatmentKey.split('|') : []),
    [categoryOptions, treatmentKey],
  );
  const { base: baseOptions, addOns: addOnOptions } = splitOptions(currentOptions);
  // Keep the item's service choice in step with the options on screen: a single
  // service is preselected, and choices a treatment change ruled out are dropped.
  React.useEffect(() => {
    setCurrentItem(previous => {
      const next = reconcileSelection(previous, currentOptions);
      if (next === previous && previous.pricingOptions === categoryOptions) return previous;
      return { ...previous, serviceCode: next.serviceCode, addOnServiceCodes: next.addOnServiceCodes, pricingVersion: next.pricingVersion, pricingOptions: categoryOptions };
    });
  }, [currentOptions, categoryOptions]);

  // Live estimate: every item, the shared coin balance and pickup, ~300 ms after the last change.
  const draftItems = React.useMemo(() => [...savedItems, currentItem], [savedItems, currentItem]);
  const hasPricing = draftItems.some((item, index) =>
    (index === draftItems.length - 1 ? categoryOptions : item.pricingOptions).length > 0);
  const estimateItems = React.useMemo(() => estimateRequestItems(draftItems.map((item, index) => ({
    ...item,
    categoryId: item.categoryId || (index === draftItems.length - 1 ? String(category?.id || '') : ''),
  }))), [draftItems, category]);
  const estimateKey = hasPricing && estimateItems
    ? JSON.stringify({ providerId, pickupRequired: pickup, items: estimateItems } satisfies EstimateRequest)
    : '';
  const settledEstimateKey = useDebouncedValue(estimateKey, 300);
  const estimateQuery = useQuery({
    queryKey: ['cleaning-restoration', 'estimate', settledEstimateKey],
    queryFn: () => getPricingEstimate(JSON.parse(settledEstimateKey) as EstimateRequest),
    enabled: !!settledEstimateKey,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 15 * 1000,
  });
  const estimate: PricingEstimate | undefined = hasPricing ? estimateQuery.data : undefined;
  const estimateUpdating = hasPricing && (estimateQuery.isFetching || estimateKey !== settledEstimateKey);
  const itemLabels = draftItems.map(item =>
    item.itemName.trim() || availableCategories.find(entry => String(entry.id) === item.categoryId)?.name || 'Item');
  const selectService = (option: PricingOption) => {
    setCurrentItem(previous => ({ ...previous, serviceCode: option.serviceCode, pricingVersion: option.pricingVersion ?? undefined }));
    setErrors(previous => { const next = { ...previous }; delete next.serviceCode; return next; });
  };
  const toggleAddOn = (option: PricingOption) => setCurrentItem(previous => ({
    ...previous,
    addOnServiceCodes: previous.addOnServiceCodes.includes(option.serviceCode)
      ? previous.addOnServiceCodes.filter(code => code !== option.serviceCode)
      : [...previous.addOnServiceCodes, option.serviceCode],
  }));

  const setItemValue = (key: keyof ItemDraft, value: ItemDraft[keyof ItemDraft]) =>
    setCurrentItem(previous => ({ ...previous, [key]: value }));
  const selectCategory = (nextCategory: CatalogueItem) => {
    setActiveCategoryId(String(nextCategory.id));
    setCurrentItem(previous => ({
      ...previous,
      categoryId: String(nextCategory.id),
      answers: {},
      fields: [],
      serviceCode: undefined,
      addOnServiceCodes: [],
      pricingVersion: undefined,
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
  const validateService = () => {
    const next: Record<string, string> = {};
    if (serviceChoiceRequired(baseOptions) && !baseOptions.some(option => option.serviceCode === currentItem.serviceCode)) {
      next.serviceCode = 'Choose a service option to continue.';
    }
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
    setStep(TREATMENT);
  };
  const editSavedItem = (index: number) => {
    const item = savedItems[index];
    if (!item) return;
    setActiveCategoryId(item.categoryId);
    setCurrentItem(item);
    setSavedItems(previous => previous.filter((_, itemIndex) => itemIndex !== index));
    setStep(TREATMENT);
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
      const { mimeType, fileName } = normalizePhotoFile(asset.fileName, asset.type, asset.uri);
      const invalid = validateEnquiryPhoto(asset.fileSize, mimeType);
      if (invalid) throw new Error(invalid);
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
      // Resize and re-encode so phone photos stay under the 5 MB limit, and ask
      // iOS for a JPEG instead of HEIC. Saving camera shots to the gallery is
      // not needed and fails on older Android without a storage permission.
      const pickerOptions = {
        mediaType: 'photo' as const,
        quality: 0.8 as const,
        maxWidth: 2048,
        maxHeight: 2048,
        assetRepresentationMode: 'compatible' as const,
      };
      const result = source === 'camera'
        ? await launchCamera({ ...pickerOptions, saveToPhotos: false })
        : await launchImageLibrary({ ...pickerOptions, selectionLimit: availableSlots });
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
      setCurrentItem(previous => ({ ...previous, photos: [...previous.photos, ...additions] }));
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

  /** After a price change: reload each category's prices and adopt the new versions. */
  const refreshPrices = async (items: ItemDraft[]) => {
    try {
      const ids = [...new Set(items.map(item => item.categoryId).filter(Boolean))];
      const fresh = new Map(await Promise.all(ids.map(async id => [id, (await getCategoryFormWithPricing(id, providerId)).pricingOptions] as const)));
      const refresh = (item: ItemDraft): ItemDraft => {
        const options = fresh.get(item.categoryId) ?? item.pricingOptions;
        const next = reconcileSelection(item, applicableOptions(options, treatmentCodesFrom(item.answers)));
        return { ...item, serviceCode: next.serviceCode, addOnServiceCodes: next.addOnServiceCodes, pricingVersion: next.pricingVersion, pricingOptions: options };
      };
      setSavedItems(previous => previous.map(refresh));
      setCurrentItem(previous => refresh(previous));
      queryClient.invalidateQueries({ queryKey: ['cleaning-restoration', 'form'] });
    } catch {
      setMessage('Prices changed, and the new prices could not be loaded. Go back a step and try again.');
    }
  };

  const submit = async () => {
    if (pendingRef.current || !fields || form.isFetching || form.isError || (uncertain && !checked) ||
      [...savedItems, currentItem].some(item => item.photos.some(photo => photo.status === 'uploading'))) return;
    if (!validateContact()) {
      setStep(DETAILS);
      return;
    }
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
    setPriceNotice('');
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
          // Only the customer's choice is sent; the server prices it.
          ...(item.serviceCode ? { serviceCode: item.serviceCode } : {}),
          ...(item.addOnServiceCodes.length ? { addOnServiceCodes: item.addOnServiceCodes } : {}),
          ...(item.serviceCode && item.pricingVersion ? { pricingVersion: item.pricingVersion } : {}),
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
      // Show the new enquiry in My enquiries straight away, not after the cache expires.
      queryClient.invalidateQueries({ queryKey: ['cleaning-restoration', 'enquiries'] });
      navigation.replace('CleaningRestorationConfirmation', {
        enquiryNo: result.enquiryNo,
        enquiryId: result.enquiryId,
        status: result.status,
        pricing: result.pricing ?? null,
        serviceType,
        categories: availableCategories.filter(entry => allItems.some(item => item.categoryId === String(entry.id))),
      });
    } catch (error) {
      const serviceError = getCleaningRestorationError(error);
      if (serviceError.status === 409 && serviceError.code === 'PRICE_CHANGED') {
        const updated = serviceError.data?.estimate as PricingEstimate | undefined;
        setPriceNotice(priceChangeMessage(estimate, updated));
        if (updated && Array.isArray(updated.items)) queryClient.setQueryData(['cleaning-restoration', 'estimate', settledEstimateKey], updated);
        await refreshPrices(allItems);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      } else if (serviceError.status === 503 && serviceError.code === 'EXTERNAL_SERVICES_NOT_CONFIGURED') {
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
          const field = aliases[key] ||
            (/^items\.\d+\.(serviceCode|addOnServiceCodes|pricingVersion)/.test(key) ? 'serviceCode' : key.replace(/^items\.\d+\.answers\./, ''));
          mapped[field] = String(value);
        });
        setErrors(previous => ({ ...previous, ...mapped }));
        // Send the customer to the step that shows the highlighted field.
        const keys = Object.keys(mapped);
        if (keys.some(key => CONTACT_ERROR_KEYS.has(key))) setStep(DETAILS);
        else if (keys.includes('serviceCode')) setStep(hasServiceStep ? SERVICE : TREATMENT);
        else if (keys.length) setStep(ITEM);
        else revealFirstError(mapped);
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

  const serviceKind = serviceKindOf(serviceType);
  const contentWidth = Math.min(windowWidth, 720) - 32;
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
        {!isTreatment && (
          <View style={styles.fieldHeader}>
            <Text style={styles.fieldLabel}>
              {field.label}{field.isRequired ? <Text style={styles.required}> *</Text> : null}
            </Text>
            {isMultiSelect && <Text style={styles.fieldHint}>Select all that apply.</Text>}
          </View>
        )}
        {field.inputType === 'TEXT' && (
          <TextInput
            ref={ref => { inputRefs.current[field.fieldKey] = ref; }}
            accessibilityLabel={field.label}
            style={[common.input, focusedInput === field.fieldKey && styles.inputFocused, !!errors[field.fieldKey] && styles.inputError]}
            value={typeof value === 'string' ? value : ''}
            onChangeText={text => setAnswer(field.fieldKey, text)}
            onBlur={() => { setFocusedInput(''); validateSingle(field.fieldKey); }}
            maxLength={1000}
            placeholderTextColor={CARE.muted}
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
              thumbColor={CARE.card}
            />
          </View>
        )}
        {(isSingleSelect || isMultiSelect) && isTreatment && (
          <View style={styles.treatmentOptions}>
            {options.map(option => {
              const selected = Array.isArray(value) ? value.includes(option.code) : value === option.code;
              const description = TREATMENT_DESCRIPTIONS[option.code.toUpperCase()];
              const artwork = treatmentArtwork(option.code);
              return (
                <Pressable
                  key={option.code}
                  accessibilityRole={isMultiSelect ? 'checkbox' : 'radio'}
                  accessibilityLabel={description ? `${option.label}, ${description}` : option.label}
                  accessibilityState={isMultiSelect ? { checked: selected } : { selected }}
                  onPress={() => toggleOption(field, option.code)}
                  style={({ pressed }) => [styles.treatmentCard, selected && styles.treatmentCardSelected, pressed && styles.pressed]}
                >
                  {artwork ? (
                    <ServiceArtwork artwork={artwork} width={58} height={58} />
                  ) : (
                    <View style={styles.treatmentIcon}>
                      <MaterialCommunityIcons name={optionIcon(option.code, 'shimmer')} size={26} color={CARE.text} />
                    </View>
                  )}
                  <View style={[styles.treatmentDivider, selected && styles.treatmentDividerSelected]} />
                  <View style={styles.treatmentCopy}>
                    <Text style={styles.treatmentTitle}>{option.label}</Text>
                    {!!description && <Text style={styles.treatmentDescription}>{description}</Text>}
                  </View>
                  <View style={[isMultiSelect ? styles.checkSquare : styles.checkRound, selected && styles.checkOn]}>
                    {selected && <MaterialCommunityIcons name="check-bold" size={15} color={lightPalette.ink} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
        {(isSingleSelect || isMultiSelect) && !isTreatment && (
          <View style={styles.chipGrid}>
            {options.map(option => {
              const selected = Array.isArray(value) ? value.includes(option.code) : value === option.code;
              return (
                <Pressable
                  key={option.code}
                  accessibilityRole={isMultiSelect ? 'checkbox' : 'radio'}
                  accessibilityLabel={option.label}
                  accessibilityState={isMultiSelect ? { checked: selected } : { selected }}
                  onPress={() => toggleOption(field, option.code)}
                  style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name={optionIcon(option.code, 'tag-outline')} size={18} color={CARE.text} />
                  <Text numberOfLines={2} style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
                  {selected && <MaterialCommunityIcons name="check" size={18} color={CARE.text} />}
                </Pressable>
              );
            })}
          </View>
        )}
        {!!field.helpText && <Text style={[common.muted, styles.helpText]}>{field.helpText}</Text>}
        {errorText(field.fieldKey)}
      </View>
    );
  };

  const renderServiceOptions = () => {
    const anyBase = categoryOptions.some(option => option.priceRole === 'BASE' && option.available !== false);
    if (!baseOptions.length && !addOnOptions.length) {
      // Pricing exists for this provider but not for this item: say so, without a ₹0.
      if (!categoryPricing && !categoryOptions.length) return null;
      return (
        <View style={styles.priceSection}>
          <View style={styles.onEnquiryCard}>
            <MaterialCommunityIcons name="tag-outline" size={20} color={CARE.muted} />
            <Text style={styles.onEnquiryText}>
              {anyBase ? 'Select a treatment to see the matching service and price.' : 'Price on enquiry. Our team will share a quote after reviewing your item.'}
            </Text>
          </View>
        </View>
      );
    }
    return (
      <View style={styles.priceSection}>
        {!!baseOptions.length && (
          <View onLayout={event => setFieldPosition('serviceCode', event.nativeEvent.layout.y)}>
            <Text accessibilityRole="header" style={styles.stepTitle}>Services</Text>
            <Text style={styles.stepSubtitle}>{baseOptions.length > 1 ? 'Select one. Prices are estimates.' : 'Prices are estimates.'}</Text>
            <View accessibilityRole="radiogroup" style={styles.serviceOptions}>
              {baseOptions.map(option => (
                <ServiceOptionCard
                  key={option.optionId || option.serviceCode}
                  option={option}
                  selected={currentItem.serviceCode === option.serviceCode}
                  onSelect={selectService}
                />
              ))}
            </View>
            {errorText('serviceCode')}
          </View>
        )}
        {!baseOptions.length && (
          <View style={styles.onEnquiryCard}>
            <MaterialCommunityIcons name="tag-outline" size={20} color={CARE.muted} />
            <Text style={styles.onEnquiryText}>Price on enquiry for this item. Add-ons below are priced separately.</Text>
          </View>
        )}
        {!!addOnOptions.length && (
          <>
            <Text style={styles.addOnHeading}>Add-ons <Text style={styles.optional}>(optional)</Text></Text>
            <View style={styles.serviceOptions}>
              {addOnOptions.map(option => (
                <AddOnRow
                  key={option.optionId || option.serviceCode}
                  option={option}
                  selected={currentItem.addOnServiceCodes.includes(option.serviceCode)}
                  onToggle={toggleAddOn}
                />
              ))}
            </View>
          </>
        )}
        <PriceNote text="Estimated prices. No reward coins are deducted now." />
      </View>
    );
  };

  /** Step 2: the estimate up top, then the services, add-ons and the chosen treatment. */
  const renderServiceStep = () => {
    if (!category) return null;
    const selectedTreatments = treatmentFields
      .map(field => displayAnswer(field, currentItem.answers[field.fieldKey]))
      .filter(Boolean)
      .join(', ');
    return (
      <>
        <EstimateHeroCard
          estimate={estimate}
          items={estimate?.items}
          labels={itemLabels}
          loading={estimateUpdating}
          failed={estimateQuery.isError}
          onRetry={() => estimateQuery.refetch()}
          title={category.name}
          subtitle={draftItems.length > 1 ? `${draftItems.length} items in this enquiry` : serviceType.name}
          background={artworkBackgroundFor(category, serviceKind)}
          artwork={(
            <ServiceArtwork
              category={category}
              serviceType={serviceKind}
              width={Math.round(contentWidth * 0.3)}
              height={84}
              fallbackIcon={iconNameFor({ code: category.code || '', iconKey: category.iconKey })}
            />
          )}
        />
        {renderServiceOptions()}
        {!!treatmentFields.length && (
          <View style={styles.treatmentSummary}>
            <View style={styles.treatmentSummaryIcon}><MaterialCommunityIcons name="shimmer" size={20} color={lightPalette.ink} /></View>
            <View style={styles.treatmentSummaryCopy}>
              <Text style={styles.treatmentSummaryLabel}>Your treatment</Text>
              <Text style={styles.treatmentSummaryValue}>{selectedTreatments || 'None selected'}</Text>
            </View>
            <EditButton label="treatment" onPress={() => setStep(TREATMENT)} />
          </View>
        )}
      </>
    );
  };

  const renderTreatmentStep = () => {
    if (!category) return <ErrorBanner message="Select at least one service category to continue." />;
    const bannerHeight = Math.round(Math.min(170, Math.max(132, contentWidth / 2.3)));
    return (
      <>
      {availableCategories.length > 1 && (
        <>
          <Text style={styles.chooserTitle}>Choose a category for this item</Text>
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
                  <CleaningRestorationArtwork item={item} size={38} serviceKind={serviceKind} />
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{item.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
      <View style={[styles.categoryBanner, { minHeight: bannerHeight, backgroundColor: artworkBackgroundFor(category, serviceKind) }]}>
        <View style={styles.categoryBannerCopy}>
          <Text accessibilityRole="header" style={styles.categoryBannerTitle}>{category.name}</Text>
          <Text style={styles.categoryBannerSubtitle}>{serviceType.name}</Text>
        </View>
        <ServiceArtwork
          category={category}
          serviceType={serviceKind}
          width={Math.round(contentWidth * 0.42)}
          height={Math.round(bannerHeight * 0.84)}
          fallbackIcon={iconNameFor({ code: category.code || '', iconKey: category.iconKey })}
        />
      </View>
      <Text accessibilityRole="header" style={styles.stepTitle}>What does it need?</Text>
      <Text style={styles.stepSubtitle}>Select all that apply.</Text>
      {treatmentFields.length
        ? treatmentFields.map(renderField)
        : <Text style={[common.muted, styles.noOptions]}>No additional service options are required for this category.</Text>}
      </>
    );
  };

  const renderItemStep = () => (
    <>
      {!!savedItems.length && (
        <View style={styles.savedItems}>
          <Text style={styles.savedItemsTitle}>Added items</Text>
          {savedItems.map((item, index) => {
            const itemCategory = availableCategories.find(entry => String(entry.id) === item.categoryId);
            return (
              <View key={`${item.itemName}-${index}`} style={styles.savedItemRow}>
                {itemCategory
                  ? <CleaningRestorationArtwork item={itemCategory} size={44} serviceKind={serviceKind} />
                  : <MaterialCommunityIcons name="check-circle-outline" size={18} color={CARE.success} />}
                <Text style={styles.savedItemText} numberOfLines={2}>{itemCategory?.name || 'Item'} · {item.itemName} · Qty {item.quantity}</Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Edit ${item.itemName}`} onPress={() => editSavedItem(index)} style={styles.savedItemAction}>
                  <MaterialCommunityIcons name="pencil-outline" size={18} color={CARE.text} />
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove ${item.itemName}`} onPress={() => setSavedItems(previous => previous.filter((_, itemIndex) => itemIndex !== index))} style={styles.savedItemAction}>
                  <MaterialCommunityIcons name="close" size={18} color={CARE.muted} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}
      <View style={styles.sectionCard}>
        <SectionHeading icon="tag-outline" title="About your item" />
        <Text style={styles.inputLabel}>Item name<Text style={styles.required}> *</Text></Text>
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
          placeholderTextColor={CARE.muted}
          maxLength={150}
          returnKeyType="next"
          onSubmitEditing={() => inputRefs.current.quantity?.focus()}
        />
        {errorText('itemName')}
        <Text style={[styles.inputLabel, styles.inputLabelSpaced]}>Quantity<Text style={styles.required}> *</Text></Text>
        <View style={styles.stepper} onLayout={event => setFieldPosition('quantity', event.nativeEvent.layout.y)}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Decrease quantity" style={styles.stepperButton} onPress={() => setItemValue('quantity', String(Math.max(1, Number(currentItem.quantity || 1) - 1)))}>
            <MaterialCommunityIcons name="minus" size={22} color={CARE.text} />
          </TouchableOpacity>
          <TextInput
            ref={ref => { inputRefs.current.quantity = ref; }}
            accessibilityLabel="Quantity"
            testID="item-quantity"
            style={[common.input, styles.stepperInput, !!errors.quantity && styles.inputError]}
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
            <MaterialCommunityIcons name="plus" size={22} color={CARE.text} />
          </TouchableOpacity>
        </View>
        {errorText('quantity')}
      </View>
      <View style={styles.sectionCard}>
        <SectionHeading icon="clipboard-text-outline" title={detailFields.length ? 'Condition & details' : 'Details'} />
        {detailFields.map(renderField)}
        <Text style={[styles.inputLabel, !!detailFields.length && styles.inputLabelSpaced]}>Notes <Text style={styles.optional}>(optional)</Text></Text>
        <TextInput
          accessibilityLabel="Item notes"
          style={[common.input, styles.notes, focusedInput === 'notes' && styles.inputFocused, !!errors.notes && styles.inputError]}
          value={currentItem.notes}
          onChangeText={text => setItemValue('notes', text)}
          onBlur={() => { setFocusedInput(''); if (currentItem.notes.length > 4000) setErrors(previous => ({ ...previous, notes: 'Enter at most 4000 characters.' })); }}
          onLayout={event => setFieldPosition('notes', event.nativeEvent.layout.y)}
          onFocus={() => { setFocusedInput('notes'); scrollToField('notes'); }}
          multiline
          placeholder="Anything else we should know?"
          placeholderTextColor={CARE.muted}
          maxLength={4000}
        />
        {errorText('notes')}
      </View>
      <View style={styles.sectionCard}>
        <SectionHeading icon="camera-outline" title="Photos" subtitle="Clear photos help us give an accurate quote." badge={`${currentItem.photos.length}/5`} />
        {currentItem.photos.length < 5 && (
          <View style={styles.addPhotoRow}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Take a photo" activeOpacity={0.8} onPress={() => addPhotos('camera')} style={styles.addPhoto}>
              <View style={styles.addPhotoIcon}><MaterialCommunityIcons name="camera-outline" size={20} color={CARE.text} /></View>
              <Text style={styles.addPhotoText}>Take photo</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Choose photos from gallery" activeOpacity={0.8} onPress={() => addPhotos('library')} style={styles.addPhoto}>
              <View style={styles.addPhotoIcon}><MaterialCommunityIcons name="image-multiple-outline" size={20} color={CARE.text} /></View>
              <Text style={styles.addPhotoText}>From gallery</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.photoRow}>
          {currentItem.photos.map((photo, index) => (
            <View key={photo.id} style={styles.photoItem}>
              <View style={[styles.photoThumb, photo.status === 'failed' && styles.photoThumbFailed]}>
                <Image source={{ uri: photo.asset.uri || photo.url }} style={styles.photo} accessibilityLabel={`Selected item photo ${index + 1}`} />
                {photo.status === 'uploading' && (
                  <View style={styles.photoProgress}>
                    <ActivityIndicator accessibilityLabel="Uploading photo" color="#FFFFFF" />
                    <Text style={styles.photoProgressText}>{photo.progress || 0}%</Text>
                  </View>
                )}
                {photo.status === 'uploaded' && <View style={styles.uploadedBadge}><MaterialCommunityIcons name="check" size={14} color="#FFFFFF" /></View>}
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
              {photo.status === 'failed' ? (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Retry photo ${index + 1} upload`} onPress={() => uploadPhoto(photo)} style={styles.photoRetry}>
                  <MaterialCommunityIcons name="refresh" size={13} color={CARE.error} />
                  <Text style={styles.photoRetryText}>Retry</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.photoStatus}>{photo.status === 'uploading' ? `Uploading ${photo.progress || 0}%` : 'Uploaded'}</Text>
              )}
            </View>
          ))}
        </View>
        {currentItem.photos.some(photo => photo.status === 'failed') && (
          <Text style={styles.photoError}>
            {currentItem.photos.find(photo => photo.status === 'failed')?.error || 'A photo could not be uploaded.'} Retry or remove it.
          </Text>
        )}
        <Text style={styles.photoHint}>PNG, JPEG or WebP · up to 5 MB each</Text>
      </View>
      {savedItems.length + 1 < 10 && (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Add another item" onPress={addAnotherItem} style={styles.addItem}>
          <MaterialCommunityIcons name="plus-circle-outline" size={20} color={CARE.text} />
          <Text style={styles.addItemText}>Add another item</Text>
        </TouchableOpacity>
      )}
    </>
  );

  const addressLabel = (address: Address) =>
    `${address.address_type || 'Saved address'}${address.city ? ` · ${address.city}` : ''}${address.zipcode ? ` - ${address.zipcode}` : ''}`;
  const renderContactStep = () => (
    <>
      <Text style={[common.label, styles.firstLabel]}>Name<Text style={styles.required}> *</Text></Text>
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
      <Text style={common.label}>Mobile number<Text style={styles.required}> *</Text></Text>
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
          <Text style={common.label}>Saved address <Text style={styles.optional}>(optional)</Text></Text>
          <View style={styles.addressList} accessibilityRole="radiogroup">
            {addresses.data.map(address => {
              const selected = addressId === String(address.address_id);
              return (
                <TouchableOpacity
                  key={String(address.address_id)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${address.address_type || 'Saved address'}${address.address1 ? `, ${address.address1}` : ''}`}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setAddressId(String(address.address_id));
                    setCity(address.city || '');
                    setPin(address.zipcode || '');
                  }}
                  style={[styles.addressCard, selected && styles.optionSelected]}
                >
                  <MaterialCommunityIcons name={address.address_type?.toLowerCase() === 'work' ? 'briefcase-outline' : 'home-outline'} size={21} color={CARE.text} />
                  <View style={styles.addressCopy}>
                    <Text style={styles.addressText} numberOfLines={1}>{addressLabel(address)}</Text>
                    {!!address.address1 && <Text style={styles.addressLine} numberOfLines={1}>{address.address1}</Text>}
                  </View>
                  <View style={[styles.radio, selected && styles.radioOn]}>{selected && <View style={styles.radioDot} />}</View>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityLabel="Use another address, enter it manually"
              accessibilityState={{ selected: !addressId }}
              onPress={() => setAddressId('')}
              style={[styles.addressCard, !addressId && styles.optionSelected]}
            >
              <MaterialCommunityIcons name="map-marker-outline" size={21} color={CARE.text} />
              <View style={styles.addressCopy}><Text style={styles.addressText}>Use another address</Text></View>
              <View style={[styles.radio, !addressId && styles.radioOn]}>{!addressId && <View style={styles.radioDot} />}</View>
            </TouchableOpacity>
          </View>
          {!!addressId && <Text style={styles.prefillHint}>City and PIN were filled from this address. You can edit either field.</Text>}
        </>
      )}
      <Text style={common.label}>City / area<Text style={styles.required}> *</Text></Text>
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
      <Text style={common.label}>PIN code<Text style={styles.required}> *</Text></Text>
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
      <Text style={common.label}>Handover</Text>
      <View style={styles.segmented} accessibilityRole="radiogroup">
        {[{ label: 'Pickup needed', value: true }, { label: 'I’ll drop it off', value: false }].map(option => (
          <TouchableOpacity
            key={option.label}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: pickup === option.value }}
            onPress={() => setPickup(option.value)}
            style={[styles.segment, pickup === option.value && styles.segmentSelected]}
          >
            <MaterialCommunityIcons name={option.value ? 'truck-outline' : 'store-outline'} size={20} color={CARE.text} />
            <Text style={[styles.segmentText, pickup === option.value && styles.segmentTextSelected]}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {pickup && hasPricing && <PriceNote text={pickupFeeText(estimate) ?? PICKUP_FEE_PENDING} />}
      <Text style={common.label}>Customer notes <Text style={styles.optional}>(optional)</Text></Text>
      <TextInput
        accessibilityLabel="Customer notes"
        style={[common.input, styles.notes, focusedInput === 'customerNotes' && styles.inputFocused, !!errors.customerNotes && styles.inputError]}
        value={customerNotes}
        onChangeText={setCustomerNotes}
        onBlur={() => setFocusedInput('')}
        onLayout={event => setFieldPosition('customerNotes', event.nativeEvent.layout.y)}
        onFocus={() => { setFocusedInput('customerNotes'); scrollToField('customerNotes'); }}
        multiline
        placeholder="Anything else we should know?"
        placeholderTextColor={CARE.muted}
        maxLength={4000}
      />
      {errorText('customerNotes')}
      <View style={styles.consent} onLayout={event => setFieldPosition('consent', event.nativeEvent.layout.y)}>
        <View style={styles.consentCopy}>
          <Text style={styles.consentTitle}>Allow partner contact</Text>
          <View style={styles.consentRow}>
            <MaterialCommunityIcons name="phone-outline" size={18} color={CARE.muted} />
            <Text style={styles.consentText}>Allow our care partner to contact me about this enquiry.</Text>
          </View>
        </View>
        <Switch
          testID="consent"
          accessibilityLabel="Allow our care partner to contact me about this enquiry"
          value={consent}
          onValueChange={setConsent}
          trackColor={{ false: visualColors.cD5D2C9, true: CARE.accent }}
          thumbColor={CARE.card}
          ios_backgroundColor={visualColors.cD5D2C9}
        />
      </View>
    </>
  );

  const reviewRow = (icon: string, label: string, value: string, onEdit?: () => void) => (
    <View style={styles.reviewRow}>
      <MaterialCommunityIcons name={icon} size={18} color={CARE.muted} style={styles.reviewRowIcon} />
      <Text style={styles.reviewRowLabel}>{label}</Text>
      <Text style={styles.reviewRowValue}>{value}</Text>
      {onEdit ? <EditButton label={label} onPress={onEdit} /> : null}
    </View>
  );
  const allDraftItems = draftItems;
  const singleItem = allDraftItems.length === 1;
  /** One item's treatment and detail answers. Steps 1 and 2 edit the item in progress, so only it gets edit links. */
  const itemAnswerRows = (item: ItemDraft, editable: boolean) => (
    <>
      {item.pricingOptions.length > 0 && reviewRow(
        'tag-outline',
        'Service',
        selectionSummary(item, item.pricingOptions) || 'Price on enquiry',
        editable ? () => setStep(hasServiceStep ? SERVICE : TREATMENT) : undefined,
      )}
      {item.fields.map(field => {
        const value = displayAnswer(field, item.answers[field.fieldKey]);
        if (!value) return null;
        const treatment = isTreatmentField(field);
        return (
          <React.Fragment key={field.fieldKey}>
            {reviewRow(
              treatment ? 'shimmer' : 'clipboard-text-outline',
              treatment ? 'Treatment' : field.label,
              value,
              editable ? () => setStep(treatment ? TREATMENT : ITEM) : undefined,
            )}
          </React.Fragment>
        );
      })}
      {!!item.notes.trim() && reviewRow('note-text-outline', 'Notes', item.notes.trim(), editable ? () => setStep(ITEM) : undefined)}
      {!!item.photos.length && (
        <View style={styles.reviewPhotos}>
          {item.photos.map((photo, photoIndex) => (
            <Image key={photo.id} source={{ uri: photo.asset.uri || photo.url }} accessibilityLabel={`Uploaded photo ${photoIndex + 1}`} style={styles.reviewPhoto} />
          ))}
        </View>
      )}
    </>
  );

  const renderReviewStep = () => (
    <>
      {!!priceNotice && (
        <View accessibilityRole="alert" style={styles.priceNotice}>
          <MaterialCommunityIcons name="tag-arrow-up-outline" size={22} color={CARE.text} />
          <Text style={styles.priceNoticeText}>{priceNotice}</Text>
        </View>
      )}
      {allDraftItems.map((item, index) => {
        const itemCategory = availableCategories.find(entry => String(entry.id) === item.categoryId);
        const isCurrent = index === allDraftItems.length - 1;
        return (
          <View key={`${item.itemName}-${index}`} style={styles.sectionCard}>
            <View style={styles.reviewItemTop}>
              {itemCategory
                ? <CleaningRestorationArtwork item={itemCategory} size={72} serviceKind={serviceKind} />
                : <View style={styles.treatmentIcon}><MaterialCommunityIcons name="shimmer" size={24} color={CARE.text} /></View>}
              <View style={styles.reviewItemCopy}>
                <Text style={styles.reviewItemName} numberOfLines={2}>{item.itemName || 'Your item'} × {item.quantity}</Text>
                {!!itemCategory && <Text style={styles.reviewItemCategory} numberOfLines={1}>{itemCategory.name}</Text>}
                <View style={styles.serviceBadge}>
                  {!!serviceKind && <Image source={ARTWORK[serviceKind]} style={styles.serviceBadgeIcon} resizeMode="contain" />}
                  <Text style={styles.serviceBadgeText}>{serviceType.name}</Text>
                </View>
                {(() => {
                  const price = hasPricing ? itemPriceText(estimate?.items[index]) : undefined;
                  return price ? <Text style={[styles.reviewItemPrice, price.tone === 'pending' && styles.reviewItemPricePending, price.tone === 'muted' && styles.reviewItemPriceMuted]}>{price.text}</Text> : null;
                })()}
              </View>
              <EditButton label={item.itemName || 'item'} onPress={() => setStep(ITEM)} />
            </View>
            {!singleItem && <View style={styles.reviewItemAnswers}>{itemAnswerRows(item, isCurrent)}</View>}
          </View>
        );
      })}

      <View style={styles.sectionCard}>
        {singleItem && itemAnswerRows(currentItem, true)}
        {reviewRow(pickup ? 'truck-outline' : 'store-outline', 'Handover', pickup ? 'Pickup requested' : 'I’ll drop it off', () => setStep(DETAILS))}
        {reviewRow('account-check-outline', 'Partner contact', consent ? 'Allowed' : 'Off', () => setStep(DETAILS))}
      </View>

      <View style={styles.sectionCard}>
        <SectionHeading icon="account-outline" title="Your details" onEdit={() => setStep(DETAILS)} />
        {reviewRow('account-outline', 'Name', name.trim())}
        {reviewRow('phone-outline', 'Mobile', `+91 ${mobile}`)}
        {reviewRow('map-marker-outline', 'Address', `${city.trim()} - ${pin}`)}
        {!!customerNotes.trim() && reviewRow('note-text-outline', 'Notes', customerNotes.trim())}
      </View>

      {hasPricing && (
        <View style={styles.sectionCard}>
          <SectionHeading icon="tag-outline" title="Price estimate" />
          {estimate ? (
            <PricingBreakdown rows={estimateRows(estimate, estimate.items, itemLabels)} notes={estimate.completenessNotes} disclaimer={null} />
          ) : (
            <Text style={common.muted}>{estimateUpdating ? 'Updating estimate…' : estimateHeadline(null).placeholder}</Text>
          )}
        </View>
      )}

      <View style={styles.infoStrip}>
<<<<<<< HEAD
        <MaterialCommunityIcons name="information-outline" size={22} color={lightPalette.selectedBorder} />
=======
        <MaterialCommunityIcons name="information-outline" size={22} color={CARE.text} />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        <Text style={styles.infoText}>
          {hasPricing
            ? 'Prices are estimates. Our team confirms the final quote on call. No reward coins are deducted now.'
            : 'We’ll contact you with a quote.'}
        </Text>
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
    if (step === TREATMENT && validateTreatments()) {
      if (!category || !fields) return;
      setErrors({});
      setCurrentItem(previous => ({
        ...previous,
        categoryId: String(category.id),
        fields,
      }));
      setStep(hasServiceStep ? SERVICE : ITEM);
    } else if (step === SERVICE && validateService()) {
      setErrors({});
      setStep(ITEM);
    } else if (step === ITEM && validateItem()) {
      setErrors({});
      setStep(DETAILS);
    } else if (step === DETAILS && validateContact()) {
      setErrors({});
      setStep(REVIEW);
    } else if (step === REVIEW) {
      submit();
    }
  };
  const goBack = () => {
    if (step === TREATMENT) navigation.goBack();
    else if (step === ITEM && !hasServiceStep) setStep(TREATMENT);
    else setStep(current => current - 1);
  };
  const footerLabel = step === REVIEW ? 'Submit enquiry' : step === DETAILS ? 'Review enquiry' : 'Continue';
  const isFormLoading = !!category && form.isLoading;
  const uploadsInProgress = [...savedItems, currentItem].some(item => item.photos.some(photo => photo.status === 'uploading'));
  const footerDisabled = pending || isFormLoading || !category || !!form.isError || uploadsInProgress || (uncertain && !checked);

  return (
    <Page
      title={STEP_TITLES[step]}
      steps={hasServiceStep ? STEP_LABELS : STEP_LABELS.filter((_, index) => index !== SERVICE)}
      currentStep={hasServiceStep || step < SERVICE ? step : step - 1}
      back={goBack}
    >
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[common.body, styles.formBody, { width: contentWidth + 32, paddingBottom: footerContentPadding(footerHeight) }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {isFormLoading
            ? <View accessibilityLabel="Loading enquiry form" style={styles.formSkeleton}><ActivityIndicator color={visualColors.c8A6A1C} /><View style={styles.skeletonBlock} /><View style={styles.skeletonBlock} /></View>
            : form.isError
              ? <View style={styles.formError}><Text style={common.text}>We couldn’t load the item details.</Text><TouchableOpacity accessibilityRole="button" onPress={() => form.refetch()} style={styles.checkButton}><Text style={styles.addItemText}>Try again</Text></TouchableOpacity></View>
              : step === TREATMENT ? renderTreatmentStep()
                : step === SERVICE ? renderServiceStep()
                  : step === ITEM ? renderItemStep()
                    : step === DETAILS ? renderContactStep() : renderReviewStep()}
        </ScrollView>
        <View onLayout={event => setFooterHeight(event.nativeEvent.layout.height)} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={[styles.footerInner, { width: contentWidth }]}>
            {message ? <ErrorBanner message={message} /> : null}
            {hasPricing && !form.isError && step !== SERVICE && (
              <EstimateBar
                estimate={estimate}
                items={estimate?.items}
                labels={itemLabels}
                loading={estimateUpdating}
                failed={estimateQuery.isError}
                onRetry={() => estimateQuery.refetch()}
              />
            )}
            {step === REVIEW && allDraftItems.length > 1 && <Text style={styles.footerSummary}>{allDraftItems.length} items · {pickup ? 'Pickup requested' : 'Drop-off'}</Text>}
            {step === REVIEW ? (
              <PrimaryButton testID="submit-enquiry" label={footerLabel} loading={pending} disabled={footerDisabled} onPress={continueStep} />
            ) : (
              <PrimaryButton label={footerLabel} disabled={footerDisabled} onPress={continueStep} />
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE, visualColors }) => StyleSheet.create({
  flex: { flex: 1 },
  inputFocused: { borderColor: CARE.accent, backgroundColor: CARE.card },
  inputError: { borderColor: CARE.error },
  sectionCard: { backgroundColor: CARE.card, borderWidth: 1, borderColor: CARE.border, borderRadius: 18, padding: 16, marginBottom: 12 },
  inputLabel: { color: CARE.text, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  inputLabelSpaced: { marginTop: 16 },
  firstLabel: { marginTop: 0 },
  required: { color: CARE.error, fontWeight: '700' },
  optional: { color: CARE.muted, fontWeight: '400' },
  fieldHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 4, marginBottom: 10 },
  fieldLabel: { color: CARE.text, fontSize: 14, fontWeight: '600', flexShrink: 1 },
  fieldHint: { color: CARE.muted, fontSize: 12 },
  helpText: { marginTop: 8 },
  pressed: { transform: [{ scale: 0.985 }], opacity: 0.94 },

  categoryBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingLeft: 18, paddingRight: 10, marginBottom: 22, overflow: 'hidden' },
  categoryBannerCopy: { flex: 1, paddingVertical: 16, paddingRight: 6 },
<<<<<<< HEAD
  categoryBannerTitle: { color: lightPalette.ink, fontSize: 23, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  categoryBannerSubtitle: { color: '#4B4F58', fontSize: 15, lineHeight: 20, marginTop: 6, fontWeight: '500' },
  chooserTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  stepTitle: { color: CARE.text, fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  stepSubtitle: { color: CARE.muted, fontSize: 14.5, lineHeight: 20, marginTop: 4 },
=======
  categoryBannerTitle: { color: lightPalette.ink, fontSize: 17, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  categoryBannerSubtitle: { color: '#4B4F58', fontSize: 15, lineHeight: 20, marginTop: 6, fontWeight: '500' },
  chooserTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  stepTitle: { color: CARE.text, fontSize: 17, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  stepSubtitle: { color: CARE.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  noOptions: { marginTop: 16 },
  priceSection: { marginTop: 0 },
  treatmentSummary: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginTop: 18, borderRadius: 16, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card },
  treatmentSummaryIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: CARE.accent, alignItems: 'center', justifyContent: 'center' },
  treatmentSummaryCopy: { flex: 1 },
<<<<<<< HEAD
  treatmentSummaryLabel: { color: CARE.muted, fontSize: 12.5, fontWeight: '600' },
=======
  treatmentSummaryLabel: { color: CARE.muted, fontSize: 13, fontWeight: '600' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  treatmentSummaryValue: { color: CARE.text, fontSize: 15, lineHeight: 20, fontWeight: '700', marginTop: 2 },
  serviceOptions: { gap: 10, marginTop: 14 },
  addOnHeading: { color: CARE.text, fontSize: 17, fontWeight: '700', marginTop: 22 },
  onEnquiryCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: CARE.surfaceSoft },
<<<<<<< HEAD
  onEnquiryText: { flex: 1, color: CARE.muted, fontSize: 13.5, lineHeight: 19 },
  priceNotice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: CARE.info, borderWidth: 1, borderColor: CARE.selectedBorder, marginBottom: 12 },
  priceNoticeText: { flex: 1, color: CARE.text, fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  reviewItemPrice: { color: CARE.text, fontSize: 14.5, fontWeight: '800', marginTop: 2 },
=======
  onEnquiryText: { flex: 1, color: CARE.muted, fontSize: 13, lineHeight: 19 },
  priceNotice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: CARE.info, borderWidth: 1, borderColor: CARE.selectedBorder, marginBottom: 12 },
  priceNoticeText: { flex: 1, color: CARE.text, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  reviewItemPrice: { color: CARE.text, fontSize: 14, fontWeight: '700', marginTop: 2 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  reviewItemPricePending: { color: '#B7791F', fontWeight: '600' },
  reviewItemPriceMuted: { color: CARE.muted, fontWeight: '600' },

  treatmentOptions: { gap: 10, marginTop: 16, marginBottom: 8 },
  treatmentCard: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 88, paddingVertical: 12, paddingLeft: 12, paddingRight: 14, borderRadius: 18, borderWidth: 1.5, borderColor: CARE.border, backgroundColor: CARE.card },
  treatmentCardSelected: { borderColor: CARE.selectedBorder, backgroundColor: CARE.accentSoft },
  treatmentIcon: { width: 58, height: 58, borderRadius: 16, backgroundColor: CARE.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  treatmentDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: CARE.border },
  treatmentDividerSelected: { backgroundColor: '#F1DFA8' },
  treatmentCopy: { flex: 1 },
  treatmentTitle: { color: CARE.text, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  treatmentDescription: { color: CARE.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  checkSquare: { width: 26, height: 26, borderRadius: 7, borderWidth: 1.5, borderColor: '#B9BDC6', alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.card },
  checkRound: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: '#B9BDC6', alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.card },
  checkOn: { backgroundColor: CARE.accent, borderColor: CARE.accent },

  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  chip: { width: '48.8%', minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: CARE.border, backgroundColor: CARE.card },
  chipSelected: { borderColor: CARE.selectedBorder, backgroundColor: CARE.accentSoft },
  chipText: { flex: 1, color: CARE.text, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  chipTextSelected: { fontWeight: '700' },
  inlineError: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  formBody: { alignSelf: 'center', paddingTop: 12, paddingBottom: 32 },

  categoryChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  categoryChoice: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 10, borderWidth: 1.5, borderColor: CARE.border, borderRadius: 16, backgroundColor: CARE.card },
  field: { marginTop: 4 },
  optionSelected: { backgroundColor: CARE.accentSoft, borderColor: CARE.selectedBorder },
  optionText: { color: CARE.text, fontSize: 14 },
  optionTextSelected: { fontWeight: '700' },

  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepperButton: { width: 60, height: 50, borderRadius: 14, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center' },
<<<<<<< HEAD
  stepperInput: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700' },
=======
  stepperInput: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  switchRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  notes: { minHeight: 50, maxHeight: 140, textAlignVertical: 'top', paddingTop: 14, paddingBottom: 12 },

  photoHint: { color: CARE.muted, fontSize: 12, marginTop: 12 },
<<<<<<< HEAD
  photoError: { color: CARE.error, fontSize: 12.5, lineHeight: 17, marginTop: 10 },
=======
  photoError: { color: CARE.error, fontSize: 13, lineHeight: 17, marginTop: 10 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  addPhotoRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  addPhotoIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center' },
  photoThumbFailed: { borderWidth: 2, borderColor: CARE.error },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoItem: { width: 84, alignItems: 'center' },
  photoThumb: { width: 84, height: 84, borderRadius: 16, overflow: 'hidden' },
  photo: { width: '100%', height: '100%', backgroundColor: CARE.surfaceSoft },
  uploadedBadge: { position: 'absolute', bottom: 4, left: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: CARE.success, alignItems: 'center', justifyContent: 'center' },
  photoProgress: { position: 'absolute', bottom: 8, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: visualColors.c333333AA, borderRadius: 14, padding: 6 },
  photoProgressText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  removePhoto: { position: 'absolute', top: 5, right: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: visualColors.c333333AA, alignItems: 'center', justifyContent: 'center' },
  photoStatus: { color: CARE.muted, fontSize: 11, textAlign: 'center', marginTop: 6 },
  photoRetry: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  photoRetryText: { color: CARE.error, fontSize: 12, fontWeight: '700' },
  addPhoto: { flex: 1, minHeight: 84, borderWidth: 1.5, borderStyle: 'dashed', borderColor: visualColors.cD5D2C9, borderRadius: 16, backgroundColor: CARE.surfaceSoft, alignItems: 'center', justifyContent: 'center', gap: 8 },
  addPhotoText: { color: CARE.text, fontSize: 13, fontWeight: '700' },
  addItem: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 2, borderRadius: 16, borderWidth: 1.5, borderColor: CARE.border, borderStyle: 'dashed' },
  addItemText: { color: CARE.text, fontWeight: '700', fontSize: 14 },
  savedItems: { padding: 12, borderRadius: 16, backgroundColor: CARE.surfaceSoft, marginBottom: 12 },
  savedItemsTitle: { color: CARE.text, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  savedItemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 },
  savedItemText: { flex: 1, color: CARE.text, fontSize: 13 },
  savedItemAction: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },

  segmented: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 6, borderRadius: 14, borderWidth: 1.5, borderColor: CARE.border, backgroundColor: CARE.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  segmentSelected: { backgroundColor: CARE.accentSoft, borderColor: CARE.selectedBorder },
<<<<<<< HEAD
  segmentText: { color: CARE.muted, fontSize: 13.5, textAlign: 'center', flexShrink: 1 },
=======
  segmentText: { color: CARE.muted, fontSize: 13, textAlign: 'center', flexShrink: 1 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  segmentTextSelected: { color: CARE.text, fontWeight: '700' },
  addressList: { gap: 8 },
  addressCard: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: CARE.border, backgroundColor: CARE.card },
  addressCopy: { flex: 1 },
<<<<<<< HEAD
  addressText: { color: CARE.text, fontSize: 14.5, fontWeight: '500' },
  addressLine: { color: CARE.muted, fontSize: 12.5, marginTop: 2 },
=======
  addressText: { color: CARE.text, fontSize: 14, fontWeight: '500' },
  addressLine: { color: CARE.muted, fontSize: 13, marginTop: 2 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#B9BDC6', alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: lightPalette.ink, backgroundColor: CARE.accent },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: lightPalette.ink },
  prefillHint: { color: visualColors.c596C51, fontSize: 13, marginTop: 8 },
  consent: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, minHeight: 56 },
  consentCopy: { flex: 1 },
  consentTitle: { color: CARE.text, fontSize: 15.5, fontWeight: '700' },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 6 },
  consentText: { flex: 1, color: CARE.muted, fontSize: 13, lineHeight: 18 },

  reviewItemTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  reviewItemCopy: { flex: 1, gap: 4 },
<<<<<<< HEAD
  reviewItemName: { color: CARE.text, fontSize: 16.5, lineHeight: 22, fontWeight: '700' },
=======
  reviewItemName: { color: CARE.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  reviewItemCategory: { color: CARE.muted, fontSize: 12.5 },
  reviewItemAnswers: { marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border, paddingTop: 4 },
  serviceBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: CARE.info },
  serviceBadgeIcon: { width: 16, height: 16 },
  serviceBadgeText: { color: CARE.text, fontSize: 13, fontWeight: '600' },
  reviewPhotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  reviewPhoto: { width: 60, height: 60, borderRadius: 12, backgroundColor: CARE.border },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, paddingVertical: 5 },
  reviewRowIcon: { width: 22 },
<<<<<<< HEAD
  reviewRowLabel: { width: 98, color: CARE.muted, fontSize: 13.5, lineHeight: 19 },
=======
  reviewRowLabel: { width: 98, color: CARE.muted, fontSize: 13, lineHeight: 19 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  reviewRowValue: { flex: 1, color: CARE.text, fontSize: 14, lineHeight: 19, fontWeight: '600' },
  infoStrip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, backgroundColor: CARE.info, marginTop: 2 },
  infoText: { flex: 1, color: CARE.text, fontSize: 15, fontWeight: '500' },

  uncertainCard: { marginTop: 16, borderRadius: 16, padding: 14, backgroundColor: CARE.accentSoft, gap: 8 },
  recentList: { gap: 8 },
  recentLine: { color: CARE.text, fontSize: 13, lineHeight: 19 },
  checkButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 8 },
  footer: { paddingTop: 12, paddingHorizontal: 16, backgroundColor: CARE.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border },
  footerInner: { alignSelf: 'center' },
  footerSummary: { color: CARE.muted, textAlign: 'center', marginBottom: 8, fontSize: 12 },
  formSkeleton: { minHeight: 280, justifyContent: 'center', gap: 16 },
  skeletonBlock: { height: 80, borderRadius: 16, backgroundColor: visualColors.cF1F0EC },
  formError: { padding: 18, borderRadius: 16, backgroundColor: CARE.surfaceSoft, gap: 8 },
}));
