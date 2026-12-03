import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import ScreenHeader from '../constant/navbar/ScreenHeaderColor';
import BookingProgress from '../booking/BookingProgress';
import DynamicBookingForm from '../booking/DynamicBookingForm';
import ApplicantSection, { type SelfFallback } from '../booking/ApplicantSection';
import { useStickyBottomCTA } from '../../../../bottombar/hooks/useStickyBottomCTA';
import { useAuth } from '../../../common/auth/context/AuthContext';
import type { HomeStackParamList } from '../../navigation/type';
import {
  createBookingDetails,
  getBookingDetails,
  getBookingForm,
  getBookingSummary,
  ServiceApiError,
  updateBookingDetails,
} from '../../api/ServiceBookingAPI';
import { getBundleDetail } from '../../api/BundleAPI';
import type {
  ApplicantType,
  BookingAnswer,
  BookingAnswers,
  BookingDraft,
  BookingFormResponse,
  BookingStatus,
  SaveBookingDetailsBody,
} from '../../types/ServiceBookingTypes';
import {
  pruneHiddenAnswers,
  validateAnswers,
  validateSomeoneElse,
  type SomeoneElseInput,
} from '../../utils/bookingForm';
import {
  forgetBookingRefValue,
  getBookingRef,
  setBookingRef,
  type BookingLineKey,
} from '../../utils/bookingSession';
import { useServicesTheme } from '../../utils/useServicesTheme';

type RouteT = RouteProp<HomeStackParamList, 'BookingDetails'>;
type Nav = NativeStackNavigationProp<HomeStackParamList>;

/** One service to collect details for: a buy-now service, a cart line or a bundle item. */
export type BookingLine = {
  id: string;
  session: BookingLineKey;
  serviceId: number;
  variantId: number;
  serviceName: string;
  variantTitle: string | null;
  bookingRef: string | null;
  status: BookingStatus;
  applicantName: string | null;
};

const EMPTY_SOMEONE: SomeoneElseInput = { name: '', mobile: '', email: '', relationship: '' };
const EMPTY_SELF: SelfFallback = { name: '', mobile: '', email: '' };

export const bookingQueryKeys = {
  all: ['service-booking'] as const,
  lines: (userId: number | null | undefined, params: unknown) => ['service-booking', 'lines', userId ?? 0, params] as const,
  form: (userId: number | null | undefined, serviceId: number, variantId: number) =>
    ['service-booking', 'form', userId ?? 0, serviceId, variantId] as const,
  draft: (userId: number | null | undefined, ref: string | null) => ['service-booking', 'draft', userId ?? 0, ref ?? ''] as const,
};

const statusLabel: Record<BookingStatus, string> = { missing: 'Not started', invalid: 'Needs attention', complete: 'Completed' };

/** Builds the lines to collect details for, restoring saved references and statuses. */
async function loadLines(params: HomeStackParamList['BookingDetails'], userId: number | null | undefined): Promise<BookingLine[]> {
  if (params.mode === 'buy_now') {
    const session: BookingLineKey = { source: 'buy_now', serviceId: params.serviceId, variantId: params.variantId };
    const ref = getBookingRef(userId, session);
    let status: BookingStatus = 'missing';
    let applicantName: string | null = null;
    if (ref) {
      const summary = await getBookingSummary({ bookingRefs: [ref] }).catch(() => null);
      const item = summary?.items.find(entry => entry.booking_ref === ref);
      if (item) {
        status = item.status;
        applicantName = item.applicant?.name ?? null;
      }
    }
    return [{
      id: `bn-${params.serviceId}-${params.variantId}`,
      session,
      serviceId: params.serviceId,
      variantId: params.variantId,
      serviceName: params.title || 'Service',
      variantTitle: null,
      bookingRef: status === 'missing' ? null : ref,
      status,
      applicantName,
    }];
  }

  if (params.mode === 'cart') {
    // The server matches cart drafts by cart_item_id, so this survives app restarts.
    const summary = await getBookingSummary({ source: 'cart' });
    return summary.items
      .filter(item => item.cart_item_id)
      .map(item => {
        const session: BookingLineKey = { source: 'cart', cartItemId: Number(item.cart_item_id) };
        if (item.booking_ref) setBookingRef(userId, session, item.booking_ref);
        return {
          id: `ct-${item.cart_item_id}`,
          session,
          serviceId: item.service_id,
          variantId: item.variant_id,
          serviceName: item.service_name,
          variantTitle: null,
          bookingRef: item.booking_ref,
          status: item.status,
          applicantName: item.applicant?.name ?? null,
        };
      });
  }

  const detail = await getBundleDetail(params.bundleId);
  const selected = new Set(params.selectedItems.map(Number));
  const items = (detail?.items ?? []).filter(item => selected.has(Number(item.id)));
  const lines: BookingLine[] = items.map(item => {
    const session: BookingLineKey = { source: 'bundle', bundleId: params.bundleId, bundleItemId: Number(item.id) };
    return {
      id: `bd-${params.bundleId}-${item.id}`,
      session,
      serviceId: Number(item.service_id),
      variantId: Number(item.variant_id),
      serviceName: item.service_name || item.title || 'Service',
      variantTitle: item.variant_name && item.variant_name !== 'Default' ? item.variant_name : null,
      bookingRef: getBookingRef(userId, session),
      status: 'missing' as BookingStatus,
      applicantName: null,
    };
  });
  const refs = lines.map(line => line.bookingRef).filter((ref): ref is string => Boolean(ref));
  if (refs.length) {
    const summary = await getBookingSummary({ bookingRefs: refs }).catch(() => null);
    for (const line of lines) {
      const item = summary?.items.find(entry => entry.booking_ref && entry.booking_ref === line.bookingRef);
      if (item) {
        line.status = item.status;
        line.applicantName = item.applicant?.name ?? null;
      } else {
        line.bookingRef = null; // expired or consumed
      }
    }
  }
  return lines;
}

export default function BookingDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const params = route.params;
  const { colors } = useServicesTheme();
  const { user } = useAuth();
  const userId = user?.user_id;
  const queryClient = useQueryClient();
  const stickyCTA = useStickyBottomCTA();

  const linesQuery = useQuery({
    queryKey: bookingQueryKeys.lines(userId, params),
    queryFn: () => loadLines(params, userId),
    enabled: Boolean(userId),
    staleTime: 0,
    gcTime: 5 * 60 * 1000,
  });
  const [lines, setLines] = useState<BookingLine[]>([]);
  useEffect(() => {
    if (linesQuery.data) setLines(linesQuery.data);
  }, [linesQuery.data]);

  // Single line → open its form directly. Several → show the list first.
  const [editingId, setEditingId] = useState<string | null>(params.editLineId ?? null);
  const single = lines.length === 1;
  const editingLine = useMemo(
    () => (single ? lines[0] : lines.find(line => line.id === editingId)) ?? null,
    [editingId, lines, single],
  );

  const completed = lines.filter(line => line.status === 'complete').length;
  const allComplete = lines.length > 0 && completed === lines.length;

  const goToReview = useCallback((current: BookingLine[]) => {
    const refs = current.map(line => line.bookingRef).filter((ref): ref is string => Boolean(ref));
    if (params.mode === 'buy_now') {
      navigation.navigate('ServiceCheckoutScreen', {
        mode: 'buy_now',
        service_id: params.serviceId,
        variant_id: params.variantId,
        booking_ref: refs[0],
      });
    } else if (params.mode === 'cart') {
      navigation.navigate('ServiceCheckoutScreen', { mode: 'cart' });
    } else {
      navigation.navigate('ServiceCheckoutScreen', {
        mode: 'buy_now',
        bundle_id: params.bundleId,
        selected_items: params.selectedItems,
        booking_refs: refs,
      });
    }
  }, [navigation, params]);

  const linesRef = useRef(lines);
  linesRef.current = lines;

  const onLineSaved = useCallback((lineId: string, draft: BookingDraft) => {
    const next = linesRef.current.map(line => (line.id === lineId
      ? { ...line, bookingRef: draft.booking_ref, status: draft.status, applicantName: draft.applicant?.name ?? null }
      : line));
    setLines(next);
    queryClient.invalidateQueries({ queryKey: ['service-checkout'] }).catch(() => undefined);
    if (draft.status !== 'complete') return;
    const nextOpen = next.find(line => line.status !== 'complete');
    if (nextOpen) {
      if (next.length > 1) setEditingId(nextOpen.id);
      return;
    }
    if (next.length > 1) setEditingId(null);
    goToReview(next);
  }, [goToReview, queryClient]);

  // Android back from a line's form returns to the list instead of leaving the journey.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!single && editingId) {
        setEditingId(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [editingId, single]));

  const onBack = () => {
    if (!single && editingId) setEditingId(null);
    else navigation.goBack();
  };

  const header = (
    <>
      <ScreenHeader title="Booking Details" onBackPress={onBack} compact />
      <BookingProgress step={1} />
    </>
  );

  if (!userId || linesQuery.isLoading) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {header}
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      </View>
    );
  }

  if (linesQuery.isError || !lines.length) {
    const message = linesQuery.error instanceof ServiceApiError ? linesQuery.error.message : null;
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {header}
        <View style={styles.center}>
          <Text style={[styles.centerText, { color: colors.muted }]}>
            {linesQuery.isError
              ? message || "We couldn't load your booking. Check your connection and try again."
              : 'There are no services to book here.'}
          </Text>
          {linesQuery.isError ? (
            <TouchableOpacity style={[styles.retry, { backgroundColor: colors.primary }]} onPress={() => linesQuery.refetch()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  }

  if (editingLine) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {header}
        {!single ? (
          <Text style={[styles.counter, { color: colors.muted }]}>
            Service {lines.findIndex(line => line.id === editingLine.id) + 1} of {lines.length}
          </Text>
        ) : null}
        <BookingLineEditor
          key={editingLine.id}
          line={editingLine}
          params={params}
          userId={userId}
          stickyCTA={stickyCTA}
          onSaved={draft => onLineSaved(editingLine.id, draft)}
          onEnquiryOnly={() => navigation.navigate('ServiceDescription', { serviceId: editingLine.serviceId })}
        />
      </View>
    );
  }

  // Multi-service overview.
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {header}
      <KeyboardAwareScrollView contentContainerStyle={[styles.content, { paddingBottom: stickyCTA.scrollContentPaddingBottom + 24 }]}>
        <Text style={[styles.overviewTitle, { color: colors.text }]}>
          Booking Details — {completed} of {lines.length} services
        </Text>
        <Text style={[styles.overviewSub, { color: colors.muted }]}>
          Add who each service is for and answer a few questions. Each service can be for a different person.
        </Text>
        {lines.map(line => {
          const tone = line.status === 'complete' ? colors.success : line.status === 'invalid' ? '#D97706' : colors.subtle;
          return (
            <TouchableOpacity
              key={line.id}
              onPress={() => setEditingId(line.id)}
              style={[styles.lineCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              accessibilityRole="button"
              accessibilityLabel={`${line.serviceName}, ${statusLabel[line.status]}`}
            >
              <View style={styles.lineBody}>
                <Text style={[styles.lineTitle, { color: colors.text }]} numberOfLines={2}>{line.serviceName}</Text>
                {line.variantTitle ? <Text style={[styles.lineSub, { color: colors.muted }]}>{line.variantTitle}</Text> : null}
                {line.applicantName ? (
                  <Text style={[styles.lineSub, { color: colors.muted }]}>For {line.applicantName}</Text>
                ) : null}
                <View style={styles.statusRow}>
                  <MaterialIcons
                    name={line.status === 'complete' ? 'check-circle' : line.status === 'invalid' ? 'error-outline' : 'radio-button-unchecked'}
                    size={16}
                    color={tone}
                  />
                  <Text style={[styles.statusText, { color: tone }]}>{statusLabel[line.status]}</Text>
                </View>
              </View>
              <Text style={[styles.lineAction, { color: colors.primary }]}>
                {line.status === 'missing' ? 'Add Details' : 'Edit Details'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </KeyboardAwareScrollView>
      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: 16 + stickyCTA.bottomOffset }]} onLayout={stickyCTA.onCtaLayout}>
        <TouchableOpacity
          disabled={!allComplete}
          onPress={() => goToReview(lines)}
          style={[styles.cta, { backgroundColor: colors.primary }, !allComplete && styles.ctaDisabled]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !allComplete }}
        >
          <Text style={styles.ctaText}>
            {allComplete ? 'Continue to Review & Pay' : `Complete ${lines.length - completed} more`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

type EditorProps = {
  line: BookingLine;
  params: HomeStackParamList['BookingDetails'];
  userId: number;
  stickyCTA: ReturnType<typeof useStickyBottomCTA>;
  onSaved: (draft: BookingDraft) => void;
  onEnquiryOnly: () => void;
};

/** Form for one line: applicant + the published fields for its variant. */
function BookingLineEditor({ line, params, userId, stickyCTA, onSaved, onEnquiryOnly }: EditorProps) {
  const { colors } = useServicesTheme();
  const scrollRef = useRef<KeyboardAwareScrollView>(null);
  const fieldY = useRef<Record<string, number>>({});
  const formY = useRef(0);
  const applicantY = useRef(0);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const formQuery = useQuery({
    queryKey: bookingQueryKeys.form(userId, line.serviceId, line.variantId),
    queryFn: () => getBookingForm(line.serviceId, line.variantId),
    staleTime: 60 * 1000,
    retry: (count, error) => !(error instanceof ServiceApiError && error.status >= 400 && error.status < 500) && count < 1,
  });
  const draftQuery = useQuery({
    queryKey: bookingQueryKeys.draft(userId, line.bookingRef),
    queryFn: () => getBookingDetails(line.bookingRef as string),
    enabled: Boolean(line.bookingRef),
    staleTime: 0,
    retry: false,
  });

  const form = formQuery.data;
  const [applicantType, setApplicantType] = useState<ApplicantType>('self');
  const [someoneElse, setSomeoneElse] = useState<SomeoneElseInput>(EMPTY_SOMEONE);
  const [selfFallback, setSelfFallback] = useState<SelfFallback>(EMPTY_SELF);
  const [answers, setAnswers] = useState<BookingAnswers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ref, setRef] = useState<string | null>(line.bookingRef);
  const [hydrated, setHydrated] = useState(false);

  // Expired or foreign draft: start a fresh one with the current published form.
  useEffect(() => {
    if (draftQuery.isError) {
      if (line.bookingRef) forgetBookingRefValue(line.bookingRef);
      setRef(null);
      setNotice('Your saved details for this service expired. Please enter them again.');
    }
  }, [draftQuery.isError, line.bookingRef]);

  // Hydrate once: saved draft first, otherwise the server's prefill for this customer.
  useEffect(() => {
    if (hydrated || !form) return;
    if (line.bookingRef && draftQuery.isLoading) return;
    const draft = draftQuery.data;
    if (draft) {
      setApplicantType(draft.applicant?.applicant_type ?? 'self');
      if (draft.applicant?.applicant_type === 'someone_else') {
        setSomeoneElse({
          name: draft.applicant.name ?? '',
          mobile: draft.applicant.mobile ?? '',
          email: draft.applicant.email ?? '',
          relationship: draft.applicant.relationship ?? '',
        });
      }
      setAnswers({ ...form.prefill, ...draft.answers });
      setErrors(draft.status === 'invalid' ? draft.errors ?? {} : {});
    } else {
      setAnswers({ ...form.prefill });
    }
    setHydrated(true);
  }, [draftQuery.data, draftQuery.isLoading, form, hydrated, line.bookingRef]);

  const options = useMemo<ApplicantType[]>(() => {
    if (!form) return ['self'];
    const allowed = form.applicant.options.filter(option => option === 'self' || form.settings.allow_someone_else);
    return allowed.length ? allowed : ['self'];
  }, [form]);

  const onApplicantTypeChange = (type: ApplicantType) => {
    if (type === applicantType) return;
    // Never carry one person's details into another applicant's form.
    setSomeoneElse(EMPTY_SOMEONE);
    setSelfFallback(EMPTY_SELF);
    setErrors(current => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith('applicant'))));
    setApplicantType(type);
  };

  const onAnswerChange = useCallback((key: string, value: BookingAnswer) => {
    setAnswers(current => ({ ...current, [key]: value }));
    setErrors(current => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);

  const scrollToFirstError = (nextErrors: Record<string, string>, f: BookingFormResponse) => {
    const keys = Object.keys(nextErrors);
    if (!keys.length) return;
    if (keys.some(key => key.startsWith('applicant'))) {
      scrollRef.current?.scrollToPosition(0, Math.max(applicantY.current - 12, 0), true);
      return;
    }
    const first = f.fields.find(field => keys.includes(field.key));
    if (first && fieldY.current[first.key] !== undefined) {
      scrollRef.current?.scrollToPosition(0, Math.max(formY.current + fieldY.current[first.key] - 12, 0), true);
    }
  };

  const buildBody = (f: BookingFormResponse): SaveBookingDetailsBody => {
    const base: SaveBookingDetailsBody = {
      source: line.session.source,
      service_id: line.serviceId,
      variant_id: line.variantId,
      applicant_type: applicantType,
      // Hidden fields never leave the device as active answers.
      answers: validateAnswers(f.fields, pruneHiddenAnswers(f.fields, answers)).answers,
    };
    if (line.session.source === 'cart') base.cart_item_id = line.session.cartItemId;
    if (line.session.source === 'bundle') {
      base.bundle_id = line.session.bundleId;
      base.bundle_item_id = line.session.bundleItemId;
    }
    if (applicantType === 'someone_else') {
      base.applicant = {
        name: someoneElse.name.trim(),
        mobile: someoneElse.mobile.trim(),
        relationship: someoneElse.relationship,
        ...(someoneElse.email.trim() ? { email: someoneElse.email.trim() } : {}),
      };
    } else if (selfFallback.name || selfFallback.mobile || selfFallback.email) {
      // Only fills what the account lacks; the server keeps profile values.
      base.applicant = {
        name: (form?.applicant.self.name || selfFallback.name).trim(),
        mobile: (form?.applicant.self.mobile || selfFallback.mobile).trim(),
        relationship: '',
        ...(selfFallback.email.trim() ? { email: selfFallback.email.trim() } : {}),
      };
    }
    return base;
  };

  const onSave = async () => {
    if (!form || saving.current) return;
    // Client check first (instant), then the server decides.
    const answerCheck = validateAnswers(form.fields, answers);
    const applicantErrors = applicantType === 'someone_else'
      ? validateSomeoneElse(someoneElse, form.applicant.relationships)
      : {
          ...(!form.applicant.self.name && selfFallback.name.trim().length < 2 ? { 'applicant.name': 'Enter your full name.' } : {}),
          ...(!form.applicant.self.mobile && !/^[6-9]\d{9}$/.test(selfFallback.mobile.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, ''))
            ? { 'applicant.mobile': 'Enter a valid 10-digit mobile number.' }
            : {}),
        };
    const clientErrors = { ...applicantErrors, ...answerCheck.errors };
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      scrollToFirstError(clientErrors, form);
      return;
    }

    saving.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const body = buildBody(form);
      let draft: BookingDraft;
      try {
        draft = ref ? await updateBookingDetails(ref, body) : await createBookingDetails(body);
      } catch (error) {
        // The draft expired between load and save: create a new one instead.
        if (ref && error instanceof ServiceApiError && error.status === 404) {
          forgetBookingRefValue(ref);
          draft = await createBookingDetails(body);
        } else {
          throw error;
        }
      }
      setRef(draft.booking_ref);
      setBookingRef(userId, line.session, draft.booking_ref);
      if (draft.status !== 'complete') {
        const serverErrors = draft.errors ?? {};
        setErrors(serverErrors);
        scrollToFirstError(serverErrors, form);
        setNotice(Object.keys(serverErrors).length ? 'Some details need attention.' : null);
      } else {
        setErrors({});
      }
      onSaved(draft);
    } catch (error) {
      const e = error instanceof ServiceApiError ? error : null;
      if (e?.code === 'SERVICE_ENQUIRY_ONLY') {
        setNotice('This service is now available by enquiry only.');
      } else if (e?.code === 'BOOKING_VARIANT_CHANGED') {
        setNotice('This service option changed. Review the details below and save again.');
        formQuery.refetch().catch(() => undefined);
      } else {
        setNotice(e?.message || "We couldn't save your details. Check your connection and try again.");
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  if (formQuery.isLoading || (line.bookingRef && draftQuery.isLoading && !draftQuery.isError) || (form && !hydrated)) {
    return <ActivityIndicator style={styles.loader} color={colors.primary} />;
  }

  if (formQuery.isError || !form) {
    const e = formQuery.error instanceof ServiceApiError ? formQuery.error : null;
    const enquiry = e?.code === 'SERVICE_ENQUIRY_ONLY';
    return (
      <View style={styles.center}>
        <Text style={[styles.centerText, { color: colors.muted }]}>
          {enquiry
            ? 'This service is available by enquiry only, so it cannot be booked and paid for here.'
            : e?.status === 404
              ? 'This service option is no longer available.'
              : "We couldn't load the booking form. Check your connection and try again."}
        </Text>
        <TouchableOpacity
          style={[styles.retry, { backgroundColor: colors.primary }]}
          onPress={() => (enquiry ? onEnquiryOnly() : formQuery.refetch())}
        >
          <Text style={styles.retryText}>{enquiry ? 'Send an Enquiry' : 'Retry'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const docs = form.documents_preview || [];
  const isLast = params.mode === 'buy_now';

  return (
    <>
      <KeyboardAwareScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        extraScrollHeight={24}
        contentContainerStyle={[styles.content, { paddingBottom: stickyCTA.scrollContentPaddingBottom + 24 }]}
      >
        <View style={[styles.serviceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.serviceName, { color: colors.text }]}>{form.service_name || line.serviceName}</Text>
          {form.variant_title ? <Text style={[styles.variant, { color: colors.primary }]}>{form.variant_title}</Text> : null}
        </View>

        {notice ? (
          <View style={styles.notice}>
            <MaterialIcons name="info-outline" size={18} color="#92400E" />
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <ApplicantSection
          options={options}
          relationships={form.applicant.relationships}
          self={form.applicant.self}
          applicantType={applicantType}
          onApplicantTypeChange={onApplicantTypeChange}
          someoneElse={someoneElse}
          onSomeoneElseChange={setSomeoneElse}
          selfFallback={selfFallback}
          onSelfFallbackChange={setSelfFallback}
          errors={errors}
          disabled={busy}
          onLayout={event => { applicantY.current = event.nativeEvent.layout.y; }}
        />

        {form.fields.length ? (
          <View
            style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onLayout={event => { formY.current = event.nativeEvent.layout.y; }}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Service details</Text>
            <DynamicBookingForm
              fields={form.fields}
              answers={answers}
              errors={errors}
              onChange={onAnswerChange}
              onFieldLayout={(key, y) => { fieldY.current[key] = y; }}
              disabled={busy}
            />
          </View>
        ) : null}

        {docs.length ? (
          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Documents after payment</Text>
            <Text style={[styles.docsNote, { color: colors.muted }]}>
              You'll upload these after booking. Nothing is needed now.
            </Text>
            {docs.map(doc => (
              <View key={doc.document_key} style={styles.docRow}>
                <MaterialIcons name="description" size={16} color={colors.muted} />
                <Text style={[styles.docText, { color: colors.text }]}>{doc.document_name}</Text>
                <Text style={[styles.docTag, { color: doc.requirement === 'mandatory' ? colors.primary : colors.muted }]}>
                  {doc.requirement === 'mandatory' ? 'Required' : doc.requirement === 'optional' ? 'Optional' : 'If applicable'}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: 16 + stickyCTA.bottomOffset }]} onLayout={stickyCTA.onCtaLayout}>
        <TouchableOpacity
          disabled={busy}
          onPress={onSave}
          style={[styles.cta, { backgroundColor: colors.primary }, busy && styles.ctaDisabled]}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
        >
          {busy ? <ActivityIndicator color="#FFFFFF" /> : (
            <Text style={styles.ctaText}>{isLast ? 'Save & Continue' : 'Save Details'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loader: { marginTop: 48 },
  content: { padding: 16, gap: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  centerText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retry: { marginTop: 16, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  counter: { fontSize: 12.5, fontWeight: '600', paddingHorizontal: 16, paddingTop: 10 },
  serviceCard: { borderRadius: 16, borderWidth: 1, padding: 16 },
  serviceName: { fontSize: 17, fontWeight: '700' },
  variant: { marginTop: 4, fontSize: 13.5, fontWeight: '600' },
  notice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 12,
  },
  noticeText: { flex: 1, fontSize: 13, color: '#92400E', lineHeight: 18 },
  formCard: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  docsNote: { marginTop: 4, fontSize: 12.5 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  docText: { flex: 1, fontSize: 13.5 },
  docTag: { fontSize: 12, fontWeight: '600' },
  overviewTitle: { fontSize: 17, fontWeight: '700' },
  overviewSub: { fontSize: 13, lineHeight: 18 },
  lineCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  lineBody: { flex: 1 },
  lineTitle: { fontSize: 15, fontWeight: '700' },
  lineSub: { marginTop: 3, fontSize: 12.5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  statusText: { fontSize: 12.5, fontWeight: '600' },
  lineAction: { fontSize: 13.5, fontWeight: '700' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  cta: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ctaDisabled: { opacity: 0.5 },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
