import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo } from "react";
import { AppState, ImageBackground, View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from "react-native";
import { useQuery } from "@tanstack/react-query";
import LinearGradient from '../../../common/components/AppGradient';
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { HomeStackParamList } from "../../navigation/types";
import ProductCard from "../../constants/product_cart/ProductCard";
import HorizontalProductList from "../common/HorizontalProductList";
import { fetchActiveFeaturedCampaign, type FeaturedCampaignProduct } from "../../api/ProductApi";
import { normalizeProduct } from "../../utils/normalizeProduct";
import { PROMO_CARD_GAP } from "../../constants/cardLayout";
import HomeSectionSkeleton from "./HomeSectionSkeleton";
import { queryClient } from "../../../../query/queryClient";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const FEATURED_CAMPAIGN_QUERY_KEY = ["ecommerce", "home", "featured-campaign"] as const;
const FEATURED_CAMPAIGN_STALE_TIME = 30 * 1000;
const FEATURED_CAMPAIGN_REFRESH_INTERVAL = 60 * 1000;

const normalizeCampaignColor = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const color = value.trim();
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : undefined;
};

export default function FeaturesProduct() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>();
  const { theme, isDark } = useAppTheme();
  const { width } = useWindowDimensions();

  const { data: campaign, isLoading } = useQuery({
    queryKey: FEATURED_CAMPAIGN_QUERY_KEY,
    queryFn: fetchActiveFeaturedCampaign,
    staleTime: FEATURED_CAMPAIGN_STALE_TIME,
    gcTime: 30 * 60 * 1000,
    placeholderData: (previousData) => previousData,
    refetchInterval: FEATURED_CAMPAIGN_REFRESH_INTERVAL,
    refetchIntervalInBackground: false,
    refetchOnMount: true,
  });

  useEffect(() => {
    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener("change", nextState => {
      if (previousState !== "active" && nextState === "active") {
        queryClient.invalidateQueries({ queryKey: FEATURED_CAMPAIGN_QUERY_KEY });
      }
      previousState = nextState;
    });

    return () => subscription.remove();
  }, []);

  const products = useMemo(
    () => {
      const seen = new Set<string>();
      return (Array.isArray(campaign?.products) ? campaign.products : [])
        .filter((product): product is FeaturedCampaignProduct => {
          const id = product?.product_id;
          if (id === undefined || id === null || String(id).trim() === "") return false;
          const key = String(id);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 10)
        .map(product => normalizeProduct({ ...product, id: product.product_id }));
    },
    [campaign?.products]
  );

  const firstRow = useMemo(() => products.slice(0, 5), [products]);
  const secondRow = useMemo(() => products.slice(5, 10), [products]);
  const cardWidth = Math.round(Math.min(width - 32, Math.max(120, width >= 768 ? width * 0.22 : width * 0.42)));

  const handleViewAll = useCallback(() => {
    if (!campaign) return;
    navigation.navigate("FeaturedCampaignProducts", {
      campaignId: campaign.campaign_id,
      title: campaign.title,
    });
  }, [campaign, navigation]);

  const handleProductPress = useCallback((productId: string | number, item: any) => {
    if (!campaign) return;
    navigation.navigate("ProductDescription", {
      productId,
      variantId: item?.variant_id ?? item?.variantId,
      campaignId: campaign.campaign_id,
    });
  }, [campaign, navigation]);

  const renderCard = React.useCallback(
    ({ item, shouldLoadImage }: { item: any; index: number; shouldLoadImage: boolean }) => (
      <ProductCard
        item={item}
        cardWidth={cardWidth}
        shouldLoadImage={shouldLoadImage}
        onProductPress={handleProductPress}
      />
    ),
    [cardWidth, handleProductPress]
  );

  if (isLoading && !campaign) {
    return <HomeSectionSkeleton height={620} backgroundColor={theme.background} />;
  }

  if (!campaign || products.length === 0) return null;

  const background = campaign.background;
  const configuredColors = Array.isArray(background?.colors)
    ? background.colors.map(normalizeCampaignColor).filter((color): color is string => Boolean(color))
    : [];
  const firstColor = configuredColors[0] ?? normalizeCampaignColor(theme.background) ?? "#FFFFFF";
  const backgroundType = background?.type;
  const gradientColors: [string, string] = [
    firstColor,
    backgroundType === "gradient" ? configuredColors[1] ?? firstColor : firstColor,
  ];
  const imageUrl = typeof background?.image_url === "string" &&
    /^https:\/\/[^/]+/i.test(background.image_url.trim())
    ? background.image_url.trim()
    : undefined;
  const useImage = backgroundType === "image" && Boolean(imageUrl);
  const useGradient = backgroundType === "gradient";
  const title = typeof campaign.title === "string" ? campaign.title.trim() : "";
  const viewAll = translateUi('common:viewAll');
  const productsContent = (
    <View style={styles.contentWrap}>
      <HorizontalProductList
        data={firstRow}
        itemWidth={cardWidth}
        gap={PROMO_CARD_GAP}
        estimatedItemSize={cardWidth + PROMO_CARD_GAP}
        keyExtractor={item => String(item.product_id)}
        renderCard={renderCard}
      />
      {secondRow.length > 0 ? (
        <HorizontalProductList
          data={secondRow}
          itemWidth={cardWidth}
          gap={PROMO_CARD_GAP}
          estimatedItemSize={cardWidth + PROMO_CARD_GAP}
          keyExtractor={item => String(item.product_id)}
          renderCard={renderCard}
        />
      ) : null}
    </View>
  );

  return (
    <View style={[styles.section, { backgroundColor: theme.background }]}>
      <View style={styles.headerRow}>
        {!!title && (
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
            {title}
          </Text>
        )}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleViewAll}
          accessibilityRole="button"
          accessibilityLabel={viewAll}
          style={[
            styles.viewAllBtn,
            isDark ? styles.buttonDark : styles.buttonLight,
          ]}
        >
          <Text style={[styles.viewAllText, { color: theme.text }]}>{viewAll}</Text>
        </TouchableOpacity>
      </View>
      {useImage && imageUrl ? (
        <ImageBackground source={{ uri: imageUrl }} resizeMode="cover">
          <LinearGradient colors={["rgba(0,0,0,0.18)", "rgba(0,0,0,0.34)"]}>
            {productsContent}
          </LinearGradient>
        </ImageBackground>
      ) : useGradient ? (
        <LinearGradient colors={gradientColors}>{productsContent}</LinearGradient>
      ) : (
        <View style={{ backgroundColor: firstColor }}>{productsContent}</View>
      )}
    </View>
  );
}

export const prefetchFeaturesProductSection = () =>
  queryClient.prefetchQuery({
    queryKey: FEATURED_CAMPAIGN_QUERY_KEY,
    queryFn: fetchActiveFeaturedCampaign,
    staleTime: FEATURED_CAMPAIGN_STALE_TIME,
  });

const styles = StyleSheet.create({
  section: { width: "100%", marginTop: 12, marginBottom: 16 },
  headerRow: { alignItems: "center", paddingHorizontal: 16, marginBottom: 16, gap: 6 },
  heading: { textAlign: "center", fontSize: 18, fontWeight: "800", letterSpacing: -0.5 },
  viewAllBtn: {
    alignSelf: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  buttonDark: { backgroundColor: "rgba(255,255,255,0.12)" },
  buttonLight: { backgroundColor: "rgba(0,0,0,0.06)" },
  viewAllText: { fontSize: 12, fontWeight: "800" },
  contentWrap: { paddingTop: 16, paddingBottom: 18 },
});
