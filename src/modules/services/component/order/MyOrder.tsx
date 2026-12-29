import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import FilterBottomSheet from "../../../ecommerce/components/order/FilterBottomSheet";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

import Coin from "../../../../assets/product/rewards.svg";
import { useAuth } from "../../../common/auth/context/AuthContext";
import type { HomeStackParamList } from "../../navigation/type";
import {
  getMyServiceOrders,
  type OrdersResponse,
  type ServiceOrder,
} from "../../api/OrderAPI";
import { useServicesTheme } from "../../utils/useServicesTheme";
import { useServiceAutoRefresh } from "../../hooks/useServiceAutoRefresh";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const TIME_FILTERS = [
  { value: "", label: "All time" },
  { value: "30days", label: "Last 30 days" },
  { value: "3months", label: "Last 3 months" },
  { value: "6months", label: "Last 6 months" },
];

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending_payment", label: "Payment Pending" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

// Customer labels for the backend's service order statuses (no new statuses invented).
const STATUS_META: Record<string, { color: string; label: string }> = {
  pending_payment: { color: "#D97706", label: "Payment Pending" },
  payment_done: { color: "#16A34A", label: "Booking Confirmed" },
  documents_pending: { color: "#D97706", label: "Documents Pending" },
  pending_documents: { color: "#D97706", label: "Documents Pending" },
  documents_uploaded: { color: "#7236BC", label: "Documents Uploaded" },
  in_progress: { color: "#2563EB", label: "In Progress" },
  completed: { color: "#16A34A", label: "Completed" },
  cancelled: { color: "#DC2626", label: "Cancelled" },
};

const NAVY = "#6026B5";
type ServicesTheme = ReturnType<typeof useServicesTheme>;

const toTitleCase = (value?: string) => {
  if (!value) return "Order Confirmed";
  return value
    .replace(/[_-]/g, " ")
    .split(" ")
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

const formatDisplayDate = (value?: string) => {
  if (!value) return undefined;
  const normalized = value.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

function getServiceImage(order: ServiceOrder) {
  const direct = order.items.find(item => item.image_url)?.image_url;
  if (direct) return direct;

  for (const bundle of order.bundles) {
    const image = bundle.items.find(item => item.image_url)?.image_url;
    if (image) return image;
  }

  return "";
}

function getServiceTitle(order: ServiceOrder) {
  const previewName = order.preview?.[0]?.name;
  if (previewName) return previewName;

  const firstItem = order.items?.[0] || order.bundles?.[0]?.items?.[0];
  return firstItem?.service_name || "Service Order";
}

function getServiceSubtitle(order: ServiceOrder) {
  const totalItems = Number(order.summary?.total_items || 0);
  const totalBundles = Number(order.summary?.total_bundles || 0);
  const parts: string[] = [];

  if (totalItems > 0) {
    parts.push(`${totalItems} ${totalItems === 1 ? "service" : "services"}`);
  }
  if (totalBundles > 0) {
    parts.push(`${totalBundles} ${totalBundles === 1 ? "bundle" : "bundles"}`);
  }

  return parts.join(" | ");
}

function getOrderCoins(order: ServiceOrder) {
  const raw =
    (order as any).reward_coins_earned ??
    (order as any).reward_points ??
    (order as any).coins ??
    0;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

function getSummaryValue(summary: OrdersResponse["summary"] | null, keys: string[]) {
  if (!summary) return 0;

  for (const key of keys) {
    const value = Number((summary as any)[key]);
    if (Number.isFinite(value)) return value;
  }

  return 0;
}

function ServiceOrderRow({
  order,
  onPress,
  servicesTheme,
}: {
  order: ServiceOrder;
  onPress: () => void;
  servicesTheme: ServicesTheme;
}) {
  const meta = STATUS_META[order.status] || {
    color: "#6B7280",
    label: toTitleCase(order.status),
  };
  const image = getServiceImage(order);
  const title = getServiceTitle(order);
  const subtitle = getServiceSubtitle(order);
  const coins = getOrderCoins(order);
  const extraCount = Math.max(0, (order.preview?.length || 1) - 1);

  return (
    <TouchableOpacity activeOpacity={0.82} onPress={onPress}>
      <View style={[styles.orderCard, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.borderSoft }]}>
        <View style={[styles.imageWrap, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
          {image ? (
            <Image source={{ uri: image }} style={styles.orderImage} />
          ) : (
            <MaterialCommunityIcons name="briefcase-outline" size={26} color={servicesTheme.colors.primary} />
          )}
          {extraCount > 0 ? (
            <View style={styles.extraBadge}>
              <Text style={styles.extraBadgeText}>+{extraCount}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.orderCenter}>
          <Text style={[styles.statusText, { color: order.status === "documents_uploaded" ? servicesTheme.colors.primary : meta.color }]} numberOfLines={1}>
            {meta.label.toUpperCase()}
          </Text>
          <View style={styles.titleRow}>
            <Text style={[styles.brandText, { color: servicesTheme.colors.textStrong }]} numberOfLines={2}>
              {title}
            </Text>
          </View>
          <View style={styles.metaWrap}>
            <Text style={[styles.metaText, { color: servicesTheme.colors.muted }]} numberOfLines={1}>
              Order ID: {order.parent_order_id.slice(0, 8).toUpperCase()}
            </Text>
            <Text style={[styles.metaText, { color: servicesTheme.colors.muted }]} numberOfLines={1}>
              {[formatDisplayDate(order.created_at), subtitle].filter(Boolean).join(" | ")}
            </Text>
          </View>
          <Text style={[styles.actionText, { color: servicesTheme.colors.primary }]}>
            {Number(order.offer_item_count) > 0 ? `${order.offer_item_count} on offer · ` : ''}
            View Order
          </Text>
        </View>

        <View style={styles.orderRight}>
          <Text style={[styles.priceText, { color: servicesTheme.colors.textStrong }]}>
            {"\u20B9"}{Number(order.total_amount || 0).toLocaleString("en-IN")}
          </Text>
          {coins > 0 ? (
            <View style={styles.coinRow}>
              <Coin width={13} height={13} />
              <Text style={[styles.coinText, { color: servicesTheme.colors.primary }]}>+{coins}</Text>
            </View>
          ) : null}
          <MaterialCommunityIcons name="chevron-right" size={24} color={servicesTheme.colors.subtle} />
        </View>
      </View>

    </TouchableOpacity>
  );
}

export default function MyOrder() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>();
  const servicesTheme = useServicesTheme();
  const { isAuthenticated } = useAuth();

  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [summaryData, setSummaryData] = useState<OrdersResponse["summary"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Newest request wins: a background refresh never overwrites a newer search or filter.
  const ordersGeneration = useRef(0);

  const loadOrders = useCallback(
    async (pageNum = 1, append = false) => {
      const ticket = ++ordersGeneration.current;
      if (!isAuthenticated) {
        setOrders([]);
        setLoading(false);
        return;
      }

      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      setError("");

      try {
        const res = await getMyServiceOrders({
          page: pageNum,
          limit: 10,
          search: searchQuery,
          status: statusFilter,
          timeFilter,
        });
        if (ticket !== ordersGeneration.current) return;

        if (res.success) {
          const fetched = res.orders || [];
          setOrders(prev => (append ? [...prev, ...fetched] : fetched));
          setSummaryData(res.summary || null);
          setTotalPages(res.totalPages || 1);
          setPage(pageNum);
        } else if (!append) {
          setOrders([]);
          setSummaryData(null);
        }
      } catch (err: any) {
        setError(err?.message || "Failed to load orders");
        if (!append) setOrders([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isAuthenticated, searchQuery, statusFilter, timeFilter],
  );

  /**
   * Silent status refresh of the first page (payment, documents, processing,
   * refunds). Rows already on screen are updated in place and new orders are
   * added on top, so pagination and filters are kept; failures keep the list.
   */
  const refreshOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    const ticket = ++ordersGeneration.current;
    const res = await getMyServiceOrders({ page: 1, limit: 10, search: searchQuery, status: statusFilter, timeFilter }).catch(() => null);
    if (ticket !== ordersGeneration.current || !res?.success) return;
    const fetched = res.orders || [];
    setOrders(prev => {
      const byId = new Map(fetched.map(order => [order.parent_order_id, order]));
      const updated = prev.map(order => byId.get(order.parent_order_id) ?? order);
      const known = new Set(prev.map(order => order.parent_order_id));
      const next = [...fetched.filter(order => !known.has(order.parent_order_id)), ...updated];
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
    setSummaryData(prev => (JSON.stringify(prev) === JSON.stringify(res.summary || null) ? prev : res.summary || null));
  }, [isAuthenticated, searchQuery, statusFilter, timeFilter]);
  useServiceAutoRefresh(refreshOrders, { enabled: isAuthenticated && !loading && !loadingMore });

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => loadOrders(1), 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [loadOrders]);

  const summary = useMemo(() => {
    const coinsFromSummary = getSummaryValue(summaryData, [
      "totalCoinsEarned",
      "total_reward_coins",
      "reward_coins_earned",
      "coins_earned",
      "total_coins",
    ]);
    const savingsFromSummary = getSummaryValue(summaryData, [
      "totalSavings",
      "total_savings",
      "savings",
      "reward_discount",
      "total_reward_discount",
    ]);
    const visibleCoins = orders.reduce((sum, order) => sum + getOrderCoins(order), 0);

    return {
      totalCoinsEarned: coinsFromSummary || visibleCoins,
      totalSavings: savingsFromSummary,
    };
  }, [orders, summaryData]);

  const loadMore = () => {
    if (!loadingMore && page < totalPages) {
      loadOrders(page + 1, true);
    }
  };

  const renderHeader = () => (
    <View style={[styles.headerContent, { backgroundColor: servicesTheme.colors.background }]}>
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.borderSoft }]}>
          <View style={[styles.statIcon, { borderColor: servicesTheme.colors.border }]}>
            <Coin width={20} height={20} />
          </View>
          <Text style={[styles.statValue, { color: servicesTheme.colors.textStrong }]}>
            {summary.totalCoinsEarned.toLocaleString("en-IN")}
          </Text>
          <Text style={[styles.statLabel, { color: servicesTheme.colors.muted }]}>RP points earned</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.borderSoft }]}>
          <View style={[styles.statIcon, { borderColor: servicesTheme.colors.border }]}>
            <MaterialCommunityIcons name="piggy-bank-outline" size={20} color={servicesTheme.colors.primary} />
          </View>
          <Text style={[styles.statValue, { color: servicesTheme.colors.textStrong }]}>
            {"\u20B9"}{summary.totalSavings.toLocaleString("en-IN")}
          </Text>
          <Text style={[styles.statLabel, { color: servicesTheme.colors.muted }]}>Total savings</Text>
        </View>
      </View>

      <View style={styles.searchRow}>
        <View style={[styles.searchBox, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={servicesTheme.colors.muted} />
          <TextInput
            placeholder={translateUi('common:searchOrders')}
            placeholderTextColor={servicesTheme.colors.subtle}
            style={[styles.searchInput, { color: servicesTheme.colors.text }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <MaterialCommunityIcons name="close-circle" size={18} color={servicesTheme.colors.subtle} />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.filterBtn, { borderColor: servicesTheme.colors.border, backgroundColor: servicesTheme.colors.surface }]}
          onPress={() => setIsFilterVisible(true)}
          activeOpacity={0.78}
        >
          <MaterialCommunityIcons name={timeFilter || statusFilter ? "filter-check-outline" : "tune-variant"} size={20} color={servicesTheme.colors.primary} />
          <Text style={[styles.filterText, { color: servicesTheme.colors.primary }]}>{translateUi('common:filters')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEmpty = () => {
    if (loading) {
      return (
        <ActivityIndicator size="large" color={servicesTheme.colors.primary} style={styles.loadingIndicator} />
      );
    }

    if (error) {
      return (
        <View style={styles.stateWrap}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadOrders(1)}>
            <Text style={styles.retryText}>{translateUi('common:tryAgain')}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return <Text style={[styles.emptyText, { color: servicesTheme.colors.muted }]}>{translateUi('common:noOrders')}</Text>;
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
      <View style={[styles.heading, { backgroundColor: servicesTheme.colors.surface, borderBottomColor: servicesTheme.colors.divider }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          style={styles.backBtn}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={servicesTheme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headingTitle, { color: servicesTheme.colors.textStrong }]}>{translateUi('common:myOrders')}</Text>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.helpBtn, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border }]}
          onPress={() => navigation.navigate("HelpForm", { context: "services" })}
        >
          <MaterialCommunityIcons
            name="headset"
            size={16}
            color={servicesTheme.colors.primary}
            style={styles.helpIcon}
          />
          <Text style={[styles.helpText, { color: servicesTheme.colors.primary }]}>{translateUi('common:help')}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={loading || error ? [] : orders}
        keyExtractor={item => item.parent_order_id}
        ListHeaderComponent={renderHeader()}
        ListEmptyComponent={renderEmpty}
        renderItem={({ item }) => (
          <ServiceOrderRow
            order={item}
            servicesTheme={servicesTheme}
            onPress={() =>
              navigation.navigate("ServiceOrderDetail", {
                parent_order_id: item.parent_order_id,
              })
            }
          />
        )}
        contentContainerStyle={[styles.listContent, { backgroundColor: servicesTheme.colors.background }]}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator size="small" color={servicesTheme.colors.primary} style={styles.footerLoader} />
          ) : orders.length > 0 && page >= totalPages ? (
            <Text style={[styles.noMoreText, { color: servicesTheme.colors.muted }]}>No More Orders</Text>
          ) : null
        }
      />

      <FilterBottomSheet
        timeOptions={TIME_FILTERS}
        statusOptions={STATUS_FILTERS}
        resetTime=""
        visible={isFilterVisible}
        currentTime={timeFilter}
        currentStatus={statusFilter}
        onClose={() => setIsFilterVisible(false)}
        onApply={(time, status) => {
          setTimeFilter(time);
          setStatusFilter(status);
          setIsFilterVisible(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  heading: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    backgroundColor: "#FFFFFF",
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headingTitle: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
  },
  helpBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  helpIcon: {
    marginRight: 4,
  },
  helpText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#7135C4",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 40,
    backgroundColor: "#FFFFFF",
  },
  headerContent: {
    backgroundColor: "#FFFFFF",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1E5DB",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#333333",
  },
  filterBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  filterText: {
    fontSize: 14,
    color: "#666666",
    fontWeight: "500",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  statCard: {
    width: "48%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6E6E6",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 78,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: Platform.OS === "ios" ? "700" : "600",
    marginTop: 3,
    textAlign: "center",
    lineHeight: Platform.OS === "ios" ? 18 : 16,
    includeFontPadding: false,
  },
  statIcon: {
    width: 36, height: 36, borderWidth: 1, borderRadius: 18,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
  },
  orderCard: {

    marginBottom: 10,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: "row",
    padding: 14,
    backgroundColor: "#FFFFFF",
  },
  imageWrap: {
    alignItems: "center",
    justifyContent: "center",
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#F3F4F6",
  },
  orderImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    resizeMode: "contain",
  },
  extraBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: NAVY,
    paddingHorizontal: 4,
  },
  extraBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  orderCenter: {
    flex: 1,
    minWidth: 0,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 2,
  },
  titleRow: {
    marginBottom: 4,
    flexDirection: "row",
    gap: 5,
  },
  brandText: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    fontWeight: "700",
  },
  metaWrap: {
    marginBottom: 4,
    gap: 2,
  },
  metaText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  actionText: {
    fontSize: 13,
    color: "#2563EB",
    fontWeight: "500",
  },
  orderRight: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginLeft: 8,
  },
  priceText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: "700",
    color: "#16A34A",
  },
  coinRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  coinText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#7135C4",
  },
  loadingIndicator: {
    marginTop: 40,
  },
  footerLoader: {
    marginVertical: 18,
  },
  noMoreText: {
    textAlign: "center",
    marginTop: 18,
    color: "#777777",
    fontWeight: "600",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    color: "#777777",
  },
  stateWrap: {
    alignItems: "center",
    marginTop: 40,
  },
  errorText: {
    color: "#DC2626",
    fontSize: 14,
    marginBottom: 12,
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: NAVY,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

});
