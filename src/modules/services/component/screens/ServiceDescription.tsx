import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import ScreenHeader from '../constant/navbar/ScreenHeaderColor';
import ServiceDetailSkeleton from '../constant/ServiceDetailSkeleton';
import DynamicEnquiryForm from '../constant/DynamicEnquiryForm';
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
  DETAILS_MARGIN,
  type VariantOption,
} from '../details/ServiceDetailsParts';
import { createServiceEnquiry } from '../../api/ServiceAPI';
import { getBookingForm } from '../../api/ServiceBookingAPI';
import { addServiceToCart } from '../../api/CartAPI';
import { fetchUserInfo } from '../../../common/auth/api/AuthAPI';
import { useAuth } from '../../../common/auth/context/AuthContext';
import { useServiceDetails } from '../../hooks/useServiceDetails';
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
  const stickyCTA = useStickyBottomCTA();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuth();
  const serviceId = Number(route?.params?.serviceId ?? 0);
  const scrollRef = useRef<ScrollView>(null);
  const enquiryFormY = useRef(0);
  const lastTap = useRef(0);
  const { data: serviceData, loading, error } = useServiceDetails(serviceId, route?.params?.serviceData);

  const [submitting, setSubmitting] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  // Preselect the variant the customer came from (banner, Quick Pick, search…).
  useEffect(() => {
    if (!serviceData?.variants?.length) return;
    const wanted = serviceData.variants.find(v => v.id === route.params.variantId);
    setSelectedId((wanted ?? serviceData.variants[0]).id);
  }, [serviceData, route.params.variantId]);

  const activeVariant: NormalizedVariant | null = useMemo(
    () => serviceData?.variants.find(v => v.id === selectedId) ?? serviceData?.variants?.[0] ?? null,
    [selectedId, serviceData],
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
    () => resolveDocuments(bookingFormQuery.data?.documents_preview, serviceData?.documents ?? []),
    [bookingFormQuery.data, serviceData?.documents],
  );
  const hasConditionalDocs = documents.some(doc => doc.requirement === 'conditional');

  const variantOptions = useMemo<VariantOption[]>(
    () => (serviceData?.variants ?? []).map(v => ({ id: v.id, ...variantLabel(v), price: variantPrice(v).price, pricing: v.pricing })),
    [serviceData],
  );
  const price = useMemo(() => (activeVariant ? variantPrice(activeVariant) : { price: null, regular: null }), [activeVariant]);
  const selectedLabel = activeVariant ? variantLabel(activeVariant).label : null;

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
    scrollRef.current?.scrollTo({ y: Math.max(enquiryFormY.current - 12, 0), animated: true });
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

  if (loading) return <ServiceDetailSkeleton />;

  if (error || !serviceData || !content) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {header}
        <View style={styles.center}>
          <Text style={[styles.centerText, { color: colors.muted }]}>{error ?? 'This service is unavailable right now.'}</Text>
        </View>
      </View>
    );
  }

  const heroUri = serviceData.service?.service_image ? getServiceImageUrl(serviceData.service.service_image, 'large') : undefined;
  const showVariants = variantOptions.length > 1;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {header}
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: stickyCTA.scrollContentPaddingBottom + 96 }}
      >
        <DetailsHero uri={heroUri} />

        {/* Title and one overview, shown once. */}
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{content.title}</Text>
          {content.overview ? <Text style={[styles.overview, { color: colors.muted }]}>{content.overview}</Text> : null}
          {content.rating ? (
            <View style={styles.ratingRow}>
              <MaterialIcons name="star" size={16} color="#F5A524" />
              <Text style={[styles.ratingText, { color: colors.text }]}>{content.rating.value.toFixed(1)}</Text>
              <Text style={[styles.ratingCount, { color: colors.muted }]}>
                ({content.rating.count} review{content.rating.count === 1 ? '' : 's'})
              </Text>
            </View>
          ) : null}
        </View>

        {showVariants ? (
          <VariantSelector options={variantOptions} selectedId={activeVariant?.id ?? null} onSelect={setSelectedId} showPrices={!isEnquiryOnly} />
        ) : null}

        <PriceCard
          variantName={showVariants ? selectedLabel : null}
          description={content.variantDescription}
          price={price}
          pricing={activeVariant?.pricing ?? null}
          processingTime={content.processingTime}
          isEnquiryOnly={isEnquiryOnly}
        />

        {content.included.length ? (
          <DetailsSection title="What's Included" collapsible={false}>
            <IncludedList items={content.included} />
          </DetailsSection>
        ) : null}

        {documents.length ? (
          <DetailsSection title="Required Documents" badge={String(documents.length)} initiallyOpen={false}>
            <DocumentsList documents={documents} conditional={hasConditionalDocs} />
          </DetailsSection>
        ) : null}

        {content.howItWorks ? (
          <DetailsSection title="How It Works" initiallyOpen={false}>
            <HowItWorksTimeline data={content.howItWorks} />
          </DetailsSection>
        ) : null}

        {content.important.length ? (
          <DetailsSection title="Important Information" initiallyOpen={false}>
            <InfoBlocks blocks={content.important} />
          </DetailsSection>
        ) : null}

        {content.faqs.length ? (
          <DetailsSection title="FAQs" collapsible={false}>
            <FaqAccordion faqs={content.faqs} />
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

        <SupportCard serviceId={currentServiceId} onHelp={() => navigation.navigate('HelpForm', { context: 'services' })} />

        <YouMayNeedServicesCarousel excludeServiceId={currentServiceId} />
      </ScrollView>

      <BookingBar
        price={price.price}
        rpPrice={activeRpPrice}
        isEnquiryOnly={isEnquiryOnly}
        bookable={activeVariant?.pricing ? activeVariant.pricing.purchasable : true}
        showAddToCart={!insurance}
        addingToCart={addingToCart}
        onAddToCart={handleAddToCart}
        onBook={handleBook}
        onEnquire={handleEnquire}
        bottomOffset={stickyCTA.bottomOffset}
        onLayout={stickyCTA.onCtaLayout}
      />
    </View>
  );
}

export default ServiceDescription;

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  centerText: { fontSize: 14, textAlign: 'center' },
  titleBlock: { marginHorizontal: DETAILS_MARGIN, marginTop: 16 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.2 },
  overview: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  ratingText: { fontSize: 13.5, fontWeight: '700' },
  ratingCount: { fontSize: 13 },
  enquiry: { marginTop: 8 },
});
