import { createCareStyles, isFinalStatus, lightPalette } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { ActivityIndicator, Clipboard, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
<<<<<<< HEAD
import type { HomeStackParamList } from '../../../services/navigation/type';
import { getCustomerEnquiry, getCleaningRestorationError, type CustomerEnquiryDetail } from '../api/cleaningRestorationAPI';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import { ENQUIRY_REFRESH_MS, EnquiryStatus, formatEnquiryDate } from './CleaningRestorationEnquiriesScreen';
import { useServiceAutoRefresh } from '../../../services/hooks/useServiceAutoRefresh';
=======
import type { CleaningRestorationParamList } from '../navigation';
import { getCustomerEnquiry, getCleaningRestorationError, type CustomerEnquiryDetail } from '../api/cleaningRestorationAPI';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import { ENQUIRY_REFRESH_MS, EnquiryStatus, formatEnquiryDate } from './CleaningRestorationEnquiriesScreen';
import { useScreenAutoRefresh } from '../../../common/hooks/useScreenAutoRefresh';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import CleaningRestorationArtwork, { artworkBackgroundFor } from '../components/CleaningRestorationArtwork';
import ServiceArtwork from '../components/ServiceArtwork';
import { Page, useCommonStyles } from '../components/CleaningRestorationShared';
import { enquiryStages, type EnquiryStage } from '../utils/cleaningRestorationPresentation';
import { PricingBreakdown, estimateRows } from '../components/CleaningRestorationPricing';
import { estimateHeadline, formatRupees } from '../utils/cleaningRestorationPricing';
import { canShowPayNow, isBillPaid, isEnquiryPaid } from '../utils/cleaningRestorationPayment';

<<<<<<< HEAD
type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationEnquiryDetail'>;
=======
type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationEnquiryDetail'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
type Stage = EnquiryStage;

function answerValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value ?? '');
}

export default function CleaningRestorationEnquiryDetailScreen({ navigation, route }: Props) {
  const { styles, CARE, visualColors } = useStyles();
  const { styles: common } = useCommonStyles();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 720);
  const [copied, setCopied] = React.useState(false);
  const query = useQuery({
    queryKey: ['cleaning-restoration', 'enquiry', route.params.enquiryId],
    queryFn: () => getCustomerEnquiry(route.params.enquiryId),
    retry: false,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  // Keep the status current while the screen is open. Closed and cancelled
  // enquiries no longer change, so they only refresh on focus or foreground.
  const isFinal = isFinalStatus(query.data?.status);
<<<<<<< HEAD
  useServiceAutoRefresh(() => query.refetch(), {
=======
  useScreenAutoRefresh(() => query.refetch(), {
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    intervalMs: isFinal ? null : ENQUIRY_REFRESH_MS,
    enabled: !query.isLoading,
  });
  const [pulling, setPulling] = React.useState(false);
  const pullToRefresh = async () => {
    setPulling(true);
    try { await query.refetch(); } finally { setPulling(false); }
  };
  const error = query.error ? getCleaningRestorationError(query.error) : undefined;
  const notFound = error?.status === 404;
  const copyReference = (reference: string) => {
    Clipboard.setString(reference);
    setCopied(true);
  };

  const detailRow = (icon: string, text: string, key?: string) => (
    <View key={key} style={styles.detailRow}>
      <View style={styles.detailIcon}><MaterialCommunityIcons name={icon} size={18} color={CARE.text} /></View>
      <Text style={styles.detailText}>{text}</Text>
    </View>
  );

  const renderSummary = (data: CustomerEnquiryDetail) => {
    const first = data.items[0];
    const kind = serviceKindOf(data.serviceTypeName);
    const category = { code: '', name: first?.categoryName || '' };
    return (
      <View style={[styles.summary, { backgroundColor: artworkBackgroundFor(category, kind) }]}>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryTitle} numberOfLines={2}>{first?.itemName || 'Care request'}</Text>
          <View style={styles.referenceRow}>
            <Text style={styles.reference} selectable>{data.enquiryNo}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={copied ? 'Reference copied' : 'Copy reference'}
              hitSlop={10}
              onPress={() => copyReference(data.enquiryNo)}
              style={styles.copyButton}
            >
              <MaterialCommunityIcons name={copied ? 'check' : 'content-copy'} size={20} color={lightPalette.ink} />
            </TouchableOpacity>
          </View>
          <Text style={styles.summaryDate}>{formatEnquiryDate(data.createdAt)}</Text>
          <View style={styles.statusRow}><EnquiryStatus status={data.status} statusLabel={data.statusLabel} /></View>
        </View>
        <ServiceArtwork category={category} serviceType={kind} width={contentWidth * 0.34} height={130} fallbackIcon="shimmer" />
      </View>
    );
  };

  const renderProgress = (data: CustomerEnquiryDetail) => {
    const log = data.activity?.length ? data.activity : data.history;
    const stages: (Stage & { description?: string; date?: string; key: string })[] = log?.length
      ? log.map((entry, index) => ({
          key: entry.id || `${entry.status || entry.title}-${index}`,
          title: entry.title || entry.status || 'Update',
          description: entry.description,
          date: entry.createdAt,
          state: index === 0 ? 'current' : 'done',
        }))
      : enquiryStages(data.status, data.statusLabel).map(stage => ({ ...stage, key: stage.title }));
    return (
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>Enquiry progress</Text>
        {stages.map((stage, index) => (
          <View key={stage.key} style={styles.stage} accessibilityLabel={`${stage.title}, ${stage.state === 'done' ? 'done' : stage.state === 'current' ? 'in progress' : 'not yet'}`}>
            <View style={styles.stageRail}>
              <View style={[
                styles.stageDot,
                stage.state === 'done' && (stage.tone === 'error' ? styles.stageDotError : styles.stageDotDone),
                stage.state === 'current' && styles.stageDotCurrent,
              ]}>
                {stage.state === 'done' && <MaterialCommunityIcons name={stage.tone === 'error' ? 'close' : 'check-bold'} size={13} color={stage.tone === 'error' ? '#FFFFFF' : lightPalette.ink} />}
                {stage.state === 'current' && <View style={styles.stageCurrentInner} />}
              </View>
              {index < stages.length - 1 && <View style={[styles.stageLine, stage.state === 'done' && styles.stageLineDone]} />}
            </View>
            <View style={styles.stageCopy}>
              <Text style={[styles.stageTitle, stage.state === 'upcoming' && styles.stageTitleUpcoming, stage.state === 'current' && styles.stageTitleCurrent]}>{stage.title}</Text>
              {!!stage.description && <Text style={common.muted}>{stage.description}</Text>}
              {!!stage.date && <Text style={styles.stageDate}>{formatEnquiryDate(stage.date)}</Text>}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderService = (data: CustomerEnquiryDetail) => {
    const kind = serviceKindOf(data.serviceTypeName);
    const multiple = data.items.length > 1;
    return (
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>Service details</Text>
        {!!data.serviceTypeName && detailRow(kind === 'restoration' ? 'hammer-wrench' : 'spray-bottle', data.serviceTypeName)}
        {data.items.map((item, index) => (
          <View key={item.id || `${item.itemName}-${index}`} style={[multiple && styles.itemBlock, multiple && index === 0 && styles.itemBlockFirst]}>
            {multiple && (
              <View style={styles.itemHeading}>
                <CleaningRestorationArtwork item={{ code: '', name: item.categoryName }} serviceKind={kind} size={48} />
                <View style={styles.itemCopy}>
                  <Text style={styles.itemName}>{item.itemName}</Text>
                  <Text style={common.muted}>{item.categoryName}</Text>
                </View>
              </View>
            )}
            {!multiple && !!item.categoryName && detailRow('tag-outline', item.categoryName)}
            {Object.entries(item.answers || {}).map(([key, answer]) => {
              const label = answer.valueLabels?.length ? answer.valueLabels.join(', ') : answerValue(answer.value);
              return label ? detailRow('shimmer', `${answer.label}: ${label}`, key) : null;
            })}
            {detailRow('layers-outline', `Quantity: ${item.quantity}`)}
            {!!item.notes && detailRow('note-text-outline', item.notes)}
            {!!item.photos?.length && (
              <View style={styles.photos}>
                {item.photos.map((photo, photoIndex) => (
                  <Image
                    key={`${photo.url}-${photoIndex}`}
                    source={{ uri: photo.url }}
                    accessibilityLabel={`Enquiry item photo ${photoIndex + 1}`}
                    style={styles.photo}
                  />
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
    );
  };

  /** The estimate saved at submission. Later price changes never alter it. */
  const renderPricing = (data: CustomerEnquiryDetail) => {
    const summary = data.pricingSummary;
    const headline = summary ? estimateHeadline(summary, data.items.map(item => item.pricingSnapshot ?? {})) : undefined;
    return (
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>Price estimate</Text>
        {summary ? (
          <>
            {!!headline?.amount && (
              <View style={styles.estimateHead}>
                <Text style={styles.estimateTitle}>{headline.title}</Text>
                <Text style={styles.estimateAmount}>{headline.amount}</Text>
              </View>
            )}
            <PricingBreakdown
              rows={estimateRows(summary, data.items.map(item => item.pricingSnapshot), data.items.map(item => item.itemName || item.categoryName))}
              notes={summary.completenessNotes}
              disclaimer="Saved when you submitted. Our team confirms the final quote. No reward coins have been deducted."
            />
          </>
        ) : (
          <Text style={common.muted}>{data.pricingDisplayText || 'Price on enquiry'}. Our team will share a quote.</Text>
        )}
      </View>
    );
  };

  const renderPayment = (data: CustomerEnquiryDetail) => {
    const bill = data.finalBill;
    const openPayment = () => navigation.navigate('CleaningRestorationPayment', { enquiryId: String(data.id || route.params.enquiryId) });
    if (isEnquiryPaid(data) || isBillPaid(bill)) {
      return (
        <Pressable accessibilityRole="button" accessibilityLabel="Payment received. View receipt" onPress={openPayment} style={({ pressed }) => [styles.payCard, styles.paidCard, pressed && styles.pressed]}>
          <View style={[styles.payIcon, styles.paidIcon]}><MaterialCommunityIcons name="check-decagram" size={22} color="#FFFFFF" /></View>
          <View style={styles.payCopy}>
            <Text style={styles.payTitle}>Payment received</Text>
            <Text style={styles.payText}>{bill?.payment ? `${formatRupees(bill.payment.payableAmount)} paid${bill.payment.coinsUsed ? ` + ${bill.payment.coinsUsed} coins` : ''}` : 'Thank you for your payment'}</Text>
          </View>
          <Text style={styles.payLink}>Receipt</Text>
        </Pressable>
      );
    }
    // Pay Now only for a saved bill the server says is open for payment, never from the status alone.
    if (!bill || !canShowPayNow(data)) return null;
    const amount = bill?.payableWithMaxCoins ?? bill?.totalAmount;
    return (
      <View style={[styles.payCard, styles.dueCard]}>
<<<<<<< HEAD
        <View style={styles.payIcon}><MaterialCommunityIcons name="receipt-text-check-outline" size={22} color="#111111" /></View>
=======
        <View style={styles.payIcon}><MaterialCommunityIcons name="file-check-outline" size={22} color="#111111" /></View>
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        <View style={styles.payCopy}>
          <Text style={styles.payTitle}>Service complete</Text>
          <Text style={styles.payText}>{typeof bill?.totalAmount === 'number' ? `Final bill ${formatRupees(bill.totalAmount)}${amount !== undefined && amount < bill.totalAmount ? ` · pay ${formatRupees(amount)} with coins` : ''}` : 'Your final bill is ready'}</Text>
        </View>
        <Pressable testID="open-payment" accessibilityRole="button" accessibilityLabel="Pay now" onPress={openPayment} style={({ pressed }) => [styles.payButton, pressed && styles.pressed]}>
          <Text style={styles.payButtonText}>Pay now</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <Page title="Enquiry details" back={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={[common.body, styles.content, { width: contentWidth }]} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pullToRefresh} />}>
        {query.isLoading ? (
          <View style={styles.center}><ActivityIndicator color={visualColors.c8A6A1C} /><Text style={common.muted}>Loading enquiry details…</Text></View>
        ) : query.isError ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name={notFound ? 'clipboard-alert-outline' : 'wifi-alert'} size={34} color={CARE.muted} />
            <Text style={styles.emptyTitle}>{notFound ? 'We couldn’t find this enquiry' : 'We couldn’t load this enquiry'}</Text>
            <Text style={[common.muted, styles.centerText]}>{notFound ? 'It may have been removed or is no longer available.' : 'Check your connection and try again.'}</Text>
            {!notFound && (
              <TouchableOpacity accessibilityRole="button" onPress={() => query.refetch()} style={styles.retry}>
                <Text style={styles.retryText}>Try again</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : query.data ? (
          <>
            {renderSummary(query.data)}
            {renderPayment(query.data)}
            {renderProgress(query.data)}
            {renderService(query.data)}
            {(query.data.pricingSummary !== undefined || !!query.data.pricingDisplayText) && renderPricing(query.data)}
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.cardTitle}>Contact & pickup</Text>
              {detailRow('account-outline', query.data.customerName)}
              {detailRow('phone-outline', query.data.customerMobile)}
              {detailRow('map-marker-outline', `${query.data.cityArea} ${query.data.pincode}`)}
              {detailRow('truck-outline', query.data.pickupRequired ? 'Pickup requested' : 'Pickup not requested')}
              {!!query.data.customerNotes && detailRow('note-text-outline', query.data.customerNotes)}
            </View>
          </>
        ) : null}
      </ScrollView>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  content: { alignSelf: 'center', paddingTop: 8, paddingBottom: 32 },
  center: { minHeight: 220, justifyContent: 'center', alignItems: 'center', gap: 12 },
  centerText: { textAlign: 'center' },
  empty: { minHeight: 240, justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20, backgroundColor: CARE.surfaceSoft, borderRadius: 18 },
<<<<<<< HEAD
  emptyTitle: { color: CARE.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
=======
  emptyTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { color: CARE.text, fontWeight: '700' },

  summary: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingLeft: 20, paddingRight: 10, paddingVertical: 18, marginBottom: 12, overflow: 'hidden' },
  summaryCopy: { flex: 1, paddingRight: 8 },
<<<<<<< HEAD
  summaryTitle: { color: lightPalette.ink, fontSize: 23, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  referenceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  reference: { color: lightPalette.ink, fontSize: 18, fontWeight: '600', flexShrink: 1 },
  copyButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  summaryDate: { color: '#4B4F58', fontSize: 14.5, marginTop: 2 },
  statusRow: { marginTop: 12 },

  card: { padding: 16, marginBottom: 12, borderRadius: 18, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card },
  cardTitle: { color: CARE.text, fontSize: 18, lineHeight: 24, fontWeight: '700', marginBottom: 10 },
=======
  summaryTitle: { color: lightPalette.ink, fontSize: 17, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  referenceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  reference: { color: lightPalette.ink, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  copyButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  summaryDate: { color: '#4B4F58', fontSize: 14, marginTop: 2 },
  statusRow: { marginTop: 12 },

  card: { padding: 16, marginBottom: 12, borderRadius: 14, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card },
  cardTitle: { color: CARE.text, fontSize: 16, lineHeight: 24, fontWeight: '700', marginBottom: 10 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  payCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 12, borderRadius: 18 },
  dueCard: { backgroundColor: '#FFF3CF' },
  paidCard: { backgroundColor: '#DDF3EE' },
  pressed: { opacity: 0.85 },
  payIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: CARE.accent, alignItems: 'center', justifyContent: 'center' },
  paidIcon: { backgroundColor: '#0F7560' },
  payCopy: { flex: 1 },
<<<<<<< HEAD
  payTitle: { color: '#111111', fontSize: 16, fontWeight: '800' },
  payText: { color: '#4B4F58', fontSize: 13, lineHeight: 18, marginTop: 2 },
  payLink: { color: '#0F7560', fontSize: 14, fontWeight: '700' },
  payButton: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#111111', alignItems: 'center', justifyContent: 'center' },
  payButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
=======
  payTitle: { color: '#111111', fontSize: 16, fontWeight: '700' },
  payText: { color: '#4B4F58', fontSize: 13, lineHeight: 18, marginTop: 2 },
  payLink: { color: '#0F7560', fontSize: 14, fontWeight: '700' },
  payButton: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#111111', alignItems: 'center', justifyContent: 'center' },
  payButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

  stage: { flexDirection: 'row', gap: 12 },
  stageRail: { width: 24, alignItems: 'center' },
  stageDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#B9BDC6', backgroundColor: CARE.card, alignItems: 'center', justifyContent: 'center' },
  stageDotDone: { borderColor: CARE.accent, backgroundColor: CARE.accent },
  stageDotError: { borderColor: '#D32F2F', backgroundColor: '#D32F2F' },
  stageDotCurrent: { borderColor: CARE.accent, borderWidth: 2 },
  stageCurrentInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: CARE.accent },
  stageLine: { width: 2, flex: 1, minHeight: 16, backgroundColor: CARE.border, marginVertical: 2 },
  stageLineDone: { backgroundColor: CARE.accent },
  stageCopy: { flex: 1, paddingBottom: 14, paddingTop: 1, gap: 2 },
  stageTitle: { color: CARE.text, fontSize: 15.5, lineHeight: 21 },
  stageTitleCurrent: { fontWeight: '700' },
  stageTitleUpcoming: { color: CARE.muted },
  stageDate: { color: CARE.muted, fontSize: 12 },

  estimateHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 6 },
  estimateTitle: { flex: 1, color: CARE.muted, fontSize: 13.5 },
<<<<<<< HEAD
  estimateAmount: { color: CARE.text, fontSize: 22, fontWeight: '800' },
=======
  estimateAmount: { color: CARE.text, fontSize: 17, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40, paddingVertical: 3 },
  detailIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center' },
  detailText: { flex: 1, color: CARE.text, fontSize: 15, lineHeight: 20 },
  itemBlock: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border, paddingTop: 12, marginTop: 8 },
  itemBlockFirst: { borderTopWidth: 0, marginTop: 0 },
  itemHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  itemCopy: { flex: 1 },
  itemName: { color: CARE.text, fontSize: 15.5, fontWeight: '700' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6, marginLeft: 44 },
  photo: { width: 72, height: 72, borderRadius: 12, backgroundColor: CARE.surfaceSoft },
}));
