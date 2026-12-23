<<<<<<< HEAD
=======
import CleaningBottomBar from '../components/CleaningBottomBar';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import { createCareStyles, isFinalStatus } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
<<<<<<< HEAD
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../../services/navigation/type';
import { useServiceAutoRefresh } from '../../../services/hooks/useServiceAutoRefresh';
import { getCustomerEnquiries, getCleaningRestorationError, type CustomerEnquiry } from '../api/cleaningRestorationAPI';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { EnquiryStatusBadge, Page, PrimaryButton, useCommonStyles } from '../components/CleaningRestorationShared';
import { enquiryPriceText, formatRupees } from '../utils/cleaningRestorationPricing';
import { canShowPayNow } from '../utils/cleaningRestorationPayment';

type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationEnquiries'>;
=======
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { CleaningRestorationParamList } from '../navigation';
import { useScreenAutoRefresh } from '../../../common/hooks/useScreenAutoRefresh';
import { getCustomerEnquiries, getCleaningRestorationError, type CustomerEnquiry } from '../api/cleaningRestorationAPI';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { EnquiryStatusBadge, Page, useCommonStyles } from '../components/CleaningRestorationShared';
import { enquiryPriceText, formatRupees } from '../utils/cleaningRestorationPricing';
import { canShowPayNow } from '../utils/cleaningRestorationPayment';

type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationEnquiries'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
type Filter = 'all' | 'active' | 'closed';

/** How often an open enquiry list or detail checks for status updates. */
export const ENQUIRY_REFRESH_MS = 20 * 1000;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'closed', label: 'Closed' },
];

export function friendlyStatus(status: string, statusLabel?: string) {
  if (statusLabel?.trim()) return statusLabel.trim();
  const normalized = status.trim().toUpperCase();
  const known: Record<string, string> = {
    NEW: 'Received',
    CONTACTED: 'Our team has contacted you',
    FOLLOW_UP: 'Follow-up scheduled',
    PAYMENT_PENDING: 'Service complete - payment pending',
    PAID: 'Paid',
    CLOSED: 'Closed',
    CANCELLED: 'Cancelled',
  };
  return known[normalized] || normalized.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, value => value.toUpperCase()) || 'Received';
}

/** A short badge label; the service's long CONTACTED label does not fit a card. */
export function shortStatus(status: string, statusLabel?: string) {
  const short: Record<string, string> = { CONTACTED: 'Contacted', FOLLOW_UP: 'Follow-up', PAYMENT_PENDING: 'Payment due', PAID: 'Paid' };
  return short[status.trim().toUpperCase()] || friendlyStatus(status, statusLabel);
}

export function formatEnquiryDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export function EnquiryStatus({ status, statusLabel, compact = false }: { status: string; statusLabel?: string; compact?: boolean }) {
  return <EnquiryStatusBadge status={status} label={compact ? shortStatus(status, statusLabel) : friendlyStatus(status, statusLabel)} />;
}

const EnquiryCard = React.memo(function EnquiryCard({ item, onOpen, onPay }: { item: CustomerEnquiry; onOpen: (id: string) => void; onPay: (id: string) => void }) {
  const { styles, CARE } = useStyles();
  const first = item.items?.[0];
  const itemCount = typeof item.itemCount === 'number' ? item.itemCount : item.items?.length ?? 0;
  const extra = itemCount > 1 ? itemCount - 1 : 0;
  const title = first?.itemName?.trim() || 'Care request';
  const subtitle = item.serviceTypeName || first?.categoryName || '';
  const status = friendlyStatus(item.status, item.statusLabel);
  // The estimate saved at submission (never re-priced); older enquiries say "Price on enquiry".
  const price = enquiryPriceText(item.pricingSummary, item.pricingDisplayText);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, enquiry ${item.enquiryNo}, ${formatEnquiryDate(item.createdAt)}, ${status}${price ? `, ${price}` : ''}${extra ? `, and ${extra} more item${extra === 1 ? '' : 's'}` : ''}`}
      onPress={() => onOpen(item.id)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View>
        <CleaningRestorationArtwork
          item={{ code: '', name: first?.categoryName || '' }}
          serviceKind={serviceKindOf(item.serviceTypeName)}
          size={92}
        />
        {extra > 0 && <View style={styles.moreBadge}><Text style={styles.moreText}>+{extra}</Text></View>}
      </View>
      <View style={styles.cardCopy}>
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
          <MaterialCommunityIcons name="chevron-right" size={22} color={CARE.muted} />
        </View>
        {!!subtitle && <Text style={styles.cardSubtitle} numberOfLines={1}>{subtitle}{extra ? ` · +${extra} more` : ''}</Text>}
        <Text style={styles.referenceLabel}>REFERENCE</Text>
        <Text style={styles.referenceValue} numberOfLines={1}>{item.enquiryNo}</Text>
        {!!price && (
          <Text style={[styles.price, !item.pricingSummary && styles.priceMuted]} numberOfLines={1}>
            {itemCount > 0 ? `${itemCount} item${itemCount === 1 ? '' : 's'} · ` : ''}{price}
          </Text>
        )}
        <View style={styles.meta}>
          <Text style={styles.date}>{formatEnquiryDate(item.createdAt)}</Text>
          <View style={styles.badgeWrap}><EnquiryStatus status={item.status} statusLabel={item.statusLabel} compact /></View>
        </View>
        {canShowPayNow(item) && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Pay for enquiry ${item.enquiryNo}`} onPress={() => onPay(item.id)} style={({ pressed }) => [styles.payPill, pressed && styles.cardPressed]}>
            <MaterialCommunityIcons name="lock-outline" size={15} color="#FFFFFF" />
            <Text style={styles.payPillText}>{typeof item.finalAmount === 'number' ? `Pay now · ${formatRupees(item.finalAmount)}` : 'Pay now'}</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
});

export default function CleaningRestorationEnquiriesScreen({ navigation }: Props) {
  const { styles, CARE } = useStyles();
  const { styles: common } = useCommonStyles();
<<<<<<< HEAD
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 720);
  const [filter, setFilter] = React.useState<Filter>('all');
  const [footerHeight, setFooterHeight] = React.useState(0);
=======
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 720);
  const [filter, setFilter] = React.useState<Filter>('all');
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  const query = useInfiniteQuery({
    queryKey: ['cleaning-restoration', 'enquiries'],
    queryFn: ({ pageParam }) => getCustomerEnquiries(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: lastPage => lastPage.hasMore ? lastPage.page + 1 : undefined,
    retry: false,
    // The app caches queries for 5 minutes and skips refetch on mount; enquiry
    // status changes on the dashboard, so always load fresh data here.
    staleTime: 0,
    refetchOnMount: 'always',
  });
  // Silent refresh while visible: on focus, app foreground, reconnect and every 20 s.
<<<<<<< HEAD
  useServiceAutoRefresh(() => query.refetch(), {
=======
  useScreenAutoRefresh(() => query.refetch(), {
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    intervalMs: ENQUIRY_REFRESH_MS,
    enabled: !query.isLoading && !query.isFetchingNextPage,
  });
  const [pulling, setPulling] = React.useState(false);
  const pullToRefresh = async () => {
    setPulling(true);
    try { await query.refetch(); } finally { setPulling(false); }
  };
  const enquiries = React.useMemo(() => query.data?.pages.flatMap(page => page.items) || [], [query.data]);
  // Closed and cancelled are the service's final statuses; every other status is still active.
  const visible = React.useMemo(
    () => filter === 'all' ? enquiries : enquiries.filter(item => isFinalStatus(item.status) === (filter === 'closed')),
    [enquiries, filter],
  );
  const loadError = query.error ? getCleaningRestorationError(query.error).message : undefined;
  const openEnquiry = React.useCallback((enquiryId: string) => navigation.navigate('CleaningRestorationEnquiryDetail', { enquiryId }), [navigation]);
  const openPayment = React.useCallback((enquiryId: string) => navigation.navigate('CleaningRestorationPayment', { enquiryId }), [navigation]);

  return (
<<<<<<< HEAD
    <Page title="My enquiries" back={() => navigation.goBack()}>
      <ScrollView
        contentContainerStyle={[common.body, styles.content, { width: contentWidth, paddingBottom: footerHeight + 16 }]}
=======
    <Page
      title="My enquiries"
      back={() => navigation.goBack()}
      rightAction={
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="New enquiry"
          hitSlop={6}
          style={styles.newEnquiry}
          onPress={() => navigation.popToTop()}
        >
          <MaterialCommunityIcons name="plus" size={22} color="#111111" />
        </TouchableOpacity>
      }
    >
      <ScrollView
        contentContainerStyle={[common.body, styles.content, { width: contentWidth, paddingBottom: 16 }]}
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={pullToRefresh} />}
      >
        <View accessibilityRole="tablist" style={styles.filters}>
          {FILTERS.map((entry, index) => {
            const selected = filter === entry.key;
            return (
              <TouchableOpacity
                key={entry.key}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`${entry.label} enquiries`}
                activeOpacity={0.8}
                onPress={() => setFilter(entry.key)}
                style={[styles.filter, index > 0 && styles.filterDivider, selected && styles.filterSelected]}
              >
                <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{entry.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {query.isLoading ? (
          <View accessibilityLabel="Loading your enquiries">{[0, 1, 2].map(index => <View key={index} style={styles.skeleton}><View style={styles.skeletonIcon} /><View style={styles.skeletonLines}><View style={styles.skeletonLine} /><View style={styles.skeletonLineShort} /><View style={styles.skeletonLine} /></View></View>)}</View>
        ) : query.isError ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="wifi-alert" size={36} color={CARE.muted} />
            <Text style={styles.emptyTitle}>We couldn’t load your enquiries</Text>
            <Text style={[common.muted, styles.center]}>{loadError || 'Check your connection and try again.'}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => query.refetch()} style={styles.retry}><Text style={styles.retryText}>Try again</Text></TouchableOpacity>
          </View>
        ) : visible.length ? (
          <>
            {visible.map(item => <EnquiryCard key={item.id} item={item} onOpen={openEnquiry} onPay={openPayment} />)}
            {query.hasNextPage && (
              <TouchableOpacity accessibilityRole="button" accessibilityState={{ busy: query.isFetchingNextPage }} disabled={query.isFetchingNextPage} onPress={() => query.fetchNextPage()} style={styles.loadMore}>
                {query.isFetchingNextPage ? <ActivityIndicator color={CARE.text} /> : <Text style={styles.retryText}>Load more enquiries</Text>}
              </TouchableOpacity>
            )}
          </>
        ) : (
          <View style={styles.empty}>
            <View style={styles.emptyIllustration}><View style={styles.emptyDisc} /><View style={styles.emptyPaper}><MaterialCommunityIcons name="clipboard-text-outline" size={38} color={CARE.text} /></View></View>
            <Text style={styles.emptyTitle}>{enquiries.length ? `No ${filter} enquiries` : 'No enquiries yet'}</Text>
            <Text style={[common.muted, styles.center]}>
              {enquiries.length ? 'Enquiries with this status will appear here.' : 'Your care requests and updates will appear here.'}
            </Text>
            {query.hasNextPage && (
              <TouchableOpacity accessibilityRole="button" disabled={query.isFetchingNextPage} onPress={() => query.fetchNextPage()} style={styles.retry}>
                {query.isFetchingNextPage ? <ActivityIndicator color={CARE.text} /> : <Text style={styles.retryText}>Load older enquiries</Text>}
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
<<<<<<< HEAD
      <View onLayout={event => setFooterHeight(event.nativeEvent.layout.height)} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={{ width: contentWidth - 32 }}>
          <PrimaryButton label="New enquiry" icon="plus" arrow={false} onPress={() => navigation.navigate('CleaningRestorationCategories')} />
        </View>
      </View>
=======
      <CleaningBottomBar active="My enquiries" />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
<<<<<<< HEAD
=======
  newEnquiry: { width: 36, height: 36, marginHorizontal: 6, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.accent },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  content: { alignSelf: 'center', paddingTop: 8 },
  center: { textAlign: 'center' },
  filters: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card, padding: 3, marginBottom: 16 },
  filter: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  filterDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: CARE.border },
  filterSelected: { backgroundColor: CARE.accent, borderLeftColor: 'transparent' },
  filterText: { color: CARE.text, fontSize: 15, fontWeight: '500' },
  filterTextSelected: { color: '#111111', fontWeight: '700' },

  skeleton: { flexDirection: 'row', gap: 14, padding: 14, borderRadius: 18, backgroundColor: CARE.surfaceSoft, marginBottom: 12 },
  skeletonIcon: { width: 92, height: 92, borderRadius: 24, backgroundColor: CARE.border },
  skeletonLines: { flex: 1, justifyContent: 'center', gap: 10 },
  skeletonLine: { height: 12, width: '70%', borderRadius: 6, backgroundColor: CARE.border },
  skeletonLineShort: { height: 10, width: '40%', borderRadius: 5, backgroundColor: CARE.border },

<<<<<<< HEAD
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card, marginBottom: 12 },
  cardPressed: { transform: [{ scale: 0.985 }], opacity: 0.94 },
  cardCopy: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardTitle: { flex: 1, color: CARE.text, fontSize: 16.5, lineHeight: 22, fontWeight: '700' },
  cardSubtitle: { color: CARE.muted, fontSize: 14, lineHeight: 19, marginTop: 1 },
  referenceLabel: { color: CARE.muted, fontSize: 10.5, letterSpacing: 1, fontWeight: '700', marginTop: 8 },
  referenceValue: { color: CARE.text, fontSize: 16, lineHeight: 21, fontWeight: '700', marginTop: 1 },
  price: { color: CARE.text, fontSize: 13.5, fontWeight: '700', marginTop: 4 },
  payPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 36, marginTop: 10, paddingHorizontal: 14, borderRadius: 999, backgroundColor: '#111111' },
  payPillText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
=======
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card, marginBottom: 12 },
  cardPressed: { transform: [{ scale: 0.985 }], opacity: 0.94 },
  cardCopy: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardTitle: { flex: 1, color: CARE.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  cardSubtitle: { color: CARE.muted, fontSize: 14, lineHeight: 19, marginTop: 1 },
  referenceLabel: { color: CARE.muted, fontSize: 10.5, letterSpacing: 1, fontWeight: '700', marginTop: 8 },
  referenceValue: { color: CARE.text, fontSize: 16, lineHeight: 21, fontWeight: '700', marginTop: 1 },
  price: { color: CARE.text, fontSize: 13, fontWeight: '700', marginTop: 4 },
  payPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 36, marginTop: 10, paddingHorizontal: 14, borderRadius: 999, backgroundColor: '#111111' },
  payPillText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  priceMuted: { color: CARE.muted, fontWeight: '600' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  date: { color: CARE.muted, fontSize: 13.5 },
  badgeWrap: { flexShrink: 1 },
  moreBadge: { position: 'absolute', right: -4, bottom: -4, minWidth: 28, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: CARE.ink, borderWidth: 2, borderColor: CARE.card, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: CARE.onInk, fontSize: 11.5, fontWeight: '700' },

  empty: { minHeight: 250, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12, backgroundColor: CARE.surfaceSoft, borderRadius: 18 },
  emptyIllustration: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  emptyDisc: { position: 'absolute', width: 84, height: 84, borderRadius: 42, backgroundColor: CARE.accentSoft },
  emptyPaper: { width: 56, height: 56, borderRadius: 16, backgroundColor: CARE.surface, alignItems: 'center', justifyContent: 'center' },
<<<<<<< HEAD
  emptyTitle: { color: CARE.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  loadMore: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 4, borderRadius: 14, backgroundColor: CARE.surfaceSoft },
  retryText: { color: CARE.text, fontWeight: '700' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingTop: 12, backgroundColor: CARE.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border },
=======
  emptyTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  loadMore: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 4, borderRadius: 14, backgroundColor: CARE.surfaceSoft },
  retryText: { color: CARE.text, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
}));
