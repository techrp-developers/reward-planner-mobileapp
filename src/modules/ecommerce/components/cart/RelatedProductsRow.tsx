import React, { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import ProductCard from "../../constants/product_cart/ProductCard";
import HorizontalProductList from "../common/HorizontalProductList";
import { fetchAllProducts, fetchSimilarProducts } from "../../api/ProductApi";
import { normalizeProduct } from "../../utils/normalizeProduct";
import type { HomeStackParamList } from "../../navigation/types";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const pickList = (res: any): any[] => {
  const raw =
    res?.products ?? res?.product ?? res?.items ?? res?.similarProducts ?? res?.relatedProducts ??
    res?.data?.products ?? res?.data?.product ?? res?.data?.items ??
    res?.data?.similarProducts ?? res?.data?.relatedProducts ?? res?.data ?? [];
  return Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
};

export default function RelatedProductsRow({ productId, title }: { productId: number; title: string }) {
  const { theme } = useAppTheme();
  const navigation = useNavigation<Nav>();
  const { width } = useWindowDimensions();
  const cardWidth = Math.round(width * 0.47);

  const { data: products = [] } = useQuery({
    queryKey: ["ecommerce", "related-row", productId],
    enabled: !!productId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      let list = pickList(await fetchSimilarProducts({ productId })).filter(
        (item: any) => String(item?.product_id ?? item?.id) !== String(productId)
      );
      if (list.length === 0) {
        list = pickList(await fetchAllProducts()).filter(
          (item: any) => String(item?.product_id ?? item?.id) !== String(productId)
        );
      }
      return list.slice(0, 12).map((item: any, index: number) => {
        const normalized = normalizeProduct(item);
        return { ...normalized, id: String(item?.product_id ?? item?.id ?? `rel-${index}`) };
      });
    },
  });

  const renderCard = useMemo(
    () => ({ item, shouldLoadImage }: { item: any; index: number; shouldLoadImage: boolean }) => (
      <ProductCard
        item={item}
        cardWidth={cardWidth}
        shouldLoadImage={shouldLoadImage}
        onProductPress={(id) => navigation.push("ProductDescription", { productId: id as any })}
      />
    ),
    [cardWidth, navigation]
  );

  if (products.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {products.length > 4 && (
          <TouchableOpacity
            style={styles.viewAll}
            onPress={() => navigation.navigate("ProductScreen", { source: "all", title })}
          >
            <Text style={[styles.viewAllText, { color: theme.text }]}>View All</Text>
            <MaterialCommunityIcons name="chevron-right" size={18} color={theme.text} />
          </TouchableOpacity>
        )}
      </View>
      <HorizontalProductList
        data={products}
        itemWidth={cardWidth}
        gap={12}
        keyExtractor={(item) => String(item.id)}
        renderCard={renderCard}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  title: { fontSize: 17, fontWeight: "800" },
  viewAll: { flexDirection: "row", alignItems: "center" },
  viewAllText: { fontSize: 13, fontWeight: "700" },
});
