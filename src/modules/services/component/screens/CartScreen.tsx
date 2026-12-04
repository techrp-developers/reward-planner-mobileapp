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

const serviceCartItemsQueryKey = SERVICE_CART_QUERY_KEY;

type NavProps = NativeStackNavigationProp<HomeStackParamList>;

import { getAppliedOffer } from '../../../common/order/appliedOffer';
import { parseCustomerPricing, parseCustomerRp } from '../../utils/customerPricing';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import { RpPriceTag } from '../common/ServicePriceDisplay';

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

const sumBundleItemPrices = (items: any[], fields: string[]): number => {
  return items.reduce((total, item) => {
    const field = fields.find((key) => item?.[key] !== undefined && item?.[key] !== null);
    return total + parseMoney(field ? item?.[field] : 0);
  }, 0);
};

// const parsePositiveId = (value: unknown): number | null => {
//   const parsed = Number(value);
//   return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
// };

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
    const selectedItemsTotal = sumBundleItemPrices(bundleItems, ['price']);
    const selectedItemsMrp = sumBundleItemPrices(bundleItems, [
      'individual_price',
      'mrp',
      'original_price',
      'price',
    ]);
    const displayPrice = selectedItemsTotal || parseMoney(bundle.bundle_total);
    const displayMrp = selectedItemsMrp || displayPrice;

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
      mrp: Math.max(displayMrp, displayPrice),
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
      pricing: parseCustomerPricing(item.customer_pricing),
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
  const stickyCTA = useStickyBottomCTA();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const pulse = useRef(new Animated.Value(0)).current;
  const cachedCartItems = useMemo(() => {
    const cached = queryClient.getQueryData(serviceCartItemsQueryKey);
    return cached ? normalizeCartItems(cached) : [];
  }, [queryClient]);
  const [items, setItems] = useState<ServiceCartItem[]>(cachedCartItems);
  // Cart-level RP Price from the server (data.pricing); informational, applied on Review & Pay.
  const [cartRp, setCartRp] = useState(() => parseCustomerRp((queryClient.getQueryData(serviceCartItemsQueryKey) as any)?.pricing));
  const [loading, setLoading] = useState(cachedCartItems.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | number | null>(null);
  const [error, setError] = useState('');

  // const syncCartInBackground = useCallback(() => {
  //   queryClient
  //     .prefetchQuery({
  //       queryKey: serviceCartItemsQueryKey,
  //       queryFn: getServiceCartItems,
  //       staleTime: TEN_MINUTES,
  //     })
  //     .catch(() => {
  //       // Ignore prefetch failures and keep the visible cart flow responsive.
  //     });
  // }, [queryClient]);

  const loadCart = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(items.length === 0);
      }

      const response = await getServiceCartItems();
      const normalized = normalizeCartItems(response);

      setItems(normalized);
      setCartRp(parseCustomerRp((response as any)?.pricing));
      queryClient.setQueryData(serviceCartItemsQueryKey, response);
      // Prefix-invalidate so the count subkey ([...key, 'count']) used by
      // useServiceCartCount also refetches — setQueryData only updates the
      // exact key and does not propagate to sub-keys on its own.
      queryClient.invalidateQueries({ queryKey: serviceCartItemsQueryKey });
      setError('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch cart items.';
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [items.length, queryClient]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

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
  const totalsQuery = useQuery({
    queryKey: [...SERVICE_CHECKOUT_QUERY_KEY, 'cart-totals', cartSignature],
    queryFn: () => getCheckoutPreview(0),
    enabled: isAuthenticated && items.length > 0,
    staleTime: 15 * 1000,
    placeholderData: previous => previous,
  });
  const serverSummary = (totalsQuery.data as { data?: { summary?: Record<string, unknown> } } | undefined)?.data?.summary ?? null;
  const money = (value: unknown) => {
    const n = Number(String(value ?? '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : 0;
  };
  const totals = {
    subtotal: money(serverSummary?.item_total),
    discount: money(serverSummary?.discount),
    grandTotal: money(serverSummary?.final_payable_amount ?? serverSummary?.total),
    earnCoins: money(serverSummary?.earn_coins),
  };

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
    navigation.navigate('BookingDetails', { mode: 'cart' });
  }, [navigation]);

  const showInitialSkeleton = loading;

  const renderItem = useCallback(({ item }: { item: ServiceCartItem }) => (
    <CartCard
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
  ), [busyItemId, onRemove, statusFor]);

  const keyExtractor = useCallback((item: ServiceCartItem, index: number) =>
    String(item.id ?? index), []);

  const footer = useMemo(() => (
    <>
      {/* ── Coupons & Offers (temporarily disabled) ──────────────────────
      <View style={styles.wrapper}>
        <View style={styles.headerRow}>
          <Text style={styles.headerText}>Coupons and Offers</Text>
          <TouchableOpacity onPress={() => setShowAllCoupons(p => !p)}>
            <Text style={styles.viewAllText}>{showAllCoupons ? 'Hide' : 'View All'}</Text>
          </TouchableOpacity>
        </View>
        <CouponsSection coupons={showAllCoupons ? SERVICE_COUPONS : SERVICE_COUPONS.slice(0, 1)} />
      </View>
      ── end Coupons & Offers ───────────────────────────────────────── */}
      <TouchableOpacity style={styles.addMore} onPress={() => navigation.navigate('Home')} accessibilityRole="button">
        <Text style={[styles.addMoreText, { color: servicesTheme.colors.primary }]}>+ Add More Services</Text>
      </TouchableOpacity>
      {serverSummary ? (
        <ServiceBillCard
          itemTotal={totals.subtotal}
          discount={totals.discount}
          total={totals.grandTotal}
          footnote="Add booking details next. Choose your address and RP coins on Review & Pay."
        />
      ) : null}
      {serverSummary && cartRp?.rpAvailable && cartRp.rpPrice ? (
        <View style={[styles.rpBox, { borderColor: servicesTheme.isDark ? '#4A3218' : '#FCDDBA', backgroundColor: servicesTheme.isDark ? '#2A1E10' : '#FFF6EC' }]}>
          <RpPriceTag
            rp={{ amount: formatInr(cartRp.rpPrice) ?? '', coins: cartRp.rpRedeemCoins, benefit: formatInr(cartRp.rpBenefit), conditional: true }}
            size="md"
          />
          <Text style={[styles.rpBoxNote, { color: servicesTheme.colors.muted }]}>
            Uses up to {cartRp.rpRedeemCoins} RP coins{cartRp.limitedByWallet ? ' (limited by your wallet balance)' : ''}. You can apply them on Review & Pay.
          </Text>
        </View>
      ) : null}
      {!serverSummary && totalsQuery.isError ? (
        <Text style={[styles.totalsNote, { color: servicesTheme.colors.muted }]}>Totals will be confirmed on Review & Pay.</Text>
      ) : null}
      <View style={styles.listBottomSpace} />
    </>
  ), [cartRp, servicesTheme.isDark, navigation, serverSummary, servicesTheme.colors.muted, servicesTheme.colors.primary, totals.discount, totals.grandTotal, totals.subtotal, totalsQuery.isError]);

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
      <ScreenHeader title={translateUi('common:cart')} onBackPress={() => navigation.goBack()} />

      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListFooterComponent={footer}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: stickyCTA.scrollContentPaddingBottom }]}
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
        caption={`Total · ${items.length === 1 ? '1 service' : `${items.length} services`}`}
        label="Continue Booking"
        disabled={!serverSummary}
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
  scrollContent: { paddingBottom: 24 },
  skeletonScrollContent: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 24 },
  skeletonGap: { marginTop: 14 },
  skeletonGapLg: { marginTop: 20 },
  wrapper: { paddingHorizontal: 14, marginTop: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  headerText: { fontSize: 15, fontWeight: '600', color: '#111' },
  viewAllText: { fontSize: 14, fontWeight: '600', color: '#7C3AED' },
  listBottomSpace: { height: 12 },
  addMore: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  addMoreText: { fontSize: 14, fontWeight: '700' },
  rpBox: { marginHorizontal: 16, marginTop: 12, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  rpBoxNote: { fontSize: 12, marginTop: 4, lineHeight: 16 },
  totalsNote: { fontSize: 12.5, textAlign: 'center', marginHorizontal: 16, marginTop: 8, color: '#6B7280' },
  centeredWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  errorText: { fontSize: 14, color: '#B91C1C', textAlign: 'center', marginBottom: 14 },
  retryButton: { backgroundColor: '#111827', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: '#FFF', fontWeight: '700' },
});
