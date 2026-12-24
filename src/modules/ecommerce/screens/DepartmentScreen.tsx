import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, TextInput, StatusBar, FlatList, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../navigation/types';
import { fetchAllProducts, fetchCategoriesByID, fetchCategoriesScreenAll, fetchProductsBySubcategoryId, getProductImageUrl } from '../api/ProductApi';
import { normalizeProduct } from '../utils/normalizeProduct';
import { FilterSidebar } from '../components/product/product_section/FilterSheet';
import ProductCard from '../constants/product_cart/ProductCard';
import AddressHeader from '../components/ItemCardAddress/AddressHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../bottombar/BottomTabsInsetContext';
import { useAppTheme } from '../../../theme/ThemeContext';

type Category = { id: number; name: string; image?: string; subcategories: Category[] };
const prices: { label: string; priceMin?: number; priceMax?: number }[] = [
  { label: 'Any price' },
  { label: 'Up to \u20B9500', priceMax: 500 },
  { label: '\u20B9500 - \u20B91,500', priceMin: 500, priceMax: 1500 },
  { label: '\u20B91,500+', priceMin: 1500 },
];
const sorts = [
  { label: 'Newest', sortBy: 'created_at', sortOrder: 'DESC' },
  { label: 'Name A-Z', sortBy: 'product_name', sortOrder: 'ASC' },
  { label: 'Name Z-A', sortBy: 'product_name', sortOrder: 'DESC' },
] as const;
const defaults = { category: null as number | null, price: 0, rating: 0, sort: 0 };
const PAGE_SIZE = 20;

export default function DepartmentScreen() {
  const { params } = useRoute<RouteProp<HomeStackParamList, 'Department'>>();
  // A route change starts with a fresh filter selection.
  return <DepartmentContent key={params.section} {...params} />;
}

function DepartmentContent({ section, title }: HomeStackParamList['Department']) {
  const { theme, isDark } = useAppTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const tabBarInset = useBottomTabsInset();
  const backgroundColor = isDark ? '#09090B' : '#F5F5F5';
  const foreground = isDark ? '#F5F5F5' : '#292929';
  const border = isDark ? '#404040' : '#DDDDDD';
  const surface = isDark ? '#18181B' : '#FFFFFF';
  const { width } = useWindowDimensions();
  const [filters, setFilters] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [showFilters, setShowFilters] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const toggleSearch = () => {
    if (searchOpen) {
      setInput('');
      setSearch('');
    }
    setSearchOpen(!searchOpen);
  };
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  React.useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);
  const categoryId = filters.category;
  const activeCount = [categoryId !== null, filters.price, filters.rating, filters.sort].filter(Boolean).length;
  const [subcategoryId, setSubcategoryId] = useState<number | null>(null);
  const categories = useQuery({
    queryKey: ['ecommerce', 'department-categories', section],
    queryFn: async (): Promise<Category[]> => {
      const response = await fetchCategoriesScreenAll(section);
      return response.data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
  const selectedCategory = categories.data?.find(category => category.id === categoryId);
  const productsQuery = useInfiniteQuery({
    queryKey: ['ecommerce', 'department-products', section, filters, subcategoryId, search],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { sortBy, sortOrder } = sorts[filters.sort];
      const { priceMin, priceMax } = prices[filters.price];
      const options = {
        section, page: pageParam, limit: PAGE_SIZE, search, sortBy, sortOrder,
        priceMin, priceMax, ratingMin: filters.rating || undefined,
      };
      const response = subcategoryId !== null
        ? await fetchProductsBySubcategoryId(subcategoryId, options)
        : categoryId !== null
          ? await fetchCategoriesByID(categoryId, options)
          : await fetchAllProducts({ section, page: pageParam, pageSize: PAGE_SIZE, search, sortBy, sortOrder });
      const products = (response.products ?? response.data?.products ?? response.data ?? []).map(normalizeProduct);
      return { products, nextPage: (response.hasMore ?? response.data?.hasMore ?? products.length === PAGE_SIZE) ? pageParam + 1 : undefined };
    },
    getNextPageParam: lastPage => lastPage.nextPage,
    staleTime: 5 * 60 * 1000,
  });
  const products = useMemo(() => {
    const unique = new Map();
    productsQuery.data?.pages.forEach(page => page.products.forEach(product => unique.set(product.id ?? product.product_id, product)));
    return Array.from(unique.values());
  }, [productsQuery.data]);
  const chooseCategory = (id: number | null) => {
    setFilters(id === null ? { ...defaults, sort: filters.sort } : { ...filters, category: id });
    setSubcategoryId(null);
  };

  const filterHint = draft.category === null ? 'Select a category first to filter by price or rating.' : undefined;
  const reset = () => {
    setFilters(defaults);
    setSubcategoryId(null);
    setInput('');
    setSearch('');
  };
  const header = (
    <View>

      {categories.isLoading ? <ActivityIndicator color={foreground} /> : categories.isError ? (
        <TouchableOpacity accessibilityRole="button" style={styles.message} onPress={() => categories.refetch()}>
          <Text style={{ color: theme.text }}>Unable to load categories. Tap to retry.</Text>
        </TouchableOpacity>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {[{ id: null, name: 'All', image: undefined }, ...(categories.data ?? [])].map(category => {
            const selected = categoryId === category.id;
            return (
              <TouchableOpacity key={category.id ?? 'all'} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => chooseCategory(category.id)} style={styles.category}>
                <View style={[styles.categoryImage, { backgroundColor: selected && !category.image ? foreground : surface, borderColor: selected ? foreground : border }]}>
                  {category.image ? <Image source={{ uri: getProductImageUrl(category.image) }} style={styles.image} resizeMode="contain" /> : <MaterialCommunityIcons name="view-grid-outline" size={21} color={selected ? surface : theme.text} />}
                </View>
                <Text numberOfLines={2} style={[styles.categoryLabel, { color: selected ? foreground : theme.secondaryText }]}>{category.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      {Boolean(selectedCategory?.subcategories?.length) && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[{ id: null, name: 'All' }, ...(selectedCategory?.subcategories ?? [])].map(subcategory => (
            <TouchableOpacity key={subcategory.id ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: subcategoryId === subcategory.id }} onPress={() => setSubcategoryId(subcategory.id)} style={[styles.chip, { borderColor: subcategoryId === subcategory.id ? foreground : border, backgroundColor: subcategoryId === subcategory.id ? foreground : surface }]}>
              <Text style={[styles.chipText, { color: subcategoryId === subcategory.id ? (isDark ? "#18181B" : "#FFFFFF") : foreground }]}>{subcategory.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
      <Text style={[styles.heading, { color: theme.text }]}>{selectedCategory?.subcategories?.find(item => item.id === subcategoryId)?.name ?? selectedCategory?.name ?? `All ${title} products`}</Text>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#202020' : '#F1F1F1'} />
      <AddressHeader
        title={title}
        onBack={() => navigation.goBack()}
        rightContent={
          <View style={styles.toolbar}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={searchOpen ? 'Close search' : 'Search products'}
              accessibilityState={{ expanded: searchOpen }} onPress={toggleSearch} style={styles.headerButton}>
              <MaterialCommunityIcons name="magnify" size={23} color={foreground} />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Filters, ${activeCount} active`}
              onPress={() => { Keyboard.dismiss(); setDraft(filters); setShowFilters(true); }}
              style={styles.headerButton}>
              <MaterialCommunityIcons name="tune-variant" size={22} color={foreground} />
              {!!activeCount && <Text style={[styles.chipText, { color: foreground }]}>{activeCount}</Text>}
            </TouchableOpacity>
          </View>
        }
      />
      {searchOpen && (
        <View style={[styles.search, { backgroundColor: surface, borderColor: border }]}>
          <MaterialCommunityIcons name="magnify" size={21} color={theme.secondaryText} />
          <TextInput autoFocus
            accessibilityLabel={`Search ${title} products`}
            placeholder={`Search ${title} products`}
            placeholderTextColor={theme.secondaryText}
            style={[styles.input, { color: foreground }]}
            value={input}
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => setSearch(input.trim())}
            onChangeText={setInput}
          />
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close search" hitSlop={10} onPress={toggleSearch}>
            <MaterialCommunityIcons name="close-circle" size={19} color={theme.secondaryText} />
          </TouchableOpacity>
        </View>
      )}
      {showFilters && (
        <FilterSidebar
          visible
          onClose={() => setShowFilters(false)}
          onClear={() => { setFilters(defaults); setSubcategoryId(null); }}
          onApply={() => {
            if (draft.category !== categoryId) setSubcategoryId(null);
            setFilters(draft);
          }}
          sections={[
            {
              key: 'category', title: 'Category',
              options: (categories.data ?? []).map(({ id, name }) => ({
                id: String(id), label: name, checked: draft.category === id,
                onPress: () => setDraft(draft.category === id
                  ? { ...defaults, sort: draft.sort }
                  : { ...draft, category: id }),
              })),
            },
            {
              key: 'price', title: 'Price', hint: filterHint,
              options: filterHint ? [] : prices.slice(1).map(({ label }, index) => ({
                id: String(index), label, checked: draft.price === index + 1,
                onPress: () => setDraft({ ...draft, price: draft.price === index + 1 ? 0 : index + 1 }),
              })),
            },
            {
              key: 'rating', title: 'Ratings', hint: filterHint,
              options: filterHint ? [] : [4, 3].map(rating => ({
                id: String(rating), label: rating + '\u2605 & above', checked: draft.rating === rating,
                onPress: () => setDraft({ ...draft, rating: draft.rating === rating ? 0 : rating }),
              })),
            },
            {
              key: 'sort', title: 'Sort By',
              options: sorts.map(({ label }, sort) => ({
                id: String(sort), label, checked: draft.sort === sort,
                onPress: () => setDraft({ ...draft, sort }),
              })),
            },
          ]}
        />
      )}
      <FlatList
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        key={JSON.stringify([section, filters, subcategoryId, search])}
        data={products}
        numColumns={2}
        keyExtractor={item => String(item.id ?? item.product_id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 24 + Math.max(insets.bottom, tabBarInset) }]}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={header}
        renderItem={({ item }) => <ProductCard item={item} cardWidth={(width - 44) / 2} shouldLoadImage />}
        onEndReachedThreshold={0.4}
        onEndReached={() => { if (productsQuery.hasNextPage && !productsQuery.isFetching && !productsQuery.isError) { productsQuery.fetchNextPage(); } }}
        ListEmptyComponent={productsQuery.isLoading ? <ActivityIndicator style={styles.message} color={foreground} /> : !productsQuery.isError ? (
          <View style={styles.message}>
            <Text style={[styles.sheetTitle, { color: foreground }]}>No products found</Text>
            {!!(search || activeCount) && (
              <TouchableOpacity accessibilityRole="button" style={styles.message} onPress={reset}>
                <Text style={[styles.chipText, { color: foreground }]}>Clear search and filters</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
        ListFooterComponent={productsQuery.isFetchingNextPage ? <ActivityIndicator style={styles.message} color={foreground} /> : productsQuery.isError ? (
          <TouchableOpacity accessibilityRole="button" style={styles.message} onPress={() => products.length ? productsQuery.fetchNextPage() : productsQuery.refetch()}>
            <Text style={{ color: theme.text }}>Unable to load products. Tap to retry.</Text>
          </TouchableOpacity>
        ) : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  toolbar: { flexDirection: 'row' },
  search: { marginHorizontal: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, minHeight: 46 },
  input: { flex: 1, paddingVertical: 9, fontSize: 14 },
  headerButton: { minWidth: 44, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  sheetTitle: { fontSize: 19, fontWeight: '700' },
  heading: { fontSize: 17, fontWeight: '700', marginTop: 18, marginBottom: 12 },
  categories: { gap: 8, paddingTop: 16 },
  category: { width: 62, alignItems: 'center' },
  categoryImage: { width: 48, height: 48, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  image: { width: 36, height: 36 },
  categoryLabel: { fontSize: 11, lineHeight: 14, fontWeight: '600', textAlign: 'center', marginTop: 6 },
  chips: { gap: 8, paddingVertical: 12 },
  chip: { borderWidth: 1, borderRadius: 999, minHeight: 42, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  chipText: { fontSize: 13, fontWeight: '600' },
  row: { justifyContent: 'space-between', marginBottom: 12 },
  message: { fontSize: 13, lineHeight: 20, padding: 24, textAlign: 'center', alignItems: 'center' },
});
