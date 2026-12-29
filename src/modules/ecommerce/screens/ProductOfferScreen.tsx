import React, { useMemo, useRef } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';

import { usePromotionProducts } from './usePromotionProducts';
import ProductHeadColor from '../constants/heading/Poduct_Head_Color';
import ProductCount from '../components/common/ProductCount';
import ProductCard from '../constants/product_cart/ProductCard';
import SkeletonBox from '../../services/component/constant/SkeletonBox';
import { fetchProductsByIds, uniqueProductIds } from '../api/ProductsByIdsAPI';
import { normalizeProduct } from '../utils/normalizeProduct';
import type { HomeStackParamList } from '../navigation/types';
import { useAppTheme } from '../../../theme/ThemeContext';

type OfferRoute = RouteProp<HomeStackParamList, 'ProductOffer'>;
type Navigation = NativeStackNavigationProp<HomeStackParamList>;

const toCardProduct = (product: any) => normalizeProduct({
  ...product,
  id: product.product_id ?? product.id,
  title: product.title ?? product.product_name,
  brand: product.brand ?? product.brand_name,
  price: product.price ?? product.sale_price ?? product.final_price,
  originalPrice: product.originalPrice ?? product.original_sale_price ?? product.original_price ?? product.mrp,
  image: product.image,
});

/**
 * Products an admin picked for a banner / splash, by ID, in the admin's order.
 * Unavailable products are simply missing; if none remain the user gets a
 * clear message and a Back button. Guests can browse (optionalAuth).
 */
export default function ProductOfferScreen() {
  const navigation = useNavigation<Navigation>();
  const { params } = useRoute<OfferRoute>();
  const { theme } = useAppTheme();
  const { width } = useWindowDimensions();
  const pulse = useRef(new Animated.Value(0)).current;
  const cardWidth = (width - 44) / 2;
  const ids = useMemo(() => uniqueProductIds(params.productIds ?? []), [params.productIds]);

  const { data: products = [], isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['ecommerce', 'product-offer', ids.join(',')],
    queryFn: () => fetchProductsByIds(ids),
    select: (rows: any[]) => rows.map(toCardProduct),
    enabled: ids.length > 0,
    retry: 1,
  });

  const { results, controls, clear, toggleSearch, clearLabel } = usePromotionProducts(products);
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : undefined);
  const skeletons = useMemo(() => Array.from({ length: 6 }), []);

  const message = (text: string, action: string, onPress: () => void) => (
    <View style={styles.emptyWrap}>
      <Text style={[styles.emptyText, { color: theme.secondaryText }]}>{text}</Text>
      <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button, { borderColor: theme.text }]}>
        <Text style={[styles.buttonText, { color: theme.text }]}>{action}</Text>
      </Pressable>
    </View>
  );

  let body: React.ReactNode;
  if (ids.length > 0 && isLoading) {
    body = (
      <View style={styles.skeletonGrid}>
        {skeletons.map((_, index) => (
          <View key={index} style={[styles.skeletonCard, { width: cardWidth, backgroundColor: theme.card }]}>
            <SkeletonBox pulse={pulse} width="100%" height={cardWidth} borderRadius={14} />
            <SkeletonBox pulse={pulse} width="86%" height={12} borderRadius={999} style={styles.skeletonText} />
            <SkeletonBox pulse={pulse} width="58%" height={10} borderRadius={999} style={styles.skeletonTextSmall} />
          </View>
        ))}
      </View>
    );
  } else if (isError) {
    // Network/server failure: offer a retry, never navigate away on our own.
    body = message(
      isRefetching ? 'Retrying…' : 'Unable to load products. Check your connection and try again.',
      'Try again',
      () => { refetch(); },
    );
  } else if (!products.length) {
    body = message('These products are no longer available', 'Back', goBack);
  } else if (!results.length) {
    body = message('No products match your search or filters.', clearLabel, clear);
  } else {
    body = (
      <FlatList
        data={results}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        numColumns={2}
        keyExtractor={(item: any) => String(item.id)}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <ProductCard listing
            item={item}
            cardWidth={cardWidth}
            shouldLoadImage
            onProductPress={(productId, product) => navigation.navigate('ProductDescription', {
              productId,
              variantId: product.variant_id,
            })}
          />
        )}
        ListFooterComponent={<View style={styles.footerSpace} />}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ProductHeadColor showSearch={products.length > 0} onSearchPress={toggleSearch} title={params.title || 'Offers'} onBackPress={goBack} />
      {!isError && products.length > 0 && controls}
      <ProductCount count={results.length} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 12 },
  row: { justifyContent: 'space-between', marginBottom: 12 },
  skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 16 },
  skeletonCard: { borderRadius: 14, padding: 6, marginBottom: 12 },
  skeletonText: { marginTop: 8 },
  skeletonTextSmall: { marginTop: 6 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  emptyText: { fontSize: 15, textAlign: 'center' },
  button: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 10 },
  buttonText: { fontSize: 14, fontWeight: '700' },
  footerSpace: { height: 24 },
});
