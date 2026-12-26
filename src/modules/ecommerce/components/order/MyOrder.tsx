import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

import OrderHeading from "../../constants/heading/OrderHeading";
import { HomeStackParamList } from "../../navigation/types";
import Coin from "../../../../assets/product/rewards.svg";
import OrderItemCard from "./OrderItemCard";
import FilterBottomSheet from "./FilterBottomSheet";
import { fetchHistory } from "../../api/OrderApi";
import { getProductImageUrl } from "../../api/ProductApi";
import { useAuth } from "../../../common/auth/context/AuthContext";
import { useAppTheme } from "../../../../theme/ThemeContext";


type Nav = NativeStackNavigationProp<HomeStackParamList>;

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

const toTitleCase = (value?: string) => {
    if (!value) return "Pending";
    return value
        .replace(/[_-]/g, " ")
        .split(" ")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
};

export default function MyOrder() {
  const { t: translateUi } = useTranslation('common');
    const navigation = useNavigation<Nav>();
    const { isAuthenticated } = useAuth();
    const { isDark, theme } = useAppTheme();

    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [timeFilter, setTimeFilter] = useState("30days");
    const [statusFilter, setStatusFilter] = useState("");
    const [isFilterVisible, setIsFilterVisible] = useState(false);
    const [summary, setSummary] = useState<{ totalCoinsEarned: number; totalSavings: number } | null>(null);
    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case "delivered":
                return "#16A34A";
            case "cancelled":
            case "rejected":
                return "#DC2626";
            case "partially_cancelled":
                return "#EA580C";
            case "partially_delivered":
                return "#D97706";
            case "pending":
            case "processing":
            case "shipped":
            case "out_for_delivery":
                return "#2563EB";
            default:
                return "#6B7280";
        }
    };
    const loadOrders = useCallback(async () => {
        if (!isAuthenticated) {
            setOrders([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        const res = await fetchHistory(1, {
            search: searchQuery || undefined,
            time_filter: timeFilter || undefined,
            status: statusFilter || undefined,
        });

        if (res?.success) {
            setOrders(res.orders || []);
            setSummary(res.summary || null);
        } else {
            setOrders([]);
            setSummary(null);
        }

        setLoading(false);
    }, [isAuthenticated, searchQuery, timeFilter, statusFilter]);

    useEffect(() => {
        const timer = setTimeout(loadOrders, 400); // debounce
        return () => clearTimeout(timer);
    }, [loadOrders]);

    return (
        <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
            <OrderHeading
                title={translateUi('common:myOrders')}
                onBackPress={() => navigation.goBack()}
                isDark={isDark}
            />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Stats */}
                <View style={styles.statsRow}>
                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={[styles.statIcon, { borderColor: theme.border }]}>
                            <Coin width={20} height={20} />
                        </View>
                        <Text style={[styles.statValue, { color: theme.text }]}>{summary?.totalCoinsEarned || 0}</Text>
                        <Text style={[styles.statLabel, { color: theme.text }]}>Points Earned{"\n"}Till Date</Text>
                    </View>

                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={[styles.statIcon, { borderColor: theme.border }]}>
                            <MaterialCommunityIcons name="piggy-bank-outline" size={20} color={theme.text} />
                        </View>
                        <Text style={[styles.statValue, { color: theme.text }]}>₹{summary?.totalSavings || 0}</Text>
                        <Text style={[styles.statLabel, { color: theme.text }]}>Total Savings{"\n"}Till Date</Text>
                    </View>
                </View>

                {/* Search + filter */}
                <View style={styles.searchRow}>
                    <View style={[styles.searchBox, { backgroundColor: isDark ? "#2A2A30" : "#EEEEEE" }]}>
                        <MaterialCommunityIcons name="magnify" size={22} color={theme.secondaryText} />
                        <TextInput
                            placeholder={translateUi('common:searchOrders')}
                            placeholderTextColor={theme.secondaryText}
                            style={[styles.searchInput, { color: theme.text }]}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            returnKeyType="search"
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={10}>
                                <MaterialCommunityIcons name="close" size={18} color={theme.secondaryText} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <TouchableOpacity
                        style={[styles.filterBtn, { borderColor: theme.text }]}
                        onPress={() => setIsFilterVisible(true)}
                        accessibilityLabel={translateUi('common:filters')}
                    >
                        <MaterialCommunityIcons name="tune-variant" size={20} color={theme.text} />
                    </TouchableOpacity>
                </View>

                {/* Orders */}
                {loading ? (
                    <ActivityIndicator size="large" color={theme.text} style={styles.loadingIndicator} />
                ) : orders.length === 0 ? (
                    <Text style={[styles.emptyText, { color: theme.secondaryText }]}>
                        {translateUi('common:noOrders')}
                    </Text>
                ) : (
                    orders.map((order) => (
                        (() => {
                            const statusText = toTitleCase(order?.status);
                            const orderRef = String(order?.order_ref || order?.order_id || "");
                            const itemCount = Number(order?.item_count || 0);

                            return (
                                <OrderItemCard
                                    key={order.order_id}
                                    image={
                                        order.image
                                            ? getProductImageUrl(order.image)
                                            : "https://via.placeholder.com/300x300/F3F4F6/9CA3AF?text=Product"
                                    }
                                    status={statusText}
                                    statusColor={getStatusColor(String(order?.status || statusText))}
                                    brand={order.brand || "Brand"}
                                    title={order.title || "Product"}
                                    rating={0}
                                    price={order.price || 0}
                                    rewardEarned={order.reward?.earned}
                                    orderRef={orderRef}
                                    orderedOn={formatDisplayDate(order.created_at)}
                                    itemCount={itemCount || undefined}
                                    offerItemCount={Number(order.offer_item_count || 0)}
                                    actionText="View Order"
                                    onPress={() =>
                                        navigation.navigate("OrderConfirmedScreen", {
                                            order_id: order.order_id,
                                        })
                                    }
                                />
                            );
                        })()
                    ))
                )}
            </ScrollView>

            <FilterBottomSheet
                visible={isFilterVisible}
                onClose={() => setIsFilterVisible(false)}
                currentTime={timeFilter}
                currentStatus={statusFilter}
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

    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 40,
    },
    /* Search */
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 18,
    },
    searchBox: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderRadius: 999,
        paddingHorizontal: 14,
        height: 46,
    },
    searchInput: {
        flex: 1,
        fontSize: 14.5,
        fontWeight: "600",
        paddingVertical: 0,
    },
    filterBtn: {
        width: 46,
        height: 46,
        borderRadius: 23,
        borderWidth: 1.5,
        alignItems: "center",
        justifyContent: "center",
    },

    /* Stats */
    statsRow: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 14,
    },
    statCard: {
        flex: 1,
        borderRadius: 18,
        borderWidth: StyleSheet.hairlineWidth,
        padding: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.07,
        shadowRadius: 12,
        elevation: 3,
    },
    statIcon: {
        width: 34,
        height: 34,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },
    statValue: {
        fontSize: 18,
        fontWeight: "800",
    },
    statLabel: {
        marginTop: 2,
        fontSize: 11.5,
        fontWeight: "700",
        lineHeight: 15,
    },

    /* Placeholder content */
    fakeContent: {
        marginTop: 40,
        padding: 20,
        borderRadius: 12,
        backgroundColor: "#F9FAFB",
    },

    fakeText: {
        color: "#666",
        textAlign: "center",
    },

    loadingIndicator: {
        marginTop: 40,
    },

    emptyText: {
        textAlign: "center",
        marginTop: 40,
        color: "#777",
    },
});
