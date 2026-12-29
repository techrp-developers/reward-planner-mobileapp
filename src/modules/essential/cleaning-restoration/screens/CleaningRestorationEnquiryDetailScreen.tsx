import { createCareStyles, isFinalStatus, lightPalette } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { ActivityIndicator, Clipboard, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { CleaningRestorationParamList } from '../navigation';
import { getCustomerEnquiry, getCleaningRestorationError, getEnquiryInvoice, type CustomerEnquiryDetail } from '../api/cleaningRestorationAPI';
import InvoiceAndServiceBanner from '../../../common/order/InvoiceAndServiceBanner';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import { ENQUIRY_REFRESH_MS, EnquiryStatus, formatEnquiryDate } from './CleaningRestorationEnquiriesScreen';
import { useScreenAutoRefresh } from '../../../common/hooks/useScreenAutoRefresh';
import CleaningRestorationArtwork, { artworkBackgroundFor } from '../components/CleaningRestorationArtwork';
import ServiceArtwork from '../components/ServiceArtwork';
import { Page, useCommonStyles } from '../components/CleaningRestorationShared';
import { enquiryStages, type EnquiryStage } from '../utils/cleaningRestorationPresentation';
import { PricingBreakdown, estimateRows } from '../components/CleaningRestorationPricing';
import { estimateHeadline, formatRupees } from '../utils/cleaningRestorationPricing';
import { canShowPayNow, isBillPaid, isEnquiryPaid } from '../utils/cleaningRestorationPayment';

type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationEnquiryDetail'>;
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
  useScreenAutoRefresh(() => query.refetch(), {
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

  const sectionHeading = (icon: string, title: string) => (
    <View style={styles.headingRow}>
      <View style={styles.headingIcon}>
        <MaterialCommunityIcons name={icon} size={18} color={CARE.surface} />
      </View>
      <Text accessibilityRole="header" style={styles.cardTitle}>{title}</Text>
    </View>
  );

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
        <View style={styles.hero}>
          <View style={styles.summaryCopy}>
            <EnquiryStatus status={data.status} statusLabel={data.statusLabel} />
            <Text style={styles.summaryTitle}>{first?.itemName || 'Care request'}</Text>
            {data.items.length > 1 && (
              <Text style={styles.summaryDate}>+{data.items.length - 1} more {data.items.length === 2 ? 'item' : 'items'}</Text>
            )}
            <Text style={styles.summaryDate}>{formatEnquiryDate(data.createdAt)}</Text>
          </View>
          <ServiceArtwork category={category} serviceType={kind} width={Math.min(156, contentWidth * 0.30)} height={112} fallbackIcon="shimmer" />
        </View>
        <View style={styles.referenceRow}>
          <View style={styles.itemCopy}>
            <Text style={styles.referenceLabel}>Enquiry ID</Text>
            <Text style={styles.reference} selectable>{data.enquiryNo}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={copied ? 'Reference copied' : 'Copy reference'}
            onPress={() => copyReference(data.enquiryNo)}
            style={styles.copyButton}
          >
            <MaterialCommunityIcons name={copied ? 'check' : 'content-copy'} size={16} color={CARE.text} />
            <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
          </TouchableOpacity>
        </View>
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
        {sectionHeading('timeline-clock-outline', 'Enquiry progress')}
        {stages.map((stage, index) => (
          <View key={stage.key} style={styles.stage} accessibilityLabel={`${stage.title}, ${stage.state === 'done' ? 'done' : stage.state === 'current' ? 'in progress' : 'not yet'}`}>
            <View style={styles.stageRail}>
              <View style={[
                styles.stageDot,
                stage.state === 'done' && (stage.tone === 'error' ? styles.stageDotError : styles.stageDotDone),
                stage.state === 'current' && styles.stageDotCurrent,
              ]}>
                {stage.state === 'done' && <MaterialCommunityIcons name={stage.tone === 'error' ? 'close' : 'check-bold'} size={13} color="#FFFFFF" />}
                {stage.state === 'current' && <View style={styles.stageCurrentInner} />}
              </View>
              {index < stages.length - 1 && <View style={[styles.stageLine, stage.state === 'done' && styles.stageLineDone]} />}
            </View>
            <View style={[styles.stageCopy, index === stages.length - 1 && styles.lastStage]}>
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
        {sectionHeading('clipboard-text-outline', 'Service details')}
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
        {sectionHeading('tag-outline', 'Price estimate')}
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
    const enquiryId = String(data.id || route.params.enquiryId);
    const openPayment = () => navigation.navigate('CleaningRestorationPayment', { enquiryId });
    if (isEnquiryPaid(data) || isBillPaid(bill)) {
      return (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Payment received. View receipt" onPress={openPayment} style={({ pressed }) => [styles.payCard, styles.paidCard, pressed && styles.pressed]}>
            <View style={[styles.payIcon, styles.paidIcon]}><MaterialCommunityIcons name="check-decagram" size={22} color="#FFFFFF" /></View>
            <View style={styles.payCopy}>
              <Text style={styles.payTitle}>Payment received</Text>
              <Text style={styles.payText}>{bill?.payment ? `${formatRupees(bill.payment.payableAmount)} paid${bill.payment.coinsUsed ? ` + ${bill.payment.coinsUsed} coins` : ''}` : 'Thank you for your payment'}</Text>
            </View>
            <Text style={styles.payLink}>Receipt</Text>
          </Pressable>
          <InvoiceAndServiceBanner orderId={enquiryId} fetchInvoice={getEnquiryInvoice} showBanner={false} />
        </>
      );
    }
    // Pay Now only for a saved bill the server says is open for payment, never from the status alone.
    if (!bill || !canShowPayNow(data)) return null;
    const amount = bill?.payableWithMaxCoins ?? bill?.totalAmount;
    return (
      <View style={[styles.payCard, styles.dueCard]}>
        <View style={styles.payIcon}><MaterialCommunityIcons name="file-check-outline" size={22} color="#111111" /></View>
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
              {sectionHeading('truck-outline', 'Contact & pickup')}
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
  emptyTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { color: CARE.text, fontWeight: '700' },

  summary: { borderRadius: 22, marginBottom: 16, overflow: 'hidden', borderColor: CARE.border, borderWidth: 1 },
  hero: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
  summaryCopy: { flex: 1, alignItems: 'flex-start', gap: 6 },
  summaryTitle: { color: lightPalette.ink, fontSize: 21, lineHeight: 26, fontWeight: '800', letterSpacing: -0.4 },
  summaryDate: { color: '#454545', fontSize: 13, lineHeight: 18 },
  referenceRow: { backgroundColor: CARE.card, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  referenceLabel: { color: CARE.muted, fontSize: 12, marginBottom: 3 },
  reference: { color: CARE.text, fontSize: 14, fontWeight: '600' },
  copyButton: { minHeight: 44, paddingHorizontal: 12, gap: 6, flexDirection: 'row', alignItems: 'center', backgroundColor: CARE.surfaceSoft, borderRadius: 22 },
  copyText: { color: CARE.text, fontSize: 13, fontWeight: '600' },

  card: { padding: 16, marginBottom: 16, borderRadius: 20, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 12, marginBottom: 10, borderBottomColor: CARE.border, borderBottomWidth: StyleSheet.hairlineWidth },
  headingIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: CARE.text, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { flex: 1, color: CARE.text, fontSize: 17, lineHeight: 23, fontWeight: '700' },
  payCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 12, borderRadius: 18 },
  dueCard: { backgroundColor: '#FFF3CF' },
  paidCard: { backgroundColor: '#DDF3EE' },
  pressed: { opacity: 0.85 },
  payIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: CARE.accent, alignItems: 'center', justifyContent: 'center' },
  paidIcon: { backgroundColor: '#0F7560' },
  payCopy: { flex: 1 },
  payTitle: { color: '#111111', fontSize: 16, fontWeight: '700' },
  payText: { color: '#4B4F58', fontSize: 13, lineHeight: 18, marginTop: 2 },
  payLink: { color: '#0F7560', fontSize: 14, fontWeight: '700' },
  payButton: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#111111', alignItems: 'center', justifyContent: 'center' },
  payButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  stage: { flexDirection: 'row', gap: 12 },
  stageRail: { width: 24, alignItems: 'center' },
  stageDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#B9BDC6', backgroundColor: CARE.card, alignItems: 'center', justifyContent: 'center' },
  stageDotDone: { borderColor: '#10765F', backgroundColor: '#10765F' },
  stageDotError: { borderColor: '#D32F2F', backgroundColor: '#D32F2F' },
  stageDotCurrent: { borderColor: CARE.text, borderWidth: 2 },
  stageCurrentInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: CARE.text },
  stageLine: { width: 2, flex: 1, minHeight: 16, backgroundColor: CARE.border, marginVertical: 2 },
  stageLineDone: { backgroundColor: '#10765F' },
  lastStage: { paddingBottom: 0 },
  stageCopy: { flex: 1, paddingBottom: 14, paddingTop: 1, gap: 2 },
  stageTitle: { color: CARE.text, fontSize: 14, fontWeight: '600', lineHeight: 21 },
  stageTitleCurrent: { fontSize: 16, fontWeight: '700' },
  stageTitleUpcoming: { color: CARE.muted },
  stageDate: { color: CARE.muted, fontSize: 12 },

  estimateHead: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, padding: 12, borderRadius: 14, backgroundColor: CARE.surfaceSoft, marginBottom: 10 },
  estimateTitle: { flexGrow: 1, color: CARE.muted, fontSize: 13.5 },
  estimateAmount: { flexShrink: 1, color: CARE.text, fontSize: 19, fontWeight: '700' },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 5 },
  detailIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: CARE.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  detailText: { flex: 1, color: CARE.text, fontSize: 14, lineHeight: 20 },
  itemBlock: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border, paddingTop: 12, marginTop: 8 },
  itemBlockFirst: { borderTopWidth: 0, marginTop: 0 },
  itemHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  itemCopy: { flex: 1 },
  itemName: { color: CARE.text, fontSize: 15.5, fontWeight: '700' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6, marginLeft: 44 },
  photo: { width: 72, height: 72, borderRadius: 12, backgroundColor: CARE.surfaceSoft },
}));
