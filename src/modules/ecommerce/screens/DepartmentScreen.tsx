import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StatusBar, FlatList, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../navigation/types';
import { fetchAllProducts, fetchCategoriesByID, fetchCategoriesScreenAll, fetchProductsBySubcategoryId, getProductImageUrl } from '../api/ProductApi';
import { normalizeProduct } from '../utils/normalizeProduct';
import ProductCard from '../constants/product_cart/ProductCard';
import AddressHeader from '../components/ItemCardAddress/AddressHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../bottombar/BottomTabsInsetContext';
import { useAppTheme } from '../../../theme/ThemeContext';

type Category = { id: number; name: string; image?: string; subcategories: Category[] };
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
  const foreground = isDark ? '#F5F5F5' : '#292929';
  const border = isDark ? '#404040' : '#DDDDDD';
  const surface = isDark ? '#18181B' : '#FFFFFF';
  const { width } = useWindowDimensions();
  const [categoryId, setCategoryId] = useState<number | null>(null);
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
    queryKey: ['ecommerce', 'department-products', section, categoryId, subcategoryId],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const options = { section, page: pageParam, limit: PAGE_SIZE };
      const response = subcategoryId !== null
        ? await fetchProductsBySubcategoryId(subcategoryId, options)
        : categoryId !== null
          ? await fetchCategoriesByID(categoryId, options)
          : await fetchAllProducts({ section, page: pageParam, pageSize: PAGE_SIZE });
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
    setCategoryId(id);
    setSubcategoryId(null);
  };

  const header = (
    <View>
      <Text style={[styles.heading, { color: theme.text }]}>Explore {title}</Text>
      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Browse categories and find your next favourite</Text>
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
                <View style={[styles.categoryImage, { backgroundColor: surface, borderColor: selected ? foreground : border }]}>
                  {category.image ? <Image source={{ uri: getProductImageUrl(category.image) }} style={styles.image} resizeMode="contain" /> : <MaterialCommunityIcons name="view-grid-outline" size={28} color={selected ? foreground : theme.text} />}
                </View>
                <Text style={[styles.categoryLabel, { color: selected ? foreground : theme.text }]}>{category.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      {Boolean(selectedCategory?.subcategories.length) && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[{ id: null, name: 'All' }, ...(selectedCategory?.subcategories ?? [])].map(subcategory => (
            <TouchableOpacity key={subcategory.id ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: subcategoryId === subcategory.id }} onPress={() => setSubcategoryId(subcategory.id)} style={[styles.chip, { borderColor: subcategoryId === subcategory.id ? foreground : border, backgroundColor: subcategoryId === subcategory.id ? foreground : surface }]}>
              <Text style={[styles.chipText, { color: subcategoryId === subcategory.id ? (isDark ? "#18181B" : "#FFFFFF") : foreground }]}>{subcategory.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
      <Text style={[styles.heading, { color: theme.text }]}>{selectedCategory?.subcategories.find(item => item.id === subcategoryId)?.name ?? selectedCategory?.name ?? `All ${title} products`}</Text>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: isDark ? "#09090B" : "#F5F5F5" }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#202020' : '#F1F1F1'} />
      <AddressHeader title={title} onBack={() => navigation.goBack()} />
      <FlatList
        key={`${section}:${categoryId}:${subcategoryId}`}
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
        ListEmptyComponent={productsQuery.isLoading ? <ActivityIndicator style={styles.message} color={foreground} /> : !productsQuery.isError ? <Text style={[styles.message, { color: theme.secondaryText }]}>No products here yet. Check back soon.</Text> : null}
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
  heading: { fontSize: 17, fontWeight: '700', textAlign: 'center', marginTop: 22, marginBottom: 14 },
  subtitle: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginBottom: 18 },
  categories: { gap: 12, paddingBottom: 8 },
  category: { width: 80, alignItems: 'center' },
  categoryImage: { width: 70, height: 70, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  image: { width: 54, height: 54 },
  categoryLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 8 },
  chips: { gap: 8, paddingVertical: 12 },
  chip: { borderWidth: 1, borderRadius: 999, minHeight: 42, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  chipText: { fontSize: 13, fontWeight: '600' },
  row: { justifyContent: 'space-between', marginBottom: 12 },
  message: { fontSize: 13, lineHeight: 20, padding: 24, textAlign: 'center', alignItems: 'center' },
});
