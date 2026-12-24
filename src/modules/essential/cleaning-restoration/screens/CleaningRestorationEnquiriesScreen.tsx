import CleaningBottomBar from '../components/CleaningBottomBar';
import { createCareStyles, isFinalStatus } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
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
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, enquiry ${item.enquiryNo}, ${formatEnquiryDate(item.createdAt)}, ${status}${price ? `, ${price}` : ''}${extra ? `, and ${extra} more item${extra === 1 ? '' : 's'}` : ''}`}
        onPress={() => onOpen(item.id)}
        style={({ pressed }) => [styles.cardBody, pressed && styles.cardPressed]}
      >
        <View style={styles.meta}>
          <EnquiryStatus status={item.status} statusLabel={item.statusLabel} compact />
          <View style={styles.dateRow}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={15} color={CARE.muted} />
            <Text style={styles.date}>{formatEnquiryDate(item.createdAt)}</Text>
          </View>
        </View>
        <View style={styles.product}>
          <View>
            <CleaningRestorationArtwork
              item={{ code: '', name: first?.categoryName || '' }}
              serviceKind={serviceKindOf(item.serviceTypeName)}
              size={76}
            />
            {extra > 0 && <View style={styles.moreBadge}><Text style={styles.moreText}>+{extra}</Text></View>}
          </View>
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>{title}</Text>
            {!!subtitle && <Text style={styles.cardSubtitle}>{subtitle}</Text>}
            {!!price && <Text style={[styles.price, !item.pricingSummary && styles.priceMuted]}>{price}</Text>}
          </View>
        </View>
        <View style={styles.footer}>
          <Text style={styles.referenceValue}>ID {item.enquiryNo}</Text>
          <View style={styles.detailsLink}>
            <Text style={styles.linkText}>View details</Text>
            <MaterialCommunityIcons name="arrow-right" size={16} color={CARE.text} />
          </View>
        </View>
      </Pressable>
      {canShowPayNow(item) && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Pay for enquiry ${item.enquiryNo}`} onPress={() => onPay(item.id)} style={({ pressed }) => [styles.payPill, pressed && styles.cardPressed]}>
          <MaterialCommunityIcons name="lock-outline" size={15} color={CARE.surface} />
          <Text style={styles.payPillText}>{typeof item.finalAmount === 'number' ? `Pay now · ${formatRupees(item.finalAmount)}` : 'Pay now'}</Text>
        </Pressable>
      )}
    </View>
  );
});

export default function CleaningRestorationEnquiriesScreen({ navigation }: Props) {
  const { styles, CARE } = useStyles();
  const { styles: common } = useCommonStyles();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 720);
  const [filter, setFilter] = React.useState<Filter>('all');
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
  useScreenAutoRefresh(() => query.refetch(), {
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
          <MaterialCommunityIcons name="plus" size={22} color={CARE.surface} />
        </TouchableOpacity>
      }
    >
      <ScrollView
        contentContainerStyle={[common.body, styles.content, { width: contentWidth }]}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={pullToRefresh} />}
      >
        <View accessibilityRole="tablist" style={styles.filters}>
          {FILTERS.map((entry) => {
            const selected = filter === entry.key;
            return (
              <TouchableOpacity
                key={entry.key}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`${entry.label} enquiries`}
                activeOpacity={0.8}
                onPress={() => setFilter(entry.key)}
                style={[styles.filter, selected && styles.filterSelected]}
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
            {!enquiries.length && (
              <TouchableOpacity accessibilityRole="button" style={styles.create} onPress={() => navigation.popToTop()}>
                <MaterialCommunityIcons name="plus" size={18} color={CARE.surface} />
                <Text style={styles.payPillText}>New enquiry</Text>
              </TouchableOpacity>
            )}
            {query.hasNextPage && (
              <TouchableOpacity accessibilityRole="button" disabled={query.isFetchingNextPage} onPress={() => query.fetchNextPage()} style={styles.retry}>
                {query.isFetchingNextPage ? <ActivityIndicator color={CARE.text} /> : <Text style={styles.retryText}>Load older enquiries</Text>}
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
      <CleaningBottomBar active="My enquiries" />
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  newEnquiry: { width: 36, height: 36, marginHorizontal: 6, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.text },
  content: { alignSelf: 'center', paddingTop: 8, paddingBottom: 16 },
  center: { textAlign: 'center' },
  filters: { flexDirection: 'row', borderRadius: 28, backgroundColor: CARE.inactiveTab, padding: 4, marginBottom: 18 },
  filter: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  filterSelected: { backgroundColor: CARE.text },
  filterText: { color: CARE.muted, fontSize: 14, fontWeight: '600' },
  filterTextSelected: { color: CARE.surface, fontWeight: '700' },

  skeleton: { flexDirection: 'row', gap: 14, padding: 14, borderRadius: 18, backgroundColor: CARE.surfaceSoft, marginBottom: 12 },
  skeletonIcon: { width: 76, height: 76, borderRadius: 24, backgroundColor: CARE.border },
  skeletonLines: { flex: 1, justifyContent: 'center', gap: 10 },
  skeletonLine: { height: 12, width: '70%', borderRadius: 6, backgroundColor: CARE.border },
  skeletonLineShort: { height: 10, width: '40%', borderRadius: 5, backgroundColor: CARE.border },

  card: { borderRadius: 20, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card, marginBottom: 16, overflow: 'hidden' },
  cardBody: { paddingHorizontal: 16, paddingTop: 14 },
  cardPressed: { opacity: 0.78 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  date: { color: CARE.muted, fontSize: 12, fontWeight: '500' },
  product: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 },
  cardCopy: { flex: 1, gap: 3 },
  cardTitle: { color: CARE.text, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  cardSubtitle: { color: CARE.muted, fontSize: 13, lineHeight: 18 },
  price: { color: CARE.text, fontSize: 15, lineHeight: 20, fontWeight: '700', marginTop: 3 },
  priceMuted: { color: CARE.muted, fontSize: 13, fontWeight: '500' },
  footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: CARE.border, paddingVertical: 13 },
  referenceValue: { color: CARE.muted, fontSize: 12, flexShrink: 1 },
  detailsLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  linkText: { color: CARE.text, fontWeight: '700', fontSize: 13 },
  payPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, marginHorizontal: 16, marginBottom: 14, paddingHorizontal: 14, borderRadius: 24, backgroundColor: CARE.text },
  payPillText: { flexShrink: 1, color: CARE.surface, fontSize: 14, fontWeight: '700' },
  moreBadge: { position: 'absolute', right: -4, bottom: -4, minWidth: 28, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: CARE.text, borderWidth: 2, borderColor: CARE.card, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: CARE.surface, fontSize: 11.5, fontWeight: '700' },

  create: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 46, backgroundColor: CARE.text, borderRadius: 24, paddingHorizontal: 18 },
  empty: { minHeight: 250, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12, backgroundColor: CARE.surfaceSoft, borderRadius: 18 },
  emptyIllustration: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  emptyDisc: { position: 'absolute', width: 84, height: 84, borderRadius: 42, backgroundColor: CARE.accentSoft },
  emptyPaper: { width: 56, height: 56, borderRadius: 16, backgroundColor: CARE.surface, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  loadMore: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 4, borderRadius: 14, backgroundColor: CARE.surfaceSoft },
  retryText: { color: CARE.text, fontWeight: '700' },
}));
