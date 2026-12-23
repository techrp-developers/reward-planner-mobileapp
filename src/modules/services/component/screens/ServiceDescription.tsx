import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import ScreenHeader from '../constant/navbar/ScreenHeaderColor';
import ServiceDetailSkeleton from '../constant/ServiceDetailSkeleton';
import DynamicEnquiryForm from '../constant/DynamicEnquiryForm';
import KeyboardAwareForm, { type KeyboardAwareFormHandle } from '../common/KeyboardAwareForm';
import YouMayNeedServicesCarousel from '../constant/YouMayNeedServicesCarousel';
import {
  BookingBar,
  DetailsHero,
  DetailsSection,
  DocumentsList,
  FaqAccordion,
  HowItWorksTimeline,
  IncludedList,
  InfoBlocks,
  PriceCard,
  SupportCard,
  VariantSelector,
  type VariantOption,
} from '../details/ServiceDetailsParts';
import { createServiceEnquiry } from '../../api/ServiceAPI';
import { getBookingForm } from '../../api/ServiceBookingAPI';
import { addServiceToCart } from '../../api/CartAPI';
import { fetchUserInfo } from '../../../common/auth/api/AuthAPI';
import { useAuth } from '../../../common/auth/context/AuthContext';
import { useServiceDetails } from '../../hooks/useServiceDetails';
import { useServiceAutoRefresh } from '../../hooks/useServiceAutoRefresh';
import HeaderCartButton from '../common/HeaderCartButton';
import type { HomeStackParamList } from '../../navigation/type';
import { SERVICE_CART_QUERY_KEY, SERVICE_CHECKOUT_QUERY_KEY } from '../../constant/queryKeys';
import { useStickyBottomCTA } from '../../../../bottombar/hooks/useStickyBottomCTA';
import { getServiceImageUrl } from '../../utils/serviceImage';
import { useServicesTheme } from '../../utils/useServicesTheme';
import {
  resolveDocuments,
  resolveServiceDetails,
  variantLabel,
  variantPrice,
} from '../../utils/serviceDetailsContent';
import type { NormalizedVariant } from '../../types/ServiceTypes';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { ServiceThemeProvider, useCategoryDescriptor, type CategoryDescriptor } from '../../theme/serviceTheme';

type DetailsRoute = RouteProp<HomeStackParamList, 'ServiceDescription'>;
type Nav = NativeStackNavigationProp<HomeStackParamList>;

const NAME_FIELDS = ['name', 'user_name', 'full_name', 'username'];
const EMAIL_FIELDS = ['email', 'email_id', 'email_address'];
const CONTACT_FIELDS = ['mobile_number', 'phone', 'mobile', 'contact', 'phone_number'];
const CITY_FIELDS = ['city', 'town'];
const NOTES_FIELDS = ['additional_notes', 'notes', 'description', 'message', 'remarks'];
const TAP_LOCK_MS = 700;

function findFieldValue(values: Record<string, string>, aliases: string[]): string {
  for (const alias of aliases) {
    const v = values[alias];
    if (v && v.trim()) return v.trim();
  }
  return '';
}

/** Insurance products use their own quote journeys and can't go in the service cart. */
function insuranceRoute(serviceId: number, serviceName?: string | null): 'Health' | 'SuperTopUp' | 'PersonalAccident' | null {
  const name = String(serviceName || '').toLowerCase();
  if (serviceId === 12 || name.includes('health insurance')) return 'Health';
  if (serviceId === 18 || name.includes('super top-up') || name.includes('super top up')) return 'SuperTopUp';
  if (serviceId === 19 || name.includes('personal accident')) return 'PersonalAccident';
  return null;
}

function ServiceDescription() {
  const route = useRoute<DetailsRoute>();
  const navigation = useNavigation<Nav>();
  const { colors } = useServicesTheme();
  // The booking bar hides while typing (enquiry form), so it never rides the keyboard.
  const stickyCTA = useStickyBottomCTA({ keyboardAware: false });
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuth();
  const serviceId = Number(route?.params?.serviceId ?? 0);
  const scrollRef = useRef<KeyboardAwareFormHandle>(null);
  const enquiryFormY = useRef(0);
  const lastTap = useRef(0);
  const { data: serviceData, loading, error, refresh } = useServiceDetails(serviceId, route?.params?.serviceData);

  const [submitting, setSubmitting] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  // The customer's choice, by stable variant id, for the service it was made on.
  const [selection, setSelection] = useState<{ serviceId: number; variantId: number } | null>(null);
  const selectedId = selection?.serviceId === serviceId ? selection.variantId : null;
  const setSelectedId = useCallback((variantId: number) => setSelection({ serviceId, variantId }), [serviceId]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  // Preselect the variant the customer came from (banner, Quick Pick, search…)
  // once; a background refresh never moves the selection.
  useEffect(() => {
    if (selectedId != null || !serviceData?.variants?.length) return;
    const wanted = serviceData.variants.find(v => v.id === route.params.variantId);
    setSelectedId((wanted ?? serviceData.variants[0]).id);
  }, [selectedId, serviceData, route.params.variantId, setSelectedId]);

  // A refresh removed the selected option: show no variant (and allow no
  // booking) until the customer picks one of the remaining options.
  const selectedVariantGone = selectedId != null && Boolean(serviceData?.variants?.length)
    && !serviceData!.variants.some(v => v.id === selectedId);
  const activeVariant: NormalizedVariant | null = useMemo(
    () => (selectedVariantGone ? null : serviceData?.variants.find(v => v.id === selectedId) ?? serviceData?.variants?.[0] ?? null),
    [selectedId, selectedVariantGone, serviceData],
  );
  const content = useMemo(
    () => (serviceData ? resolveServiceDetails(serviceData, activeVariant) : null),
    [activeVariant, serviceData],
  );
  const currentServiceId = Number(serviceData?.service?.id || serviceId || 0);
  const insurance = insuranceRoute(currentServiceId, serviceData?.service?.name);
  const isEnquiryOnly = Boolean(content?.isEnquiryOnly);
  // Conditional RP Price of the selected variant for the sticky bar (never unconditional).
  const activeRpPrice = useMemo(() => {
    if (!activeVariant?.pricing) return null;
    const d = getServicePriceDisplay(activeVariant.pricing);
    return d?.kind === 'price' ? d.rp?.amount ?? null : null;
  }, [activeVariant]);

  // The booking form's preview is the variant's effective document list (and
  // warms the same cache Booking Details reads next).
  const bookingFormQuery = useQuery({
    queryKey: ['service-booking', 'form', user?.user_id ?? 0, currentServiceId, activeVariant?.id ?? 0],
    queryFn: () => getBookingForm(currentServiceId, Number(activeVariant?.id)),
    enabled: isAuthenticated && !isEnquiryOnly && !insurance && Boolean(activeVariant?.id) && currentServiceId > 0,
    staleTime: 60 * 1000,
    retry: false,
  });
  const documents = useMemo(
    // While the selected variant's booking form loads, its data is undefined
    // (the query key includes the variant), so the variant's own server list is
    // shown: never the previous variant's documents.
    () => resolveDocuments(bookingFormQuery.data?.documents_preview, activeVariant, serviceData?.documents ?? []),
    [bookingFormQuery.data, activeVariant, serviceData?.documents],
  );
  const hasConditionalDocs = documents.some(doc => doc.requirement === 'conditional');

  // Published dashboard changes (content, prices, variants, documents) appear
  // while the page is open. Paused while an add-to-cart or enquiry is in flight.
  useServiceAutoRefresh(
    useCallback(() => Promise.all([
      refresh(),
      queryClient.refetchQueries({ queryKey: ['service-booking', 'form', user?.user_id ?? 0, currentServiceId], type: 'active', stale: true }),
    ]), [currentServiceId, queryClient, refresh, user?.user_id]),
    { enabled: !submitting && !addingToCart },
  );

  const variantOptions = useMemo<VariantOption[]>(
    () => (serviceData?.variants ?? []).map(v => ({ id: v.id, ...variantLabel(v), price: variantPrice(v).price, pricing: v.pricing })),
    [serviceData],
  );
  const price = useMemo(() => (activeVariant ? variantPrice(activeVariant) : { price: null, regular: null }), [activeVariant]);
  // The service's category colours this whole page (and the header while it loads).
  const categoryName = serviceData?.service?.category_name ?? null;
  const knownCategory = useMemo<CategoryDescriptor>(() => (categoryName ? { name: categoryName } : null), [categoryName]);
  const themeCategory = useCategoryDescriptor(serviceData?.service?.category_id ?? route.params.categoryId, knownCategory);

  // Enquiry form is only for enquiry-only services: prefill it from the profile.
  useEffect(() => {
    const fields = serviceData?.enquiry_fields;
    if (!isEnquiryOnly || !fields?.length) return;
    fetchUserInfo().then((info) => {
      if (!info) return;
      const u = info.user ?? {};
      const values: Record<string, string> = {};
      const name = String(info.name || u.name || u.full_name || '').trim();
      for (const field of fields) {
        const fn = field.field_name;
        if (NAME_FIELDS.includes(fn) && name) values[fn] = name;
        else if (EMAIL_FIELDS.includes(fn) && u.email) values[fn] = String(u.email).trim();
        else if (CONTACT_FIELDS.includes(fn) && u.phone) values[fn] = String(u.phone).trim();
        else if (fn === 'city' && u.city) values[fn] = String(u.city).trim();
        else if (fn === 'state' && u.state) values[fn] = String(u.state).trim();
        else if (['pincode', 'zip', 'zipcode'].includes(fn) && u.pincode) values[fn] = String(u.pincode).trim();
      }
      if (Object.keys(values).length) setFormValues(prev => ({ ...values, ...prev }));
    }).catch(() => undefined);
  }, [isEnquiryOnly, serviceData?.enquiry_fields]);

  const tapLocked = () => {
    const now = Date.now();
    if (now - lastTap.current < TAP_LOCK_MS) return true;
    lastTap.current = now;
    return false;
  };

  const handleEnquire = useCallback(() => {
    if (insurance) {
      navigation.navigate(insurance);
      return;
    }
    scrollRef.current?.scrollTo(enquiryFormY.current - 12);
  }, [insurance, navigation]);

  const handleBook = useCallback(() => {
    if (tapLocked()) return;
    if (insurance) {
      navigation.navigate(insurance);
      return;
    }
    if (!currentServiceId || !activeVariant?.id) {
      Alert.alert('Unable to proceed', 'Service or variant details are missing.');
      return;
    }
    // Booking Details collects who it's for; nothing is ordered until Review & Pay.
    navigation.navigate('BookingDetails', {
      mode: 'buy_now',
      serviceId: currentServiceId,
      variantId: activeVariant.id,
      title: content?.title,
    });
  }, [activeVariant?.id, content?.title, currentServiceId, insurance, navigation]);

  const handleAddToCart = useCallback(async () => {
    if (addingToCart || tapLocked()) return;
    if (!currentServiceId || !activeVariant?.id) {
      Alert.alert('Unable to add item', 'Service or variant details are missing.');
      return;
    }
    setAddingToCart(true);
    try {
      const response = await addServiceToCart({ service_id: currentServiceId, variant_id: activeVariant.id });
      if (!response?.success) throw new Error(response?.message || 'Could not add this service to cart.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SERVICE_CART_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: SERVICE_CHECKOUT_QUERY_KEY }),
      ]);
      navigation.navigate('CartScreen');
    } catch (addErr) {
      Alert.alert('Add To Cart Failed', addErr instanceof Error ? addErr.message : 'Something went wrong while adding to cart.');
    } finally {
      setAddingToCart(false);
    }
  }, [activeVariant?.id, addingToCart, currentServiceId, navigation, queryClient]);

  const submitEnquiry = useCallback(async () => {
    if (!serviceData) return;
    const email = findFieldValue(formValues, EMAIL_FIELDS);
    const mobile = findFieldValue(formValues, CONTACT_FIELDS);
    if (!email || !mobile) {
      Alert.alert('Missing Info', 'Please fill in all required fields.');
      return;
    }
    const enquiryData: Record<string, unknown> = {};
    (serviceData.enquiry_fields || []).forEach((field) => {
      enquiryData[field.field_name] = formValues[field.field_name] ?? '';
    });
    const city = findFieldValue(formValues, CITY_FIELDS);
    setSubmitting(true);
    try {
      const response = await createServiceEnquiry({
        service_id: currentServiceId,
        variant_id: Number(activeVariant?.id || 0),
        name: findFieldValue(formValues, NAME_FIELDS) || 'User',
        ...(city ? { city } : {}),
        mobile,
        email,
        enquiry_data: {
          ...enquiryData,
          description: findFieldValue(formValues, NOTES_FIELDS) || `Service request for ${serviceData.service.name}`,
        },
      });
      if (!response?.success) throw new Error(response?.message || 'Unable to submit enquiry right now.');
      setFormValues({});
      const enquiryRef = String(response?.data?.enquiry_ref || '').trim();
      navigation.navigate('SubmittedSuccessful', {
        statusText: 'Enquiry Confirmed',
        title: 'Enquiry Submitted Successfully',
        description: 'Our team will review the details and get back to you shortly.',
        // Only a real reference from the server is ever shown.
        enquiryId: enquiryRef || undefined,
      });
    } catch (submitErr) {
      Alert.alert('Submission Failed', submitErr instanceof Error ? submitErr.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [activeVariant?.id, currentServiceId, formValues, navigation, serviceData]);

  const header = (
    <ScreenHeader
      title="Service Details"
      onBackPress={() => navigation.goBack()}
      rightAction={<HeaderCartButton onPress={() => navigation.navigate('CartScreen')} />}
      compact
    />
  );

  if (loading) return <ServiceThemeProvider category={themeCategory}><ServiceDetailSkeleton /></ServiceThemeProvider>;

  if (error || !serviceData || !content) {
    return (
      <ServiceThemeProvider category={themeCategory}>
        <View style={[styles.root, { backgroundColor: colors.background }]}>
          {header}
          <View style={styles.center}>
            <Text style={[styles.centerText, { color: colors.muted }]}>{error ?? 'This service is unavailable right now.'}</Text>
          </View>
        </View>
      </ServiceThemeProvider>
    );
  }

  const heroUri = serviceData.service?.service_image ? getServiceImageUrl(serviceData.service.service_image, 'large') : undefined;
  const showVariants = variantOptions.length > 1;

  return (
    <ServiceThemeProvider category={themeCategory}>
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {header}
      <KeyboardAwareForm
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        footerInset={stickyCTA.ctaHeight + 12}
      >
        {/* Title, one overview and the processing time, shown once. */}
        <DetailsHero
          uri={heroUri}
          title={content.title}
          overview={content.overview}
          processingTime={content.processingTime}
          rating={content.rating}
        />

        {selectedVariantGone ? (
          <Text testID="variant-unavailable" accessibilityRole="alert" style={[styles.notice, { color: colors.textStrong, backgroundColor: colors.primarySoft }]}>
            The option you selected is no longer available. Please choose another option.
          </Text>
        ) : null}

        {showVariants ? (
          <VariantSelector options={variantOptions} selectedId={activeVariant?.id ?? null} onSelect={setSelectedId} showPrices={!isEnquiryOnly} />
        ) : null}

        <PriceCard
          description={content.variantDescription}
          price={price}
          pricing={activeVariant?.pricing ?? null}
          isEnquiryOnly={isEnquiryOnly}
        />

        {content.included.length ? (
          <DetailsSection title="What's Included" icon="check-decagram-outline" collapsible={false}>
            <IncludedList items={content.included} />
          </DetailsSection>
        ) : null}

        {documents.length ? (
          <DetailsSection title="Required Documents" icon="file-document-multiple-outline" initiallyOpen={false}>
            <DocumentsList documents={documents} conditional={hasConditionalDocs} />
          </DetailsSection>
        ) : null}

        {content.howItWorks ? (
          <DetailsSection title="How It Works" icon="format-list-numbered" initiallyOpen={false}>
            <HowItWorksTimeline data={content.howItWorks} />
          </DetailsSection>
        ) : null}

        {content.important.length ? (
          <DetailsSection title="Important Information" icon="information-outline" tone="amber" initiallyOpen={false}>
            <InfoBlocks blocks={content.important} />
          </DetailsSection>
        ) : null}

        {content.faqs.length ? (
<<<<<<< HEAD
          <DetailsSection title="FAQs" icon="help-outline" badge={String(content.faqs.length)} collapsible={false}>
            {/* Keyed by variant: switching closes any open answer from the previous variant. */}
            <FaqAccordion key={activeVariant?.id ?? 'service'} faqs={content.faqs} />
=======
          <DetailsSection title="FAQs" icon="comment-question-outline" initiallyOpen={false}>
            <FaqAccordion faqs={content.faqs} />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
          </DetailsSection>
        ) : null}

        {/* Enquiry-only services keep the dedicated enquiry form; paid services book instead. */}
        {isEnquiryOnly && !insurance && serviceData.enquiry_fields.length ? (
          <View style={styles.enquiry} onLayout={event => { enquiryFormY.current = event.nativeEvent.layout.y; }}>
            <DynamicEnquiryForm
              title="Send an Enquiry"
              description="Share your details and our team will get back to you."
              fields={serviceData.enquiry_fields}
              values={formValues}
              onChange={(field, value) => setFormValues(prev => ({ ...prev, [field]: value }))}
              onSubmit={submitEnquiry}
              isSubmitting={submitting}
            />
          </View>
        ) : null}

        <SupportCard
          serviceId={currentServiceId}
          onHelp={() => navigation.navigate('HelpForm', {
            context: 'services',
            // The ticket form shows (and the ticket carries) the service being viewed.
            subject: {
              kind: 'service',
              id: currentServiceId,
              name: content.title,
              option: showVariants ? variantOptions.find(option => option.id === activeVariant?.id)?.label ?? null : null,
              category: categoryName,
              price: isEnquiryOnly ? null : price.price,
              enquiryOnly: isEnquiryOnly,
              image: heroUri ?? null,
            },
          })}
        />

        <YouMayNeedServicesCarousel excludeServiceId={currentServiceId} />
      </KeyboardAwareForm>

      <BookingBar
        price={price.price}
        rpPrice={activeRpPrice}
        isEnquiryOnly={isEnquiryOnly}
        bookable={!selectedVariantGone && (activeVariant?.pricing ? activeVariant.pricing.purchasable : true)}
        showAddToCart={!insurance}
        addingToCart={addingToCart}
        onAddToCart={handleAddToCart}
        onBook={handleBook}
        onEnquire={handleEnquire}
        bottomOffset={stickyCTA.bottomOffset}
        onLayout={stickyCTA.onCtaLayout}
      />
    </View>
    </ServiceThemeProvider>
  );
}

export default ServiceDescription;

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  centerText: { fontSize: 14, textAlign: 'center' },
  enquiry: { marginTop: 8 },
  notice: { marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, fontSize: 13, lineHeight: 18 },
});
