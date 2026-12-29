import { isPaymentVerified } from "../utils/paymentStatus";
import EmployeeAds from '../../ads/EmployeeAds';
import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, TurboModuleRegistry, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import type { TurboModule } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteProp, useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import OrderHeading from "../constants/heading/OrderHeading";

import Product from "../../../assets/product/product(1).svg";
import { HomeStackParamList } from "../navigation/types";
import OrderStatusJourney, { OrderStatusItem } from "../../common/order/OrderStatusJourney";
import PriceDetailsCard from "../../common/order/PriceDetailsCard";
import OfferDetails from '../../common/order/OfferDetails';
import type { AppliedOffer } from '../../common/order/appliedOffer';
import InvoiceAndServiceBanner from "../../common/order/InvoiceAndServiceBanner";
import ProductCarousel from "../components/order/ProductCarousel";
import { fetchOrderDetails, OrderItemReturnRequest } from "../api/OrderApi";
import { fetchAllProducts, getProductImageUrl } from "../api/ProductApi";
import { useAppTheme } from "../../../theme/ThemeContext";
import { useCart } from "../context/CartContext";
import StickyBottomCTA from "../../../bottombar/StickyBottomCTA";
import { useStickyBottomCTA } from "../../../bottombar/hooks/useStickyBottomCTA";
import { ORDER_PAYMENT_FLOW_ROUTES } from "../../common/order/returnToModuleHome";

type Nav = NativeStackNavigationProp<HomeStackParamList>;
type OrderConfirmedRoute = RouteProp<HomeStackParamList, "OrderConfirmedScreen">;

type OrderDetailsResponse = {
    success: boolean;
    order?: {
        order_id: number;
        order_ref: string;
        status: string;
        cancellation_status?: string | null;
        total_amount: string | number;
        created_at: string;
        is_reward_credited?: boolean;
        cancellation_grace?: {
            active: boolean;
            minutes: number;
            courier_booking_eligible_at: string | null;
        };
    };
    address?: {
        type?: string;
        name?: string;
        phone?: string;
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        country?: string;
        zipcode?: string;
        landmark?: string;
    };
    items?: Array<{
        offer?: AppliedOffer | null;
        order_item_id: number;
        vendor_order_id?: number | null;
        shipment_id?: number | null;
        product_id: number;
        variant_id: number;
        product_name: string;
        brand_name?: string;
        image?: string;
        attributes?: Record<string, string>;
        quantity: number;
        price: string | number;
        item_total: number;
        reward_discount?: number;
        fulfillment_status?: string | null;
        shipping_status?: string | null;
        cancellation?: {
            can_request: boolean;
            status: string | null;
            refund_status: string | null;
            refund_amount: number | null;
            terminal: boolean;
        };
        feedback?: {
            can_submit: boolean;
            submitted: boolean;
            review_id: number | null;
        };
        open_box_delivery?: boolean;
        return_request?: OrderItemReturnRequest;
    }>;
    shipments?: Array<{
        vendor_id?: number;
        courier_name?: string;
        awb_number?: string | null;
        shipping_status?: string;
        shipping_charges?: number;
        label_url?: string | null;
        current_step?: number;
        steps?: Array<{
            key: string;
            label: string;
            completed: boolean;
            current: boolean;
        }>;
        timeline?: any[];
        expected_delivery_date?: string;
        special_state?: {
            type?: string;
            message?: string;
        } | null;
    }>;
    order_progress?: {
        current_step: number;
        status?: string;
        is_partial?: boolean;
        delivered_shipments?: number;
        total_shipments?: number;
        steps: Array<{
            key: string;
            label: string;
            completed: boolean;
            current: boolean;
        }>;
    };
    summary?: {
        item_total?: number;
        shipping_total?: number;
        reward_discount?: number;
        reward_coins_used?: number;
        reward_coins_earned?: number;
        reward_coins_potential?: number;
        order_total?: string | number;
    };
};

const formatDisplayDate = (value?: string) => {
    if (!value) return "-";
    const normalized = value.replace(" ", "T");
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
};

const formatDisplayTime = (value?: string | null) => {
    if (!value) return null;
    const normalized = value.replace(" ", "T");
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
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

export default function OrderConfirmedScreen() {
  const { t: translateUi } = useTranslation('common');
    const navigation = useNavigation<Nav>();
    const route = useRoute<OrderConfirmedRoute>();
    const { isDark, theme } = useAppTheme();
    const helpContext = navigation.getState().routeNames.map(String).includes('ServiceOrderDetail')
        ? 'services'
        : 'ecommerce';
    const handleHelpPress = useCallback(
        () => navigation.navigate('HelpForm', { context: helpContext }),
        [helpContext, navigation],
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [orderData, setOrderData] = useState<OrderDetailsResponse | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<any[]>([]);

    const { addItem } = useCart();
    const stickyCTA = useStickyBottomCTA({ tabBarAware: false });
    const scrollRef = useRef<ScrollView>(null);
    const summaryY = useRef(0);
    const [copied, setCopied] = useState(false);
    const copyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (copyTimeout.current) clearTimeout(copyTimeout.current);
    }, []);
    const [reordering, setReordering] = useState(false);

    const orderId = route.params?.order_id;
    const hasLoadedOnce = useRef(false);

    const loadOrderDetails = useCallback(async () => {
        if (!orderId) {
            setError("Order ID not found.");
            setLoading(false);
            return;
        }

        if (!hasLoadedOnce.current) {
            setLoading(true);
        }
        setError(null);

        const response = (await fetchOrderDetails(orderId)) as OrderDetailsResponse;
        if (response?.success) {
            setOrderData(response);
        } else if (!hasLoadedOnce.current) {
            setError("Unable to load order details.");
        }

        hasLoadedOnce.current = true;
        setLoading(false);
    }, [orderId]);

    useFocusEffect(
        useCallback(() => {
            loadOrderDetails();
        }, [loadOrderDetails])
    );

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const res = await fetchAllProducts();
                const allProducts = Array.isArray(res?.products) ? res.products : [];
                if (!allProducts.length) {
                    setRelatedProducts([]);
                    return;
                }

                const shuffled = [...allProducts].sort(() => Math.random() - 0.5);
                setRelatedProducts(shuffled.slice(0, 10));
            } catch {
                setRelatedProducts([]);
            }
        };

        loadProducts();
    }, []);

    const primaryShipment = orderData?.shipments?.[0];

    const fullAddress = [
        orderData?.address?.line1,
        orderData?.address?.line2,
        orderData?.address?.city,
        orderData?.address?.state,
        orderData?.address?.country,
        orderData?.address?.zipcode,
        orderData?.address?.landmark,
    ]
        .filter(Boolean)
        .join(", ");

    const orderStatuses: OrderStatusItem[] = useMemo(() => {
        const orderStatus = orderData?.order?.status?.toLowerCase();
        const shipmentSpecialState = orderData?.shipments?.find((shipment) => shipment.special_state)?.special_state;

        if (shipmentSpecialState?.type || orderStatus === "cancelled" || orderStatus === "rejected") {
            return [
                {
                    label: "Order placed",
                    date: formatDisplayDate(orderData?.order?.created_at),
                    completed: true,
                },
                {
                    label: toTitleCase(shipmentSpecialState?.type || orderStatus),
                    completed: true,
                },
            ];
        }

        const progress = orderData?.order_progress;
        if (progress?.steps) {
            return progress.steps.map((step, index) => ({
                label: step.label,
                completed: step.completed,
                current: step.current || index === progress.current_step,
                date: index === 0 ? formatDisplayDate(orderData?.order?.created_at) : undefined,
            }));
        }

        // Fallback to old logic if no progress
        const status = orderData?.order?.status?.toLowerCase() || "pending";
        const completedIndexMap: Record<string, number> = {
            pending: 0,
            processing: 1,
            "in transit": 2,
            "in-transit": 2,
            shipped: 2,
            "out for delivery": 3,
            "out-for-delivery": 3,
            delivered: 4,
        };

        const completedIndex = completedIndexMap[status] ?? 0;
        const createdDate = formatDisplayDate(orderData?.order?.created_at);

        return [
            {
                label: "Order Details",
                date: createdDate,
                completed: completedIndex >= 0,
            },
            {
                label: "Order in Progress",
                completed: completedIndex >= 1,
            },
            {
                label: "In Transit",
                completed: completedIndex >= 2,
            },
            {
                label: "Out for Delivery",
                completed: completedIndex >= 3,
            },
            {
                label: "Order Delivered",
                completed: completedIndex >= 4,
            },
        ];
    }, [orderData?.order?.created_at, orderData?.order?.status, orderData?.order_progress, orderData?.shipments]);

    const progressStatus = orderData?.order_progress?.status;

    const isCancelledOrder = useMemo(() => {
        const orderStatus = orderData?.order?.status?.toLowerCase();

        return (
            orderStatus === "cancelled" ||
            progressStatus === "cancelled" ||
            progressStatus === "partially_cancelled" ||
            orderData?.shipments?.some((shipment) =>
                shipment.shipping_status?.toLowerCase() === "cancelled" ||
                shipment.special_state?.type?.toLowerCase() === "cancelled"
            ) === true
        );
    }, [orderData?.order?.status, orderData?.shipments, progressStatus]);

    const journeyHeader = useMemo(() => {
        const orderStatus = orderData?.order?.status;
        const shipmentStatus = primaryShipment?.shipping_status || orderStatus;
        const specialMessage = primaryShipment?.special_state?.message;
        const delivered = orderData?.order_progress?.delivered_shipments ?? 0;
        const total = orderData?.order_progress?.total_shipments ?? 0;

        if (specialMessage) {
            return specialMessage;
        }

        if (orderStatus?.toLowerCase() === "cancelled") {
            return "Order cancelled";
        }

        if (orderStatus?.toLowerCase() === "rejected") {
            return "Order rejected";
        }

        if (orderStatus?.toLowerCase() === "delivered" || progressStatus === "delivered") {
            return "Order delivered";
        }

        if (progressStatus === "partially_delivered") {
            return `${delivered} of ${total} items delivered`;
        }

        if (progressStatus === "partially_cancelled") {
            return "Part of this order was cancelled";
        }

        if (progressStatus === "ndr") {
            return "Delivery attempt failed — action needed";
        }

        if (progressStatus === "rto") {
            return "Shipment is being returned to origin";
        }

        if (primaryShipment?.expected_delivery_date) {
            return `Arriving by ${formatDisplayDate(primaryShipment.expected_delivery_date)}`;
        }

        return `Status: ${toTitleCase(shipmentStatus)}`;
    }, [orderData?.order?.status, orderData?.order_progress, primaryShipment, progressStatus]);

    const itemTotal = Number(orderData?.summary?.item_total ?? 0);
    const shippingTotal = Number(orderData?.summary?.shipping_total ?? 0);
    const rewardDiscount = Number(orderData?.summary?.reward_discount ?? 0);
    const rewardCoinsUsed = Number(orderData?.summary?.reward_coins_used ?? 0);
    const rewardCoinsEarned = Number(orderData?.summary?.reward_coins_earned ?? 0);
    const rewardCoinsPotential = Number(orderData?.summary?.reward_coins_potential ?? 0);
    const isRewardCredited = Boolean(orderData?.order?.is_reward_credited);
    const orderTotal = Number(orderData?.summary?.order_total ?? orderData?.order?.total_amount ?? 0);

    const cancellationGrace = orderData?.order?.cancellation_grace;
    const cancellationWindowText = cancellationGrace?.active
        ? formatDisplayTime(cancellationGrace.courier_booking_eligible_at)
        : null;

    const openProductPage = (item: { product_id?: number | string; variant_id?: number | string } | undefined) => {
        const productId = Number(item?.product_id);
        if (!productId) return;
        navigation.navigate("ProductDescription", {
            productId,
            variantId: Number(item?.variant_id) || undefined,
        } as any);
    };

    const openReviewScreen = (item: NonNullable<OrderDetailsResponse["items"]>[number]) => {
        navigation.navigate("ReviewScreen", {
            product_id: Number(item.product_id),
            variant_id: Number(item.variant_id),
            order_id: Number(orderData?.order?.order_id),
            product_name: item.product_name,
            image: item.image ? getProductImageUrl(item.image) : undefined,
            delivered_on: orderData?.order?.created_at,
        });
    };

    const openItemCancelScreen = (item: NonNullable<OrderDetailsResponse["items"]>[number]) => {
        const title = [item.brand_name, item.product_name].filter(Boolean).join(" ");
        navigation.navigate("SelectItemCancellationReason", {
            orderItemId: Number(item.order_item_id),
            orderId: Number(orderData?.order?.order_id),
            orderRef: orderData?.order?.order_ref,
            productTitle: title,
            productWeight: item.attributes?.weight || item.attributes?.size || `Qty: ${item.quantity}`,
        });
    };

    const openItemCancellationStatus = (item: NonNullable<OrderDetailsResponse["items"]>[number]) => {
        navigation.navigate("ItemCancellationDetails", {
            orderItemId: Number(item.order_item_id),
        });
    };

    const openItemReturnScreen = (item: NonNullable<OrderDetailsResponse["items"]>[number], meta: string) => {
        navigation.navigate("ItemReturnRequest", {
            orderItemId: Number(item.order_item_id),
            orderId: Number(orderData?.order?.order_id),
            orderRef: orderData?.order?.order_ref,
            productTitle: [item.brand_name, item.product_name].filter(Boolean).join(" "),
            productMeta: meta,
            canReturn: Boolean(item.return_request?.can_return),
            canReplace: Boolean(item.return_request?.can_replace),
            windowEndsAt: item.return_request?.window_ends_at ?? null,
        });
    };

    const openItemReturnStatus = (item: NonNullable<OrderDetailsResponse["items"]>[number]) => {
        navigation.navigate("ItemReturnDetails", {
            orderItemId: Number(item.order_item_id),
        });
    };

    const orderRefText = orderData?.order?.order_ref || String(orderData?.order?.order_id ?? "");

    const handleCopyOrderId = () => {
        if (!orderRefText) return;
        try {
            // Use the native clipboard shipped with this React Native version.
            const clipboard = TurboModuleRegistry.getEnforcing<TurboModule & { setString(value: string): void }>("Clipboard");
            clipboard.setString(orderRefText);
            setCopied(true);
            if (copyTimeout.current) clearTimeout(copyTimeout.current);
            copyTimeout.current = setTimeout(() => setCopied(false), 1600);
        } catch {
            Alert.alert("Copy failed", "Could not copy the order ID.");
        }
    };

    const handleReorder = async () => {
        const items = orderData?.items ?? [];
        if (!items.length || reordering) return;
        try {
            setReordering(true);
            for (const it of items) {
                await addItem(it.product_id, it.variant_id, Math.max(1, Number(it.quantity) || 1));
            }
            navigation.navigate("Cart");
        } catch {
            Alert.alert("Reorder", "Could not add these items to your cart. Please try again.");
        } finally {
            setReordering(false);
        }
    };

    const handleViewSummary = () => {
        scrollRef.current?.scrollTo({ y: Math.max(summaryY.current - 12, 0), animated: true });
    };

    if (loading) {
        return (
            <SafeAreaView edges={["left", "right", "bottom"]} style={[styles.safe, { backgroundColor: isDark ? theme.background : "#F7F7F7" }]}>
                <OrderHeading
                    title={translateUi('common:myOrders')}
                    isDark={isDark}
                    showHelp={false}
                    interceptSystemBack
                    fallbackRouteNames={["MyOrder", "Home"]}
                    blockedPreviousRouteNames={ORDER_PAYMENT_FLOW_ROUTES}
                    onHelpPress={handleHelpPress}
                />
                <View style={styles.centeredState}>
                    <ActivityIndicator size="large" color={theme.text} />
                    <Text style={[styles.stateText, { color: theme.secondaryText }]}>Loading order details...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (error || !orderData?.order) {
        return (
            <SafeAreaView edges={["left", "right", "bottom"]} style={[styles.safe, { backgroundColor: isDark ? theme.background : "#F7F7F7" }]}>
                <OrderHeading
                    title={translateUi('common:myOrders')}
                    isDark={isDark}
                    showHelp={false}
                    interceptSystemBack
                    fallbackRouteNames={["MyOrder", "Home"]}
                    blockedPreviousRouteNames={ORDER_PAYMENT_FLOW_ROUTES}
                    onHelpPress={handleHelpPress}
                />
                <View style={styles.centeredState}>
                    <Text style={styles.errorText}>{error || "Unable to load order details."}</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={["left", "right", "bottom"]} style={[styles.safe, { backgroundColor: isDark ? theme.background : "#F7F7F7" }]}>
            <OrderHeading
                title={translateUi('common:myOrders')}
                isDark={isDark}
                showHelp={false}
                interceptSystemBack
                fallbackRouteNames={["MyOrder", "Home"]}
                blockedPreviousRouteNames={ORDER_PAYMENT_FLOW_ROUTES}
                onHelpPress={handleHelpPress}
            />

            <ScrollView
                ref={scrollRef}
                contentContainerStyle={[styles.scrollContent, { paddingBottom: stickyCTA.scrollContentPaddingBottom }]}
                showsVerticalScrollIndicator={false}
            >
                {/* Delivery Details */}
                <Text style={[styles.sectionHeading, { color: theme.text }]}>Delivery Details</Text>
                <View style={[styles.detailsBlock, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={styles.detailLine}>
                        <Text style={[styles.detailLabel, { color: theme.text }]}>Order ID: </Text>
                        <Text style={[styles.detailValue, { color: theme.text }]} selectable>{orderRefText}</Text>
                        <TouchableOpacity onPress={handleCopyOrderId} hitSlop={10} style={styles.copyBtn} accessibilityRole="button" accessibilityLabel={copied ? "Order ID copied" : "Copy order ID"}>
                            <MaterialCommunityIcons name={copied ? "check" : "content-copy"} size={16} color={theme.text} />
                        </TouchableOpacity>
                        {copied ? <Text style={[styles.copiedText, { color: theme.secondaryText }]}>Copied</Text> : null}
                    </View>
                    <View style={styles.detailLine}>
                        <Text style={[styles.detailLabel, { color: theme.text }]}>Ordered On: </Text>
                        <Text style={[styles.detailValue, { color: theme.text }]}>{formatDisplayDate(orderData.order.created_at)}</Text>
                    </View>
                    <View style={styles.detailLine}>
                        <Text style={[styles.detailLabel, { color: theme.text }]}>Items: </Text>
                        <Text style={[styles.detailValue, { color: theme.text }]}>{orderData.items?.length ?? 0}</Text>
                    </View>

                    <View style={[styles.detailDivider, { backgroundColor: theme.border }]} />

                    <View style={styles.detailLine}>
                        <Text style={[styles.detailLabel, { color: theme.text }]}>Order Total: </Text>
                        <Text style={[styles.detailValue, { color: theme.text }]}>₹{orderTotal}</Text>
                        <TouchableOpacity onPress={handleViewSummary} hitSlop={8} style={styles.summaryLink}>
                            <Text style={[styles.summaryLinkText, { color: isDark ? "#66B5FF" : "#0088FF" }]}>View Summary</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={styles.detailLine}>
                        <Text style={[styles.detailLabel, { color: theme.text }]}>Paid Via: </Text>
                        <Text style={[styles.detailValue, { color: theme.text }]}>
                            {toTitleCase(String((orderData.order as any)?.payment_method || (orderData.order as any)?.payment_mode || "Online"))}
                        </Text>
                    </View>

                    <View style={[styles.detailDivider, { backgroundColor: theme.border }]} />

                    <Text style={[styles.detailLabel, { color: theme.text }]}>Delivery Address:</Text>
                    <Text style={[styles.addressText, { color: theme.text }]}>
                        {orderData.address?.name ? `${orderData.address.name}
` : ""}
                        {fullAddress || "Address unavailable"}
                        {orderData.address?.phone ? `
${orderData.address.phone}` : ""}
                    </Text>
                </View>

                {/* Order Status Timeline */}
                {orderData.order.status?.toLowerCase() !== "delivered" && progressStatus !== "delivered" ? <OrderStatusJourney
                    headerText={journeyHeader}
                    statuses={orderStatuses}
                    tone={isCancelledOrder ? "danger" : "success"}
                /> : null}

                {orderData.items?.length ? (
                    <View style={[styles.reviewSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={styles.statusHeading}>
                            <View style={[styles.statusIcon, { backgroundColor: isCancelledOrder ? "#DC2626" : "#009C00" }]}>
                                <MaterialCommunityIcons name="truck-delivery-outline" size={22} color="#FFFFFF" />
                            </View>
                            <Text style={[styles.reviewSectionTitle, { color: isCancelledOrder ? "#DC2626" : isDark ? "#72D978" : "#009C00" }]}>{journeyHeader}</Text>
                        </View>

                        {cancellationWindowText ? (
                            <View style={[styles.cancelWindowBanner, { backgroundColor: isDark ? "#26262B" : "#F1F1F3", borderColor: theme.border }]}>
                                <Text style={[styles.cancelWindowText, { color: theme.text }]}>
                                    Free cancellation available until {cancellationWindowText}
                                </Text>
                            </View>
                        ) : null}

                        {orderData.items.map((item) => {
                            const title = [item.brand_name, item.product_name].filter(Boolean).join(" ");
                            const variantDetails = Object.entries(item.attributes || {})
                                .filter(([, value]) => value != null && String(value).trim())
                                .map(([key, value]) => `${key.replace(/[_-]+/g, " ").replace(/\b\w/g, c => c.toUpperCase())}: ${value}`)
                                .join("  •  ");
                            const meta = variantDetails
                                ? `${variantDetails}  •  Qty: ${item.quantity}`
                                : `Qty: ${item.quantity}`;
                            const cancellation = item.cancellation;
                            const feedback = item.feedback;
                            const hasCancellationRequest = !!cancellation?.status;
                            const returnRequest = item.return_request;
                            const hasReturnRequest = !!returnRequest?.status;
                            const canRequestReturn = !!(returnRequest?.can_return || returnRequest?.can_replace);
                            const returnActionLabel = returnRequest?.can_return && returnRequest?.can_replace
                                ? "Return / Replace"
                                : returnRequest?.can_replace
                                    ? "Replace Item"
                                    : "Return Item";
                            const returnTypeLabel = returnRequest?.request_type === "replacement" ? "Replacement" : "Return";

                            return (
                                <View key={item.order_item_id} style={[styles.reviewItemRow, { borderTopColor: theme.border }]}>
                                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={title || "View product"} onPress={() => openProductPage(item)}>
                                        {item.image ? <Image source={{ uri: getProductImageUrl(item.image) }} style={styles.productImage} /> : <Product width={80} height={80} />}
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.reviewItemCopy} activeOpacity={0.8} onPress={() => openProductPage(item)}>
                                        <Text style={[styles.reviewItemTitle, { color: theme.text }]} numberOfLines={2}>
                                            {title || "Product"}
                                        </Text>
                                        <Text style={[styles.reviewItemMeta, { color: theme.secondaryText }]} numberOfLines={3}>
                                            {variantDetails}
                                            {variantDetails ? "\n" : ""}Qty: {item.quantity}
                                        </Text>
                                        <OfferDetails item={item} />
                                        {item.shipping_status ? (
                                            <Text style={[styles.reviewItemStatus, { color: theme.secondaryText }]} numberOfLines={1}>
                                                {toTitleCase(item.shipping_status)}
                                            </Text>
                                        ) : null}
                                        {item.open_box_delivery && item.shipping_status !== "delivered" ? (
                                            <Text style={[styles.openBoxNote, { color: theme.text }]}>
                                                Open box delivery: check the product in front of the delivery agent before accepting it.
                                            </Text>
                                        ) : null}
                                    </TouchableOpacity>

                                    <View style={styles.itemActions}>
                                        {hasCancellationRequest ? (
                                            <TouchableOpacity
                                                style={[
                                                    styles.reviewButton,
                                                    {
                                                        backgroundColor: "transparent",
                                                        borderColor: theme.text,
                                                    },
                                                ]}
                                                activeOpacity={0.82}
                                                onPress={() => openItemCancellationStatus(item)}
                                            >
                                                <Text style={[styles.reviewButtonText, { color: theme.text }]}>
                                                    {toTitleCase(cancellation?.status || "")}
                                                </Text>
                                            </TouchableOpacity>
                                        ) : cancellation?.can_request ? (
                                            <TouchableOpacity
                                                style={[
                                                    styles.reviewButton,
                                                    {
                                                        backgroundColor: "transparent",
                                                        borderColor: theme.text,
                                                    },
                                                ]}
                                                activeOpacity={0.82}
                                                onPress={() => openItemCancelScreen(item)}
                                            >
                                                <Text style={[styles.reviewButtonText, { color: theme.text }]}>Cancel Item</Text>
                                            </TouchableOpacity>
                                        ) : null}

                                        {hasReturnRequest ? (
                                            <TouchableOpacity
                                                style={[
                                                    styles.reviewButton,
                                                    {
                                                        backgroundColor: "transparent",
                                                        borderColor: theme.text,
                                                    },
                                                ]}
                                                activeOpacity={0.82}
                                                onPress={() => openItemReturnStatus(item)}
                                            >
                                                <Text style={[styles.reviewButtonText, { color: theme.text }]}>
                                                    {returnTypeLabel} {toTitleCase(returnRequest?.status || "")}
                                                </Text>
                                            </TouchableOpacity>
                                        ) : canRequestReturn ? (
                                            <TouchableOpacity
                                                style={[
                                                    styles.reviewButton,
                                                    {
                                                        backgroundColor: "transparent",
                                                        borderColor: theme.text,
                                                    },
                                                ]}
                                                activeOpacity={0.82}
                                                onPress={() => openItemReturnScreen(item, meta)}
                                            >
                                                <Text style={[styles.reviewButtonText, { color: theme.text }]}>{returnActionLabel}</Text>
                                            </TouchableOpacity>
                                        ) : null}

                                        {feedback?.can_submit ? (
                                            <TouchableOpacity
                                                style={[
                                                    styles.reviewButton,
                                                    {
                                                        backgroundColor: "transparent",
                                                        borderColor: theme.text,
                                                    },
                                                ]}
                                                activeOpacity={0.82}
                                                onPress={() => openReviewScreen(item)}
                                            >
                                                <Text style={[styles.reviewButtonText, { color: theme.text }]}>Write Review</Text>
                                            </TouchableOpacity>
                                        ) : feedback?.submitted ? (
                                            <Text style={[styles.reviewDoneText, { color: theme.text }]}>Reviewed</Text>
                                        ) : null}
                                    </View>
                                </View>
                            );
                        })}
                        <InvoiceAndServiceBanner orderId={orderData.order.order_id} showBanner={false} compact />
                    </View>
                ) : null}

                <View onLayout={event => { summaryY.current = event.nativeEvent.layout.y; }}>
                <PriceDetailsCard
                    offerSavings={(orderData.items ?? []).reduce((sum, item) => sum + Number(item.offer?.savings || 0), 0)}
                    itemTotal={itemTotal}
                    deliveryFee={shippingTotal}
                    rewardDiscount={rewardDiscount}
                    orderTotal={orderTotal}
                    rewardEarned={rewardCoinsEarned}
                    rewardPotential={rewardCoinsPotential}
                    isRewardCredited={isRewardCredited}
                    rewardRedeemed={rewardCoinsUsed}
                    paymentMethod="Online"
                />

                </View>
                <View>
                    <Text style={[styles.relatedTitle, { color: theme.text }]}>You may also like this</Text>

                    <ProductCarousel products={relatedProducts} />

                </View>

                {!isCancelledOrder && isPaymentVerified({ payment_status: (orderData.order as any).payment_status }) && (
                    <EmployeeAds placement="payment_success" viewportRef={scrollRef} />
                )}
            </ScrollView>
            <StickyBottomCTA bottomOffset={stickyCTA.bottomOffset} onLayout={stickyCTA.onCtaLayout} style={[styles.bottomActions, { backgroundColor: isDark ? theme.background : "#F7F7F7" }]}>
                <TouchableOpacity accessibilityRole="button" disabled={reordering || !orderData.items?.length} onPress={handleReorder} style={[styles.bottomButton, { borderColor: theme.text, backgroundColor: theme.card }]}>
                    {reordering ? <ActivityIndicator color={theme.text} /> : <Text style={[styles.bottomButtonText, { color: theme.text }]}>Reorder</Text>}
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" onPress={handleHelpPress} style={[styles.bottomButton, { backgroundColor: isDark ? "#EEEEF2" : "#20202B", borderColor: isDark ? "#EEEEF2" : "#20202B" }]}>
                    <Text style={[styles.bottomButtonText, { color: isDark ? "#20202B" : "#FFFFFF" }]}>Need Help</Text>
                </TouchableOpacity>
            </StickyBottomCTA>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    sectionHeading: { fontSize: 14, fontWeight: "700", paddingHorizontal: 16, paddingVertical: 18 },
    detailsBlock: { marginHorizontal: -16, padding: 16, marginBottom: 12 },
    detailLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 3 },
    detailLabel: { fontSize: 13, lineHeight: 20, fontWeight: "600" },
    detailValue: { fontSize: 13, lineHeight: 20, fontWeight: "500", flexShrink: 1 },
    copyBtn: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
    copiedText: { fontSize: 12 },
    detailDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: -16, marginVertical: 10 },
    summaryLink: { marginLeft: 8, paddingVertical: 6 },
    summaryLinkText: { fontSize: 12.5, fontWeight: "700" },
    addressText: { fontSize: 13, lineHeight: 20, fontWeight: "400", marginTop: 4 },
    statusHeading: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
    statusIcon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
    bottomActions: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
    bottomButton: { flex: 1, minHeight: 46, borderWidth: 1, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    bottomButtonText: { fontSize: 14, fontWeight: "700" },
    safe: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },

    scrollContent: {
        padding: 16,
    },

    productImage: {
        width: 88,
        height: 96,
        borderRadius: 8,
        resizeMode: "contain",
    },
    reviewSection: {
        marginBottom: 16,
        borderRadius: 16,
        borderWidth: 0,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFFFFF",
        padding: 14,
    },
    reviewSectionTitle: {
        flex: 1,
        fontSize: 13,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 10,
    },
    cancelWindowBanner: {
        borderRadius: 8,
        borderWidth: 1,
        paddingVertical: 8,
        paddingHorizontal: 10,
        marginBottom: 10,
    },
    cancelWindowText: {
        fontSize: 12,
        fontWeight: "600",
        textAlign: "center",
    },
    reviewItemRow: {
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        borderTopWidth: 0,
        borderTopColor: "#F3F4F6",
        paddingVertical: 10,
        gap: 10,
    },
    reviewItemCopy: {
        flex: 1,
    },
    reviewItemTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: "#374151",
        lineHeight: 18,
    },
    reviewItemMeta: {
        marginTop: 2,
        fontSize: 12,
        color: "#6B7280",
        fontWeight: "500",
    },
    reviewItemStatus: {
        marginTop: 2,
        fontSize: 12,
        fontWeight: "600",
    },
    openBoxNote: {
        marginTop: 4,
        fontSize: 11,
        fontWeight: "600",
        lineHeight: 15,
    },
    itemActions: {
        width: "100%",
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "flex-end",
        gap: 8,
    },
    reviewButton: {
        borderRadius: 999,
        backgroundColor: "#F5F3FF",
        borderWidth: 1.5,
        borderColor: "#DDD6FE",
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    reviewButtonText: {
        fontSize: 12,
        color: "#7C3AED",
        fontWeight: "800",
    },
    reviewDoneText: {
        fontSize: 12,
        color: "#16A34A",
        fontWeight: "700",
    },

    centeredState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
    },

    stateText: {
        marginTop: 10,
        color: "#4B5563",
        fontSize: 14,
    },

    errorText: {
        fontSize: 14,
        color: "#DC2626",
        textAlign: "center",
    },
    relatedTitle: {
        fontSize: 14,
        fontWeight: "700",
        marginBottom: 8,
    },
});
