import { useFocusEffect } from '@react-navigation/native';
import { CartCheck, SelectAll, useCartSelection } from '../../../common/CartSelection';
import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import ScreenHeader from '../constant/navbar/ScreenHeaderColor';
import { getCheckoutPreview, getServiceCartItems, removeServiceCartItem } from '../../api/CartAPI';
import ServiceBillCard from '../common/ServiceBillCard';
import ServiceBottomBar from '../common/ServiceBottomBar';
import { formatInr } from '../../utils/formatInr';
import { useAuth } from '../../../common/auth/context/AuthContext';
import { HomeStackParamList } from '../../navigation/type';
import { SERVICE_CART_QUERY_KEY, SERVICE_CHECKOUT_QUERY_KEY } from '../../constant/queryKeys';
import { getBookingSummary } from '../../api/ServiceBookingAPI';
import type { BookingStatus } from '../../types/ServiceBookingTypes';
import CartCard from '../cart/CartCard';
import EmptyCart from '../../../ecommerce/components/cart/EmptyCart';
import SkeletonBox from '../constant/SkeletonBox';
import { useStickyBottomCTA } from '../../../../bottombar/hooks/useStickyBottomCTA';
import { useServicesTheme } from '../../utils/useServicesTheme';

/** Raw cart response, cached per account so another user's cart is never shown. */
const serviceCartItemsQueryKey = (userId: number) => [...SERVICE_CART_QUERY_KEY, 'items', userId] as const;

type NavProps = NativeStackNavigationProp<HomeStackParamList>;

import { getAppliedOffer } from '../../../common/order/appliedOffer';
import { parseCustomerPricing, parseCustomerRp } from '../../utils/customerPricing';
import { parseBillBreakdown } from '../../utils/serviceBillBreakdown';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import { getServiceBillEarnCoins } from '../../utils/serviceBillRewards';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { useServiceAutoRefresh } from '../../hooks/useServiceAutoRefresh';

type ServiceCartItem = {
  offer?: import('../../../common/order/appliedOffer').AppliedOffer | null;
  id: number | string;
  service_id: number | null;
  variant_id: number | null;
  service_name: string;
  variant_name: string;
  description: string;
  price: number;
  mrp: number;
  imageUrl?: string;
  documents: string[];
  isBundle?: boolean;
  bundle_id?: number;
  bundle_items?: any[];
  pricing?: ServicePricing | null;
  priceMatchesCatalogue?: boolean | null;

};

const parseMoney = (value: unknown): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeCartItems = (response: any): ServiceCartItem[] => {
  // getServiceCartItems() returns a flat { bundles, individual_items } shape;
  // getCheckoutPreview() nests the same shape under .data. Handle both.
  const data = response?.data ?? response ?? {};
  const bundles = data?.bundles || [];
  const individualItems = data?.individual_items || [];

  const normalized: ServiceCartItem[] = [];

  // ✅ Handle Bundles as SINGLE ITEM
  bundles.forEach((bundle: any) => {
    const bundleItems = bundle.items || [];
    // The server's bundle_total is authoritative; the app never re-adds item prices.
    const displayPrice = parseMoney(bundle.bundle_total);


    // ✅ Collect all documents

    const allDocs = bundleItems.flatMap((i: any) =>
      (i.documents || []).map((d: any) => d.document_name)
    );

    // ✅ FORCE TYPE HERE
    const uniqueDocs = Array.from(
      new Set<string>(
        allDocs.filter((doc): doc is string => typeof doc === 'string')
      )
    );


    normalized.push({
      id: `bundle-${bundle.bundle_id}`,
      service_id: null,
      variant_id: null,

      // ✅ Real bundle name from backend, falling back to a generic label
      service_name: bundle.bundle_name || `Bundle (${bundleItems.length} Services)`,

      variant_name: "Bundle Pack",

      // ✅ Real bundle description, falling back to item count
      description: bundle.bundle_description || `${bundleItems.length} services included`,

      price: displayPrice,
      mrp: displayPrice,
      imageUrl: bundle.bundle_image ? String(bundle.bundle_image) : undefined,

      // 🔥 FIXED (no duplicate docs)
      documents: uniqueDocs,

      isBundle: true,
      bundle_id: bundle.bundle_id,
      bundle_items: bundleItems,
    });
  });

  // ✅ Handle Individual Items normally
  individualItems.forEach((item: any) => {
    normalized.push({
      id: Number(item.id),
      service_id: Number(item.service_id),
      variant_id: Number(item.variant_id),
      service_name: item.service_name,
      variant_name: item.variant_name,
      description: item.title,
      price: Number(item.price),
      mrp: Number(item.regular_price ?? item.original_price ?? item.price),
      offer: getAppliedOffer(item),
      pricing: parseCustomerPricing(item.customer_pricing, item),
      priceMatchesCatalogue: typeof item.price_matches_catalogue === 'boolean' ? item.price_matches_catalogue : null,
      imageUrl: item.image_url || item.variant_image
        ? String(item.image_url || item.variant_image)
        : undefined,
      documents: (item.documents || []).map((d: any) => d.document_name),

      isBundle: false,
    });
  });

  return normalized;
};

function CartScreen() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<NavProps>();
  const servicesTheme = useServicesTheme();
  // The sticky CTA uses the safe area after MainLayout hides tabs on cart.
  const stickyCTA = useStickyBottomCTA({ keyboardAware: false }); // ServiceBottomBar hides while typing
  const { isAuthenticated, user } = useAuth();
  const userId = Number(user?.user_id ?? 0);
  const cartKey = useMemo(() => serviceCartItemsQueryKey(userId), [userId]);
  const queryClient = useQueryClient();
  const pulse = useRef(new Animated.Value(0)).current;
  const headerEntrance = useRef(new Animated.Value(0)).current;
  const cachedCartItems = useMemo(() => {
    const cached = queryClient.getQueryData(cartKey);
    return cached ? normalizeCartItems(cached) : [];
  }, [cartKey, queryClient]);
  const [items, setItems] = useState<ServiceCartItem[]>(cachedCartItems);
  // Cart-level RP Price from the server (data.pricing); informational, applied on Review & Pay.
  const [cartRp, setCartRp] = useState(() => parseCustomerRp((queryClient.getQueryData(cartKey) as any)?.pricing));
  const [loading, setLoading] = useState(cachedCartItems.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | number | null>(null);
  const [error, setError] = useState('');

  // Only the newest cart response is applied (a slow refresh never overwrites a newer load).
  const cartGeneration = useRef(0);

  const loadCart = useCallback(async (isRefresh = false) => {
    const ticket = ++cartGeneration.current;
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(items.length === 0);
      }

      const response = await getServiceCartItems();
      if (ticket !== cartGeneration.current) return;
      const normalized = normalizeCartItems(response);

      if (isRefresh) void queryClient.invalidateQueries({ queryKey: [...SERVICE_CHECKOUT_QUERY_KEY, 'cart-totals'] });
      setItems(normalized);
      setCartRp(parseCustomerRp((response as any)?.pricing));
      queryClient.setQueryData(cartKey, response);
      // Prefix-invalidate so the count subkey ([...key, 'count']) used by
      // useServiceCartCount also refetches — setQueryData only updates the
      // exact key and does not propagate to sub-keys on its own.
      queryClient.invalidateQueries({ queryKey: SERVICE_CART_QUERY_KEY });
      setError('');
    } catch (err) {
      // CartAPI rethrows the server's JSON body ({ success, message }), which is not an Error.
      const serverMessage = (err as { message?: unknown } | null)?.message;
      const message = typeof serverMessage === 'string' && serverMessage ? serverMessage : 'Unable to fetch cart items.';
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cartKey, items.length, queryClient]);

  useFocusEffect(useCallback(() => {
    void loadCart();
  }, [loadCart]));

  /**
   * Silent revalidation on return, foreground and reconnect: the cart lines,
   * the server totals and the booking status. Keeps the last good cart when a
   * request fails; never removes lines on its own (the server's cart policy does).
   */
  const revalidateCart = useCallback(async () => {
    const ticket = ++cartGeneration.current;
    try {
      const response = await getServiceCartItems();
      if (ticket !== cartGeneration.current) return;
      const changed = JSON.stringify(response) !== JSON.stringify(queryClient.getQueryData(cartKey));
      if (changed) {
        setItems(normalizeCartItems(response));
        setCartRp(parseCustomerRp((response as any)?.pricing));
        queryClient.setQueryData(cartKey, response);
        queryClient.invalidateQueries({ queryKey: [...SERVICE_CART_QUERY_KEY, 'count'] });
      }
      setError('');
    } catch {
      return;
    }
    await Promise.all([
      queryClient.refetchQueries({ queryKey: [...SERVICE_CHECKOUT_QUERY_KEY, 'cart-totals', userId], type: 'active' }),
      queryClient.refetchQueries({ queryKey: ['service-booking', 'cart-summary'], type: 'active' }),
    ]);
  }, [cartKey, queryClient, userId]);
  useServiceAutoRefresh(revalidateCart, { intervalMs: null, enabled: isAuthenticated && !loading && busyItemId === null });

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  useEffect(() => {
    if (loading) return;
    headerEntrance.setValue(0);
    Animated.timing(headerEntrance, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [headerEntrance, loading]);

  const onRemove = useCallback(async (item: ServiceCartItem) => {
    try {
      setBusyItemId(item.id as any);

      if (item.isBundle && item.bundle_items && item.bundle_items.length > 0) {
        // Removing any one bundle item deletes the whole bundle server-side
        // (see serviceCartModel.removeItem) — calling this per item in
        // parallel just races duplicate deletes against an already-removed
        // row, producing spurious 404s. One call is enough.
        await removeServiceCartItem(item.bundle_items[0].id);
      } else {
        await removeServiceCartItem(item.id as number);
      }

      await loadCart();
    } catch {
      await loadCart();
    } finally {
      setBusyItemId(null);
    }
  }, [loadCart]);

  // All money comes from the server's checkout preview (no coins here: the
  // customer chooses RP redemption once, on Review & Pay).
  const cartSignature = items.map(item => `${item.id}:${item.variant_id ?? ''}`).join(',');
  const selection = useCartSelection(items.map(item => String(item.id)));
  const cartIds = items.filter(item => selection.checked(String(item.id))).flatMap(item =>
    item.isBundle ? (item.bundle_items ?? []).map(line => Number(line.id)) : [Number(item.id)]);
  const validSelection = cartIds.length > 0 && cartIds.length <= 100 && cartIds.every(id => Number.isSafeInteger(id) && id > 0);
  const totalsQuery = useQuery({
    // Keyed by account and the exact cart lines: after a removal the old totals are never
    // shown (no placeholder from a previous cart); the bill reappears with the new server totals.
    queryKey: [...SERVICE_CHECKOUT_QUERY_KEY, 'cart-totals', userId, cartSignature, cartIds],
    queryFn: () => getCheckoutPreview(0, cartIds),
    enabled: isAuthenticated && validSelection,
    staleTime: 15 * 1000,
  });
  const serverSummary = (totalsQuery.data as { data?: { summary?: Record<string, unknown> } } | undefined)?.data?.summary ?? null;
  const money = (value: unknown) => {
    const n = Number(String(value ?? '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : 0;
  };
  const billRp = useMemo(() => parseCustomerRp(serverSummary?.rp) ?? (selection.all ? cartRp : null), [serverSummary?.rp, cartRp, selection.all]);
  const rpPrice = billRp?.rpAvailable ? formatInr(billRp.rpPrice) : null;
  const billBreakdown = useMemo(() => parseBillBreakdown(serverSummary?.bill), [serverSummary?.bill]);
  const billTotal = (serverSummary?.bill as { totals?: { final_payable?: unknown } } | undefined)?.totals?.final_payable;
  const totals = {
    subtotal: money(serverSummary?.item_total),
    discount: money(serverSummary?.discount),
    grandTotal: money(billTotal ?? serverSummary?.final_payable_amount ?? serverSummary?.total),
    earnCoins: getServiceBillEarnCoins(serverSummary),
  };

  // Same cart lines, new server total: a published price changed while the cart
  // was open. Tell the customer; Review & Pay confirms the final amount again.
  const [priceChanged, setPriceChanged] = useState(false);
  const lastTotal = useRef<{ signature: string; total: number } | null>(null);
  useEffect(() => {
    if (!serverSummary) return;
    const previous = lastTotal.current;
    if (previous && previous.signature === cartSignature && previous.total !== totals.grandTotal) setPriceChanged(true);
    if (previous && previous.signature !== cartSignature) setPriceChanged(false);
    lastTotal.current = { signature: cartSignature, total: totals.grandTotal };
  }, [cartSignature, serverSummary, totals.grandTotal]);

  // Booking details status per cart line (server matches drafts by cart_item_id).
  const bookingQuery = useQuery({
    queryKey: ['service-booking', 'cart-summary', cartSignature],
    queryFn: () => getBookingSummary({ source: 'cart' }),
    enabled: isAuthenticated && items.length > 0,
    staleTime: 0,
  });
  const bookingStatusByCartItem = useMemo(() => {
    const map = new Map<number, BookingStatus>();
    for (const line of bookingQuery.data?.items ?? []) if (line.cart_item_id) map.set(Number(line.cart_item_id), line.status);
    return map;
  }, [bookingQuery.data]);
  const statusFor = useCallback((item: ServiceCartItem): BookingStatus | null => {
    if (!bookingQuery.data) return null;
    const ids = item.isBundle ? (item.bundle_items ?? []).map((i: any) => Number(i.id)) : [Number(item.id)];
    const statuses = ids.map(id => bookingStatusByCartItem.get(id) ?? 'missing');
    if (statuses.every(status => status === 'complete')) return 'complete';
    return statuses.some(status => status === 'invalid') ? 'invalid' : 'missing';
  }, [bookingQuery.data, bookingStatusByCartItem]);

  const onContinueBooking = useCallback(() => {
    if (validSelection) navigation.navigate('BookingDetails', { mode: 'cart', cart_item_ids: cartIds });
  }, [navigation, validSelection, cartIds]);

  const showInitialSkeleton = loading;

  const renderItem = useCallback(({ item }: { item: ServiceCartItem }) => (
    <CartCard
      checkbox={
        <CartCheck
          iconOnly
          label={(item.isBundle ? 'Select bundle ' : 'Select ') + item.service_name}
          checked={selection.checked(String(item.id))}
          onPress={() => selection.toggle(String(item.id))}
        />
      }
      offer={item.offer}
      id={item.id}
      serviceName={item.service_name}
      variantName={item.variant_name}
      description={item.description}
      price={item.price}
      mrp={item.mrp}
      imageUrl={item.imageUrl}
      documents={item.documents}
      isBundle={item.isBundle}
      pricing={item.pricing}
      priceMatchesCatalogue={item.priceMatchesCatalogue}

      bookingStatus={statusFor(item)}
      removing={busyItemId === item.id}
      onRemove={() => onRemove(item)} />
  ), [selection, busyItemId, onRemove, statusFor]);

  const keyExtractor = useCallback((item: ServiceCartItem, index: number) =>
    String(item.id ?? index), []);

  const listHeader = useMemo(() => (
    <Animated.View
      style={[
        styles.listHeader,
        {
          opacity: headerEntrance,
          transform: [{
            translateY: headerEntrance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }),
          }],
        },
      ]}
    >
      <View style={styles.listHeaderTitleRow}>
        <Text accessibilityRole="header" style={[styles.listHeaderTitle, { color: servicesTheme.colors.text }]}>
          Your services
        </Text>
      </View>

    </Animated.View>
  ), [headerEntrance, servicesTheme.colors.text]);

  const footer = useMemo(() => (
    <>
      <ServiceCardPressable
        style={[styles.addMore, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border }]}
        onPress={() => navigation.navigate('Home')}
        accessibilityLabel="Add another service"
      >
        <View style={[styles.addMoreIcon, { backgroundColor: servicesTheme.colors.iconBg }]}>
          <MaterialIcons name="add" size={20} color={servicesTheme.colors.primaryDark} />
        </View>
        <View style={styles.addMoreCopy}>
          <Text style={[styles.addMoreTitle, { color: servicesTheme.colors.text }]}>Add another service</Text>

        </View>
        <MaterialIcons name="chevron-right" size={22} color={servicesTheme.colors.muted} />
      </ServiceCardPressable>
      {priceChanged && serverSummary ? (
        <Text testID="cart-price-changed" accessibilityRole="alert" style={[styles.priceNotice, { color: servicesTheme.colors.textStrong, backgroundColor: servicesTheme.colors.primarySoft }]}>
          Prices in your cart were updated. Please review the new total before you pay.
        </Text>
      ) : null}
      {serverSummary ? (
        <ServiceBillCard
          itemTotal={totals.subtotal}
          discount={totals.discount}
          total={totals.grandTotal}
          earnCoins={totals.earnCoins}
          rpOffer={billRp && rpPrice ? { amount: rpPrice, coins: billRp.rpRedeemCoins, limitedByWallet: billRp.limitedByWallet } : null}
          breakdown={billBreakdown}
          footnote="Add booking details next. Apply RP coins to this bill on Review & Pay."
        />
      ) : null}
      {!serverSummary && totalsQuery.isError ? (
        <Text style={[styles.totalsNote, { color: servicesTheme.colors.muted }]}>Could not load selected totals. Pull down to refresh.</Text>
      ) : null}
      <View style={styles.listBottomSpace} />
    </>
  ), [billBreakdown, billRp, rpPrice, navigation, priceChanged, serverSummary, servicesTheme.colors.primarySoft, servicesTheme.colors.textStrong, servicesTheme.colors.border, servicesTheme.colors.iconBg, servicesTheme.colors.muted, servicesTheme.colors.primaryDark, servicesTheme.colors.surface, servicesTheme.colors.text, totals.discount, totals.earnCoins, totals.grandTotal, totals.subtotal, totalsQuery.isError]);

  if (!loading && !error && !refreshing && items.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
        <ScreenHeader title={translateUi('common:cart')} onBackPress={() => navigation.goBack()} />
        <EmptyCart
          variant="services"
          onBrowse={() => navigation.goBack()}
          message={translateUi('services:emptyCart')}
        />
      </View>
    );
  }

  if (showInitialSkeleton) {
    return (
      <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
        <ScreenHeader title={translateUi('common:cart')} onBackPress={() => navigation.goBack()} />
        <ScrollView contentContainerStyle={[styles.skeletonScrollContent, { paddingBottom: stickyCTA.scrollContentPaddingBottom }]}>
          <SkeletonBox pulse={pulse} width="100%" height={98} borderRadius={14} />
          <SkeletonBox pulse={pulse} width="100%" height={118} borderRadius={14} style={styles.skeletonGap} />
          <SkeletonBox pulse={pulse} width="100%" height={118} borderRadius={14} style={styles.skeletonGap} />
          <SkeletonBox pulse={pulse} width="100%" height={132} borderRadius={14} style={styles.skeletonGap} />
          <SkeletonBox pulse={pulse} width="100%" height={56} borderRadius={14} style={styles.skeletonGapLg} />
        </ScrollView>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
        <ScreenHeader title={translateUi('common:cart')} onBackPress={() => navigation.goBack()} />
        <View style={styles.centeredWrap}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={[styles.retryButton, { backgroundColor: servicesTheme.colors.textStrong }]} onPress={() => loadCart()}>
            <Text style={styles.retryText}>{translateUi('common:retry')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
      <ScreenHeader title={translateUi('common:cart')} onBackPress={() => navigation.goBack()} compact />

      <FlatList
        data={items}
        ListHeaderComponent={<View>{listHeader}<SelectAll selection={selection} total={items.length} /></View>}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListFooterComponent={footer}
        contentContainerStyle={{ paddingBottom: stickyCTA.ctaHeight + 10 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadCart(true)} />
        }
        removeClippedSubviews
        windowSize={7}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        showsVerticalScrollIndicator={false}
      />

      <ServiceBottomBar
        price={serverSummary ? formatInr(String(totals.grandTotal)) ?? null : null}
        caption="Total"
        label="Continue Booking"
        disabled={!validSelection || !serverSummary || totalsQuery.isError || totalsQuery.isFetching || refreshing || busyItemId !== null}
        onPress={onContinueBooking}
        bottomOffset={stickyCTA.bottomOffset}
        onLayout={stickyCTA.onCtaLayout}
      />
    </View>
  );
}

export default CartScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  skeletonScrollContent: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 24 },
  skeletonGap: { marginTop: 14 },
  skeletonGapLg: { marginTop: 20 },
  wrapper: { paddingHorizontal: 14, marginTop: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  headerText: { fontSize: 15, fontWeight: '600', color: '#111' },
  viewAllText: { fontSize: 14, fontWeight: '600', color: '#7135C4' },
  listBottomSpace: { height: 12 },
  priceNotice: { marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, fontSize: 13, lineHeight: 18 },
  listHeader: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  listHeaderTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listHeaderTitle: { fontSize: 16, fontWeight: '700' },
  addMore: { marginHorizontal: 14, marginTop: 10, borderWidth: 1, borderRadius: 14, minHeight: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10 },
  addMoreIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  addMoreCopy: { flex: 1 },
  addMoreTitle: { fontSize: 14, fontWeight: '700' },
  totalsNote: { fontSize: 12.5, textAlign: 'center', marginHorizontal: 16, marginTop: 8, color: '#6B7280' },
  centeredWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  errorText: { fontSize: 14, color: '#B91C1C', textAlign: 'center', marginBottom: 14 },
  retryButton: { backgroundColor: '#111827', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: '#FFF', fontWeight: '700' },
});
