import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useState, useRef, useMemo } from "react";
import {
  Animated,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  ScrollView,
  TextInput,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HomeStackParamList } from "../navigation/types";
import ProductHead from "../constants/heading/ProductDetailHeader";
import {
  fetchCategoriesScreenAll,
  getProductImageUrl,
} from "../api/ProductApi";
import SkeletonBox from "../../services/component/constant/SkeletonBox";
import { useAppTheme } from "../../../theme/ThemeContext";
import CachedImage from "../../../modules/common/components/CachedImage";

type NavigationProp = NativeStackNavigationProp<
  HomeStackParamList,
  "CategoriesScreen"
>;

interface Category {
  id: string | number;
  name: string;
  image: string;
  icon?: string;
}

interface SubCategory {
  id: string | number;
  name: string;
  image?: string;
  categoryId?: string | number;
}

interface CategoryWithSubcategories extends Category {
  subcategories: SubCategory[];
}

const CategoriesScreen = () => {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<NavigationProp>();
  const { isDark, theme } = useAppTheme();
  const searchSurface = isDark ? "#292929" : "#EEEEEE";
  const chipInk = isDark ? "#FFFFFF" : "#000000";
  const chipSurface = isDark ? "#000000" : "#FFFFFF";
  const chipBorder = isDark ? "#444444" : "#DDDDDD";
  const [loading, setLoading] = useState(true);
  const [selectedCatId, setSelectedCatId] = useState<string | number | null>(null);
  const [isAllMode, setIsAllMode] = useState(true);
  const [allData, setAllData] = useState<CategoryWithSubcategories[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [showTabBar, setShowTabBar] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const lastScrollYRef = useRef(0);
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

  const onToggleExpanded = useCallback((categoryId: string | number) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [String(categoryId)]: !prev[String(categoryId)],
    }));
  }, []);

  const handleContentScroll = useCallback((event: any) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    const scrollY = contentOffset.y;
    const isAtBottom = scrollY + layoutMeasurement.height >= contentSize.height - 100;

    if (isAtBottom && showTabBar) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setShowTabBar(false);
    } else if (!isAtBottom && !showTabBar) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setShowTabBar(true);
    }

    lastScrollYRef.current = scrollY;
  }, [showTabBar]);

  useEffect(() => {
    navigation.setOptions({
      tabBarStyle: { display: showTabBar ? 'flex' : 'none' },
    } as any);
  }, [showTabBar, navigation]);

  const loadAllCategories = useCallback(async () => {
    try {
      setLoading(true);
      setIsAllMode(true);
      setSelectedCatId(null);
      const res = await fetchCategoriesScreenAll();
      setAllData(res?.data || []);

    } catch (e) {
      __DEV__ && console.log("ALL load error", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      const allCategoriesData = await fetchCategoriesScreenAll();
      setAllData(allCategoriesData?.data || []);
      setIsAllMode(true);
      setSelectedCatId(null);
    } catch {
      // swallow
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const resolveImageUri = useCallback((path?: string) => {
    if (!path) return "";
    if (path.startsWith("http")) return path;
    return getProductImageUrl(path);
  }, []);

  const handleCategoryPress = useCallback((categoryId: string | number) => {
    setIsAllMode(false);
    setSelectedCatId(categoryId);
  }, []);

  const handleSubcategoryPress = useCallback(
    (category: CategoryWithSubcategories, subcategory: SubCategory) => {
      navigation.navigate("Category", {
        categoryId: category.id,
        title: category.name,
        subcategoryId: subcategory.id,
        subcategoryTitle: subcategory.name,
      });
    },
    [navigation]
  );

  // ─── Derived data ────────────────────────────────────────────────────────────

  const categoriesToRender = useMemo(() => {
    const base = isAllMode
      ? allData
      : allData.filter((cat) => String(cat.id) === String(selectedCatId));
    const needle = searchText.trim().toLowerCase();
    if (!needle) return base;
    return base
      .map((cat) => {
        if (String(cat.name || "").toLowerCase().includes(needle)) return cat;
        const subs = (cat.subcategories || []).filter((sub) =>
          String(sub.name || "").toLowerCase().includes(needle)
        );
        return subs.length > 0 ? { ...cat, subcategories: subs } : null;
      })
      .filter(Boolean) as CategoryWithSubcategories[];
  }, [isAllMode, allData, selectedCatId, searchText]);

  // ─── Loading skeleton ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ProductHead title={translateUi('common:allCategories')} />
        <View style={styles.mainContainer}>
          <View style={styles.chipsContent}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEnabled={false} contentContainerStyle={styles.chipsContent}>
              {Array.from({ length: 5 }).map((_, index) => (
                <SkeletonBox key={`chip-skeleton-${index}`} pulse={pulse} width={84} height={38} borderRadius={999} />
              ))}
            </ScrollView>
          </View>
          <View style={[styles.contentArea, { backgroundColor: theme.background }]}>
            <SkeletonBox pulse={pulse} width="46%" height={18} borderRadius={999} />
            <View style={styles.contentSkeletonGrid}>
              {Array.from({ length: 6 }).map((_, index) => (
                <View key={`category-skeleton-${index}`} style={styles.contentSkeletonItem}>
                  <SkeletonBox pulse={pulse} width="100%" height={104} borderRadius={16} />
                  <SkeletonBox pulse={pulse} width="82%" height={12} borderRadius={999} style={styles.contentSkeletonText} />
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ProductHead title={translateUi('common:allCategories')} onSearchPress={() => setSearchOpen((v) => !v)} />
      {searchOpen && (
        <View style={[styles.searchBar, { backgroundColor: searchSurface }]}>
          <MaterialIcons name="search" size={20} color={theme.secondaryText} />
          <TextInput
            autoFocus
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search categories"
            placeholderTextColor={theme.secondaryText}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText("")} hitSlop={10}>
              <MaterialIcons name="close" size={18} color={theme.secondaryText} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={[styles.mainContainer, { backgroundColor: theme.background }]}>
        <View style={styles.chipsWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={loadAllCategories}
              style={[
                styles.chip,
                { backgroundColor: isAllMode ? chipInk : chipSurface, borderColor: isAllMode ? chipInk : chipBorder },
              ]}
            >
              <Text style={[styles.chipText, { color: isAllMode ? chipSurface : chipInk }]}>
                {translateUi('common:all')}
              </Text>
            </TouchableOpacity>

            {allData.map((category) => {
              const active = !isAllMode && selectedCatId === category.id;
              return (
                <TouchableOpacity
                  key={String(category.id)}
                  activeOpacity={0.85}
                  onPress={() => handleCategoryPress(category.id)}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? chipInk : chipSurface, borderColor: active ? chipInk : chipBorder },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? chipSurface : chipInk }]} numberOfLines={1}>
                    {category.name?.trim()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          style={[styles.contentArea, { backgroundColor: theme.background }]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentScrollContent}
          onScroll={handleContentScroll}
          scrollEventThrottle={16}
        >
          
          {categoriesToRender.length > 0 ? (
            <AllCategoriesView
              data={categoriesToRender}
              expanded={expandedCategories}
              onToggle={onToggleExpanded}
              resolveImageUri={resolveImageUri}
              showViewMore={isAllMode}
              onSubcategoryPress={handleSubcategoryPress}
            />
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyText, { color: theme.secondaryText }]}>No subcategories available</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
};
const AllCategoriesView = ({ data, expanded, onToggle, resolveImageUri, showViewMore, onSubcategoryPress }: {
  data: CategoryWithSubcategories[];
  expanded: Record<string, boolean>;
  onToggle: (categoryId: string | number) => void;
  resolveImageUri: (path?: string) => string;
  showViewMore: boolean;
  onSubcategoryPress: (category: CategoryWithSubcategories, subcategory: SubCategory) => void;
}) => {
  const { isDark, theme } = useAppTheme();
  const tileSurface = isDark ? "#111111" : "#F8F8F8";
  const tileBorder = isDark ? "#333333" : "#EEEEEE";

  return (
    <View>
      {data.map((category: any) => {
        const isExpanded = showViewMore ? expanded[String(category.id)] : true;
        const visibleSubs = isExpanded
          ? (category.subcategories || [])
          : (category.subcategories || []).slice(0, 3);

        return (
          <View key={category.id} style={styles.allCategoryBlock}>
            <Text style={[styles.allCategoryTitle, { color: theme.text }]}>{category.name}</Text>

            <View style={styles.allGrid}>
              {visibleSubs.map((sub) => (
                <TouchableOpacity
                  key={sub.id}
                  style={[
                    styles.allItem,
                    {
                      backgroundColor: theme.card,
                      borderColor: tileBorder,
                    },
                  ]}
                  onPress={() => onSubcategoryPress(category, sub)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.allImageWrap, { backgroundColor: tileSurface }]}>
                    {sub.image ? (
                      <CachedImage
                        uri={resolveImageUri(sub.image)}
                        style={styles.allImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.placeholderImage} />
                    )}
                  </View>
                  <Text numberOfLines={2} style={[styles.allLabel, { color: theme.text }]}>
                    {sub.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {showViewMore && (category.subcategories || []).length > 3 && (
              <TouchableOpacity
                onPress={() => onToggle(category.id)}
                style={styles.viewMoreButton}
                activeOpacity={0.85}
              >
                <Text style={[styles.viewMore, { color: theme.text }]}>
                  {isExpanded ? "View Less" : "View More"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );
};
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  sidebarSkeletonItem: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  sidebarSkeletonText: {
    marginTop: 8,
  },
  contentSkeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 16,
  },
  contentSkeletonItem: {
    width: "48%",
    marginBottom: 16,
  },
  contentSkeletonText: {
    marginTop: 10,
  },
  mainContainer: {
    flexDirection: "column",
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  sidebar: {
    width: 100,
    backgroundColor: "#FFFFFF",
    paddingVertical: 16,
    borderRightWidth: 1,
    borderRightColor: "#E5E7EB",
  },
  sidebarScrollContent: {
    paddingBottom: 100,
  },
  sidebarItem: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  sidebarItemActive: {
    borderLeftWidth: 4,
  },
  chipsWrap: { paddingVertical: 8 },
  chipsContent: { paddingHorizontal: 14, gap: 10 },
  chip: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: { fontSize: 13.5, fontWeight: "700" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 8,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 999,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: "600", paddingVertical: 0 },
  iconContainer: {
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    marginBottom: 8,
    overflow: "hidden",
  },
  categoryIcon: {
    width: 48,
    height: 48,
    resizeMode: "contain",
  },
  placeholderIcon: {
    width: 40,
    height: 40,
    backgroundColor: "#E5E7EB",
    borderRadius: 8,
  },
  sidebarText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#374151",
    textAlign: "center",
  },
  contentArea: {
    flex: 1,
    padding: 14,
  },
  contentScrollContent: {
    paddingBottom: 100,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  placeholderImage: {
    width: "80%",
    height: "80%",
    backgroundColor: "#E5E7EB",
    borderRadius: 8,
  },
  allCategoryTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 12,
    color: "#111827",
  },
  allCategoryBlock: {
    marginBottom: 26,
  },
  allGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    rowGap: 14,
  },
  allItem: {
    width: "31%",
    borderWidth: 1,
    borderRadius: 14,
    padding: 7,
    alignItems: "center",
  },
  allImageWrap: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "#FFF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 7,
    overflow: "hidden",
  },
  allImage: {
    width: "90%",
    height: "90%",
    resizeMode: "contain",
  },
  allLabel: {
    fontSize: 12.5,
    lineHeight: 17,
    textAlign: "center",
    fontWeight: "600",
  },
  viewMoreButton: {
    alignSelf: "flex-start",
    marginTop: 10,
  },
  viewMore: {
    color: "#111827",
    fontWeight: "700",
  },
});

export default CategoriesScreen;
