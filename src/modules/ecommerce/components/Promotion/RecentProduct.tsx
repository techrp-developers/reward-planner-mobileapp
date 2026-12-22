import { useTranslation } from 'react-i18next';
import React from "react";
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    // Platform
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getProductImageUrl } from "../../api/ProductApi";
import ProductCard from "../../constants/product_cart/ProductCard";
import HorizontalProductList from "../common/HorizontalProductList";
import { useAuth } from "../../../common/auth/context/AuthContext";
import type { HomeStackParamList } from "../../navigation/types";
import { getRecentProducts } from "../../api/PromotionalApi";
import { normalizeProduct } from "../../utils/normalizeProduct";
import {
    PROMO_CARD_WIDTH,
    PROMO_CARD_GAP,
    PROMO_ESTIMATED_ITEM_SIZE,
} from "../../constants/cardLayout";
import HomeSectionSkeleton from "../home/HomeSectionSkeleton";
import { queryClient } from "../../../../query/queryClient";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const CACHE_TTL_MS = 5 * 60 * 1000;
const recentQueryKey = (userId?: string | number) =>
    ["ecommerce", "promotion", "recent", userId ?? "guest"] as const;

const fetchRecentProductsData = async () => {
    const res = await getRecentProducts();
    const rawData = res?.data?.products ?? res?.products ?? res?.data ?? [];
    if (!Array.isArray(rawData)) return [];

    return rawData.map((item: any, index: number) => {
        const normalized = normalizeProduct(item);

        return {
            ...normalized,
            id: String(item?.product_id ?? item?.id ?? `prod-${index}`),
            image: getProductImageUrl(item?.image, "thumbnail", 40),
        };
    });
};

const RecentProduct = () => {
  const { t: translateUi } = useTranslation('common');
    const navigation = useNavigation<Nav>();
    const { user, isAuthenticated } = useAuth();
    const { isDark, theme } = useAppTheme();
    const RECENT_QUERY_KEY = recentQueryKey(user?.user_id);

    const { data: products = [], isLoading } = useQuery({
        queryKey: RECENT_QUERY_KEY,
        queryFn: fetchRecentProductsData,
        enabled: isAuthenticated,
        staleTime: CACHE_TTL_MS,
        gcTime: 30 * 60 * 1000,
    });

    const handlePressAll = React.useCallback(() => {
        navigation.navigate("ProductScreen", { source: "recent" });
    }, [navigation]);

    const renderCard = React.useCallback(
        ({ item, shouldLoadImage }: { item: any; index: number; shouldLoadImage: boolean }) => (
            <ProductCard
                item={item}
                cardWidth={PROMO_CARD_WIDTH}
                shouldLoadImage={shouldLoadImage}
                onDark
            />
        ),
        []
    );

    if (isAuthenticated && isLoading && products.length === 0) {
        return <HomeSectionSkeleton height={350} backgroundColor={theme.background} />;
    }

    if (!isAuthenticated || products.length === 0) return null;

    return (
        <View style={[styles.sectionWrapper, { backgroundColor: theme.background }]}>
                <View style={styles.headerRow}>
                    <Text style={[styles.heading, { color: theme.text }]}>Recently Viewed</Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handlePressAll}
                        accessibilityRole="button"
                        accessibilityLabel={translateUi('common:viewAll')}
                        style={[
                            styles.viewAllBtn,
                            { backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)" },
                        ]}
                    >
                        <Text style={[styles.viewAllText, { color: theme.text }]}>{translateUi('common:viewAll')}</Text>
                    </TouchableOpacity>
                </View>

            <View style={styles.gradientSection}>
                <HorizontalProductList
                    data={products}
                    itemWidth={PROMO_CARD_WIDTH}
                    gap={PROMO_CARD_GAP}
                    estimatedItemSize={PROMO_ESTIMATED_ITEM_SIZE}
                    keyExtractor={(item) => String(item.id)}
                    renderCard={renderCard}
                />
            </View>
        </View>
    );
};

export const prefetchRecentProductSection = (userId?: string | number) =>
    queryClient.prefetchQuery({
        queryKey: recentQueryKey(userId),
        queryFn: fetchRecentProductsData,
        staleTime: CACHE_TTL_MS,
    });

const styles = StyleSheet.create({
    sectionWrapper: {
        backgroundColor: '#FFFFFF',
        width: '100%',
        marginTop: 12,
        marginBottom: 16,
    },
    gradientSection: {
        width: '100%',
        paddingTop: 16,
        paddingBottom: 18,
        marginTop: 0,
        backgroundColor: '#000000',
        // Ensure height is not fixed so flexible cards don't get cut off
    },
    headerRow: {
    flexDirection: "column",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 6,
  },
    heading: {
    textAlign: "center",
        fontSize: 18,
        fontWeight: "800",
        color: "#1A1A1A",
        letterSpacing: -0.5,
    },
    viewAllBtn: {
    alignSelf: "flex-end",
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        minHeight: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
    },
    viewAllText: {
        fontSize: 12,
        fontWeight: "800",
        color: "#5B47A3",
    },
});

export default React.memo(RecentProduct);
