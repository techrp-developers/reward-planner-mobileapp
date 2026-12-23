import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { getTrendingProducts } from "../api/PromotionalApi";
import { normalizeProduct } from "../utils/normalizeProduct";
import { fetchSearchSuggestions, getProductImageUrl, saveSearchHistory, getSearchHistory, clearSearchHistory } from "../api/ProductApi";
import { useNavigation } from "@react-navigation/native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HomeStackParamList } from "../navigation/types";
import SkeletonBox from "../../services/component/constant/SkeletonBox";
import { useAppTheme } from "../../../theme/ThemeContext";

type SearchSuggestion = {
    id: number | string;
    title: string;
    image?: string;
    type?: "product" | "category" | "subcategory" | string;
    category_id?: number;
    category_name?: string;
    subcategory_id?: number;
    subcategory_name?: string;
    navigation?: {
        destination: "category_products" | "subcategory_products" | "product_details" | "brand_products";
        brand_name?: string;
        category_id?: number;
        subcategory_id?: number;
        product_id?: number;
    };
};

type SearchHistoryItem = string | { keyword?: string; title?: string; q?: string };

const fetchTrendingForSearch = async () => {
    const res: any = await getTrendingProducts();
    const raw =
        (Array.isArray(res?.products) && res.products) ||
        (Array.isArray(res?.data?.products) && res.data.products) ||
        (Array.isArray(res?.data) && res.data) ||
        [];
    return raw.slice(0, 8).map((item: any, index: number) => {
        const n = normalizeProduct(item);
        const price = n.price ? `₹${String(n.price).replace(/^₹/, "")}` : "";
        const mrp = n.originalPrice ? `₹${String(n.originalPrice).replace(/^₹/, "")}` : "";
        return {
            id: item?.product_id ?? item?.id ?? `trend-${index}`,
            title: item?.product_name || item?.title || item?.name || "",
            image: item?.image ? getProductImageUrl(item.image, "thumbnail", 40) : "",
            price,
            originalPrice: mrp,
            discount: n.discount ? (/%|off/i.test(String(n.discount)) ? String(n.discount) : `${n.discount}% off`) : "",
        };
    });
};

function SearchScreen() {
  const { t: translateUi } = useTranslation('common');
    const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
    const { isDark, theme } = useAppTheme();
    const [search, setSearch] = useState("");
    const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
    const [history, setHistory] = useState<string[]>([]);
    const [loadingSuggest, setLoadingSuggest] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [showSuggest, setShowSuggest] = useState(false);
    const pulse = useRef(new Animated.Value(0)).current;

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

    const normalizeHistoryItem = useCallback((item: SearchHistoryItem): string => {
        if (typeof item === "string") return item.trim();
        return (item?.keyword || item?.title || item?.q || "").trim();
    }, []);

    const loadHistory = useCallback(async () => {
        try {
            setLoadingHistory(true);
            const res = await getSearchHistory();
            if (res?.success) {
                const normalized = (res.history || [])
                    .map((item: SearchHistoryItem) => normalizeHistoryItem(item))
                    .filter(Boolean);
                setHistory(Array.from(new Set(normalized)));
            }
        } catch {
            // swallow
        } finally {
            setLoadingHistory(false);
        }
    }, [normalizeHistoryItem]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const handleSelectSuggestion = useCallback(async (item: SearchSuggestion) => {
        setShowSuggest(false);
        setSearch(item.title);
        const destination = item?.navigation?.destination;

        if (destination === "brand_products" || item.type === "brand") {
            navigation.navigate("BrandProducts", {
                brandName: item.navigation?.brand_name || item.title,
            });
        } else if (destination === "category_products") {
            navigation.navigate("Category", {
                categoryId: Number(item.navigation?.category_id ?? item.id),
                title: item.title,
            });
        } else if (destination === "subcategory_products") {
            navigation.navigate("Category", {
                categoryId: Number(item.navigation?.category_id),
                title: item.category_name || item.title,
                subcategoryId: Number(item.navigation?.subcategory_id ?? item.id),
                subcategoryTitle: item.title,
            });
        } else {
            navigation.navigate("ProductDescription", {
                productId: item.navigation?.product_id ?? item.id,
            });
        }

        try {
            await saveSearchHistory(item.title.trim());
            loadHistory();
        } catch {
            // swallow — history save is best-effort
        }
    }, [navigation, loadHistory]);

    const handleHistoryPress = useCallback((value: string) => {
        setSearch(value);
        if (value.trim().length >= 2) {
            setShowSuggest(true);
        }
    }, []);

    useEffect(() => {
        const delay = setTimeout(async () => {
            if (search.trim().length < 2) {
                setSuggestions([]);
                setShowSuggest(false);
                return;
            }
            try {
                setLoadingSuggest(true);
                const res = await fetchSearchSuggestions(search);
                if (res?.success) {
                    const grouped = res.suggestions || {};
                    const flattened: SearchSuggestion[] = Array.isArray(grouped)
                        ? grouped
                        : [
                              ...(grouped.brands || []),
                              ...(grouped.categories || []),
                              ...(grouped.subcategories || []),
                              ...(grouped.products || []),
                          ];
                    setSuggestions(flattened);
                    setShowSuggest(true);
                } else {
                    setSuggestions([]);
                    setShowSuggest(true);
                }
            } catch {
                setSuggestions([]);
                setShowSuggest(true);
            } finally {
                setLoadingSuggest(false);
            }
        }, 300);
        return () => clearTimeout(delay);
    }, [search]);

    const inputRef = useRef<TextInput>(null);
    const trimmed = search.trim();

    const { data: trendingProducts = [] } = useQuery({
        queryKey: ["ecommerce", "search", "trending-products"],
        queryFn: fetchTrendingForSearch,
        staleTime: 10 * 60 * 1000,
    });

    const trendingSearches = useMemo(
        (): string[] =>
            Array.from(
                new Set<string>(
                    trendingProducts
                        .map((p: any) => String(p.title || "").trim())
                        .filter(Boolean) as string[]
                )
            ).slice(0, 6),
        [trendingProducts]
    );

    const goToProduct = useCallback((id: number | string) => {
        navigation.navigate("ProductDescription", { productId: id });
    }, [navigation]);

    const showAllResults = useCallback(async () => {
        if (!trimmed) return;
        try { await saveSearchHistory(trimmed); } catch { /* best-effort */ }
        navigation.navigate("ProductScreen", { source: "all", title: "Search Results", search: trimmed });
    }, [navigation, trimmed]);

    const clearAll = useCallback(async () => {
        try {
            const res = await clearSearchHistory();
            if (res?.success) await loadHistory();
            else throw new Error("fail");
        } catch {
            Alert.alert(translateUi('common:error'), "Unable to clear search history. Please try again.");
        }
    }, [loadHistory, translateUi]);

    const strong = theme.text;
    const chipBorder = isDark ? theme.border : "#E5E7EB";
    const tileBg = isDark ? "#2A2A30" : "#F3F4F6";

    const renderProductRow = (item: any, key: string) => (
        <TouchableOpacity
            key={key}
            activeOpacity={0.8}
            style={styles.productRow}
            onPress={() => goToProduct(item.id)}
        >
            <View style={[styles.productImgWrap, { backgroundColor: tileBg }]}>
                {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.productImg} resizeMode="contain" />
                ) : (
                    <MaterialCommunityIcons name="image-outline" size={24} color={theme.secondaryText} />
                )}
            </View>
            <View style={styles.productInfo}>
                <Text numberOfLines={2} style={[styles.productTitle, { color: strong }]}>{item.title}</Text>
                {!!item.price && (
                    <View style={styles.priceRow}>
                        <Text style={[styles.priceText, { color: strong }]}>{item.price}</Text>
                        {!!item.originalPrice && item.originalPrice !== item.price && (
                            <Text style={[styles.mrpText, { color: theme.secondaryText }]}>{item.originalPrice}</Text>
                        )}
                        {!!item.discount && <Text style={styles.offText}>{item.discount}</Text>}
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );

    const productSuggestions = suggestions.filter(
        (item) => String(item?.type || "product").toLowerCase() === "product"
    );
    const textSuggestions = suggestions
        .filter((item) => String(item?.type || "product").toLowerCase() !== "product")
        .slice(0, 5);
    const rowSuggestions = textSuggestions.length > 0 ? textSuggestions : productSuggestions.slice(0, 3);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right", "bottom"]}>
            <View style={[styles.header, { backgroundColor: theme.background }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10} style={styles.backBtn}>
                    <MaterialCommunityIcons name="chevron-left" size={30} color={strong} />
                </TouchableOpacity>
                <View style={[styles.searchPill, { backgroundColor: isDark ? "#2A2A30" : "#EEEEEE" }]}>
                    <MaterialCommunityIcons name="magnify" size={22} color={theme.secondaryText} />
                    <TextInput
                        ref={inputRef}
                        autoFocus
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search by product name or category"
                        placeholderTextColor={theme.secondaryText}
                        style={[styles.searchInput, { color: strong }]}
                        returnKeyType="search"
                        onSubmitEditing={showAllResults}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch("")} hitSlop={10}>
                            <MaterialCommunityIcons name="close" size={20} color={theme.secondaryText} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {showSuggest ? (
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {loadingSuggest ? (
                        <View style={styles.loaderContainer}>
                            {Array.from({ length: 4 }).map((_, index) => (
                                <View key={`suggest-skeleton-${index}`} style={styles.searchSkeletonItem}>
                                    <SkeletonBox pulse={pulse} width={46} height={46} borderRadius={14} />
                                    <View style={styles.searchSkeletonTextWrap}>
                                        <SkeletonBox pulse={pulse} width="82%" height={12} borderRadius={999} />
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <>
                            {rowSuggestions.map((item) => (
                                <TouchableOpacity
                                    key={`row-${item.type}-${item.id}`}
                                    activeOpacity={0.75}
                                    style={styles.suggestRow}
                                    onPress={() => handleSelectSuggestion(item)}
                                >
                                    <View style={[styles.suggestIcon, { backgroundColor: tileBg }]}>
                                        <MaterialCommunityIcons name="magnify" size={18} color={theme.secondaryText} />
                                    </View>
                                    <Text numberOfLines={1} style={[styles.suggestText, { color: strong }]}>{item.title}</Text>
                                    <TouchableOpacity hitSlop={10} onPress={() => setSearch(item.title)}>
                                        <MaterialCommunityIcons name="arrow-top-left" size={18} color={theme.secondaryText} />
                                    </TouchableOpacity>
                                </TouchableOpacity>
                            ))}

                            <TouchableOpacity activeOpacity={0.75} style={styles.suggestRow} onPress={showAllResults}>
                                <View style={[styles.suggestIcon, { backgroundColor: tileBg }]}>
                                    <MaterialCommunityIcons name="magnify" size={22} color={theme.secondaryText} />
                                </View>
                                <Text style={[styles.suggestText, { color: theme.secondaryText, fontWeight: "700" }]} numberOfLines={2}>
                                    Show all results for{"\n"}
                                    <Text style={{ color: strong }}>{trimmed}</Text>
                                </Text>
                                <MaterialCommunityIcons name="chevron-right" size={22} color={theme.secondaryText} />
                            </TouchableOpacity>

                            {productSuggestions.length > 0 ? (
                                <>
                                    <View style={styles.sectionHeader}>
                                        <Text style={[styles.sectionTitle, { color: strong }]}>Suggested Products</Text>
                                        <TouchableOpacity onPress={showAllResults} style={styles.viewAllBtn}>
                                            <Text style={[styles.viewAllText, { color: strong }]}>View All</Text>
                                            <MaterialCommunityIcons name="chevron-right" size={18} color={strong} />
                                        </TouchableOpacity>
                                    </View>
                                    {productSuggestions.slice(0, 5).map((item) =>
                                        renderProductRow(
                                            {
                                                id: item.navigation?.product_id ?? item.id,
                                                title: item.title,
                                                image: item.image ? getProductImageUrl(item.image) : "",
                                                ...(item as any),
                                                price: (item as any).price ? `₹${(item as any).price}` : "",
                                                originalPrice: "",
                                                discount: "",
                                            },
                                            `sp-${item.id}`
                                        )
                                    )}
                                </>
                            ) : suggestions.length === 0 ? (
                                <View style={styles.emptyStateWrap}>
                                    <Text style={[styles.noResultText, { color: strong }]}>No product found</Text>
                                    <Text style={[styles.emptySubText, { color: theme.secondaryText }]}>{translateUi('common:differentKeyword')}</Text>
                                </View>
                            ) : null}
                        </>
                    )}
                </ScrollView>
            ) : (
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {!loadingHistory && history.length > 0 && (
                        <>
                            <View style={styles.sectionHeader}>
                                <Text style={[styles.sectionTitle, { color: strong }]}>Recent Searches</Text>
                                <TouchableOpacity onPress={clearAll} hitSlop={8}>
                                    <Text style={[styles.viewAllText, { color: strong }]}>Clear All</Text>
                                </TouchableOpacity>
                            </View>
                            <View style={styles.chipWrap}>
                                {history.map((item, index) => (
                                    <TouchableOpacity
                                        key={`${item}-${index}`}
                                        style={[styles.chip, { borderColor: chipBorder }]}
                                        activeOpacity={0.75}
                                        onPress={() => handleHistoryPress(item)}
                                    >
                                        <MaterialCommunityIcons name="history" size={16} color={theme.secondaryText} />
                                        <Text style={[styles.chipText, { color: strong }]}>{item}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </>
                    )}

                    {trendingSearches.length > 0 && (
                        <>
                            <Text style={[styles.sectionTitle, styles.sectionGap, { color: strong }]}>Trending Searches</Text>
                            <View style={styles.chipWrap}>
                                {trendingSearches.map((item) => (
                                    <TouchableOpacity
                                        key={`t-${item}`}
                                        style={[styles.chip, { borderColor: chipBorder }]}
                                        activeOpacity={0.75}
                                        onPress={() => handleHistoryPress(item)}
                                    >
                                        <MaterialCommunityIcons name="trending-up" size={16} color={theme.secondaryText} />
                                        <Text style={[styles.chipText, { color: strong }]}>{item}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </>
                    )}

                    {trendingProducts.length > 0 && (
                        <>
                            <Text style={[styles.sectionTitle, styles.sectionGap, { color: strong }]}>Trending Products</Text>
                            {trendingProducts.slice(0, 5).map((item: any) => renderProductRow(item, `tp-${item.id}`))}
                        </>
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 8,
    },
    backBtn: { width: 32, alignItems: "center", justifyContent: "center" },
    searchPill: {
        flex: 1,
        height: 42,
        borderRadius: 999,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        gap: 8,
    },
    searchInput: { flex: 1, fontSize: 14.5, fontWeight: "700", paddingVertical: 0 },
    scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
        marginTop: 8,
    },
    sectionTitle: { fontSize: 15, fontWeight: "800", letterSpacing: -0.2, marginBottom: 2 },
    sectionGap: { marginTop: 22, marginBottom: 14 },
    viewAllBtn: { flexDirection: "row", alignItems: "center" },
    viewAllText: { fontSize: 12.5, fontWeight: "700" },
    chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 11,
        height: 34,
        borderRadius: 999,
        borderWidth: 1,
        gap: 6,
    },
    chipText: { fontSize: 12.5, fontWeight: "600" },
    suggestRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 5,
        gap: 12,
    },
    suggestIcon: {
        width: 34,
        height: 34,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
    },
    suggestText: { flex: 1, fontSize: 14, fontWeight: "500" },
    productRow: { flexDirection: "row", alignItems: "center", marginBottom: 10, gap: 12 },
    productImgWrap: {
        width: 62,
        height: 62,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    productImg: { width: 52, height: 52 },
    productInfo: { flex: 1 },
    productTitle: { fontSize: 13.5, fontWeight: "700" },
    priceRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 5, flexWrap: "wrap" },
    priceText: { fontSize: 15, fontWeight: "800" },
    mrpText: { fontSize: 11.5, fontWeight: "700", textDecorationLine: "line-through" },
    offText: { fontSize: 12, fontWeight: "700", color: "#3FA35D" },
    loaderContainer: { paddingTop: 8 },
    searchSkeletonItem: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
    searchSkeletonTextWrap: { flex: 1, marginLeft: 15 },
    emptyStateWrap: { alignItems: "center", paddingVertical: 36, width: "100%" },
    noResultText: { fontSize: 14, fontWeight: "700" },
    emptySubText: { marginTop: 4, fontSize: 12 },
});

export default SearchScreen;
