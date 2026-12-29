import appI18n from '../../../../i18n';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  Animated,
  Easing,
  GestureResponderEvent,
} from "react-native";
import FontAwesome from "react-native-vector-icons/FontAwesome";

import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import type { HomeStackParamList } from "../../navigation/types";
import { checkWishlist, isWishlistPresent, setWishlistState } from "../../api/WishlistApi";
import OptimizedImage from "../../components/common/OptimizedImage";
import { normalizeProduct } from "../../utils/normalizeProduct";
import { fetchProductDetailsByID } from "../../api/ProductApi";
import { useAppTheme } from "../../../../theme/ThemeContext";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../../common/auth/context/AuthContext";

const { width: screenWidth } = Dimensions.get("window");

const PADDING = screenWidth * 0.03;
const GAP = screenWidth * 0.02;
const CARD_WIDTH = (screenWidth - PADDING * 2 - GAP * 2) / 3;
const RP_PRICE_COLOR = "#F2811D";
type Nav = NativeStackNavigationProp<HomeStackParamList>;

type Props = {
  item: any;
  listing?: boolean;
  cardWidth?: number;
  shouldLoadImage?: boolean;
  onProductPress?: (productId: string | number, item: any) => void;
  /** Text sits directly on a dark section background (no white card). */
  onDark?: boolean;
};

const getProductId = (item: any) => item?.id ?? item?.product_id ?? item?.productId;
const getVariantId = (item: any) =>
  item?.variant_id ??
  item?.variantId ??
  item?.default_variant_id ??
  item?.variants?.[0]?.variant_id ??
  item?.variants?.[0]?.id;
const getProductImage = (item: any) =>
  item?.image ??
  item?.image_url ??
  item?.thumbnail ??
  (Array.isArray(item?.images) ? item.images[0] : undefined);

const formatRpPriceValue = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(2);

// Single source of truth: rp_price is shown only when it's a finite number > 0.
// null / undefined / "" / 0 / "0" / "0.00" (and any other non-positive value)
// all mean "no RP price" \u2014 redeem_coins and reward.enabled are never consulted.
const getRpPriceText = (rpPrice: unknown): string | undefined => {
  if (rpPrice === null || rpPrice === undefined || rpPrice === "") {
    return undefined;
  }

  const normalizedRpPrice =
    typeof rpPrice === "string"
      ? rpPrice.replace(/[^0-9.-]/g, "")
      : rpPrice;
  const numericRpPrice = Number(normalizedRpPrice);

  if (!Number.isFinite(numericRpPrice) || numericRpPrice <= 0) {
    return undefined;
  }

  return `RP \u20B9${formatRpPriceValue(numericRpPrice)}`;
};

const hasWishlistFlag = (item: any) =>
  item?.is_wishlist !== undefined || item?.is_wishlisted !== undefined;

const getWishlistFlag = (item: any) => {
  const value = item?.is_wishlisted ?? item?.is_wishlist;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;

  const normalized = String(value ?? "").trim().toLowerCase();
  return ["1", "true", "yes", "y"].includes(normalized);
};

const ProductCardComponent = ({
  item,
  cardWidth,
  shouldLoadImage = true,
  onProductPress,
  listing = false,
  onDark = false,
}: Props) => {
  const navigation = useNavigation<Nav>();
  const { isDark, theme } = useAppTheme();
  const txt = onDark ? "#FFFFFF" : theme.text;
  const sec = onDark ? "#A1A1AA" : theme.secondaryText;
  const invertedUi = isDark || onDark;
  const [wishLoading, setWishLoading] = useState(false);
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const [buying, setBuying] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [adding, setAdding] = useState(false);
  const [btnWidth, setBtnWidth] = useState(0);
  const cartAnim = useRef(new Animated.Value(0)).current;
  const [wishlisted, setWishlisted] = useState(() => getWishlistFlag(item));
  const [resolvedVariantId, setResolvedVariantId] = useState<any>(() => getVariantId(item));

  const usedCardWidth = cardWidth ?? CARD_WIDTH;
  const normalizedProduct = useMemo(() => normalizeProduct(item), [item]);

  const rating = Number(normalizedProduct.rating);
  const subtitle = item?.variant_name || item?.brand || item?.brand_name;
  const productId = getProductId(item);
  const variantId = getVariantId(item);

  // Responsive size calculations based on actual card width
  const calculations = useMemo(() => ({
    imageDynamicSize: Math.round((usedCardWidth - 16) * 0.93),
    borderRadius: 14,

    cardMinHeight: Math.round(Math.min(Math.max(usedCardWidth * 2.18, 238), 286)),
    fontSizeLabel: Math.max(11, Math.round(usedCardWidth * 0.07)),
    fontSizeReview: Math.max(9, Math.round(usedCardWidth * 0.066)),
    fontSizePrice: Math.max(12, Math.round(usedCardWidth * 0.096)),
    fontSizeOriginal: Math.max(9, Math.round(usedCardWidth * 0.065)),
    fontSizeDiscount: Math.max(9, Math.round(usedCardWidth * 0.07)),
  }), [usedCardWidth]);

  const goToDetails = useCallback(() => {
    if (!productId) return;
    if (onProductPress) {
      onProductPress(productId, item);
      return;
    }
    navigation.navigate("ProductDescription", { productId });
  }, [item, navigation, onProductPress, productId]);

  const firstImage = useMemo(() => {
    const candidates = [
      ...(Array.isArray(item?.images) ? item.images : []),
      item?.image,
      item?.image_url,
      item?.thumbnail,
    ];
    return candidates.find((candidate) => String(candidate || "").trim()) || "";
  }, [item?.image, item?.image_url, item?.images, item?.thumbnail]);

  useEffect(() => {
    setWishlisted(getWishlistFlag(item));
    setResolvedVariantId(variantId);
  }, [item, productId, variantId]);

  useEffect(() => {
    const parsedProductId = Number(productId);
    const initialVariantId = Number(variantId);

    if (
      hasWishlistFlag(item) ||
      !shouldLoadImage ||
      !parsedProductId ||
      Number.isNaN(parsedProductId)
    ) {
      return;
    }

    let cancelled = false;

    const syncWishlistState = async () => {
      const candidateVariantIds: number[] = [];
      const addCandidate = (value: unknown) => {
        const parsed = Number(value);
        if (parsed && !Number.isNaN(parsed) && !candidateVariantIds.includes(parsed)) {
          candidateVariantIds.push(parsed);
        }
      };

      addCandidate(initialVariantId);

      if (candidateVariantIds.length === 0) {
        try {
          const details = await fetchProductDetailsByID(parsedProductId);
          addCandidate(details?.default_variant_id);
          addCandidate(details?.variant_id);

          const variants = Array.isArray(details?.variants) ? details.variants : [];
          variants.forEach((variant: any) => addCandidate(variant?.variant_id ?? variant?.id));
        } catch {
          return;
        }
      }

      for (const candidateVariantId of candidateVariantIds) {
        try {
          const response = await checkWishlist(parsedProductId, candidateVariantId);

          if (cancelled) return;

          if (isWishlistPresent(response)) {
            setResolvedVariantId(candidateVariantId);
            setWishlisted(true);
            return;
          }
        } catch {
          // Ignore auth/check failures and keep the list-provided flag.
        }
      }

      if (!cancelled) {
        setWishlisted(false);
      }

      if (!cancelled && candidateVariantIds[0]) {
        setResolvedVariantId(candidateVariantIds[0]);
      }
    };

    syncWishlistState();

    return () => {
      cancelled = true;
    };
  }, [item, productId, shouldLoadImage, variantId]);

  const handleWishlist = useCallback(async () => {
    if (wishLoading) return;

    const parsedProductId = Number(productId);
    const parsedVariantId = Number(resolvedVariantId ?? variantId);

    if (!parsedProductId || Number.isNaN(parsedProductId)) {
      Alert.alert(appI18n.t('common:wishlist'), appI18n.t('common:invalidProduct'));
      return;
    }

    if (!parsedVariantId || Number.isNaN(parsedVariantId)) {
      Alert.alert(appI18n.t('common:wishlist'), appI18n.t('common:missingVariant'));
      return;
    }

    try {
      setWishLoading(true);
      const result = await setWishlistState(parsedProductId, parsedVariantId, !wishlisted);
      setWishlisted(result.wishlisted);
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Failed to update wishlist";
      Alert.alert(appI18n.t('common:wishlist'), String(message));
    } finally {
      setWishLoading(false);
    }
  }, [productId, resolvedVariantId, variantId, wishLoading, wishlisted]);

  const handleWishlistPress = useCallback(
    (event: GestureResponderEvent) => {
      event.stopPropagation();
      handleWishlist();
    },
    [handleWishlist]
  );

  const handleAddToCart = useCallback(async () => {
    if (adding) return;
    if (addedToCart) {
      navigation.navigate("Cart" as any);
      return;
    }
    const parsedProductId = Number(productId);
    if (!parsedProductId || Number.isNaN(parsedProductId)) {
      Alert.alert("Cart", "Invalid product");
      return;
    }
    try {
      setAdding(true);
      let vId = Number(resolvedVariantId ?? variantId);
      if (!vId || Number.isNaN(vId)) {
        const details = await fetchProductDetailsByID(parsedProductId);
        vId = Number(
          details?.default_variant_id ??
            details?.variant_id ??
            details?.variants?.[0]?.variant_id ??
            details?.variants?.[0]?.id
        );
      }
      if (!vId || Number.isNaN(vId)) {
        Alert.alert("Cart", "Please choose a variant");
        navigation.navigate("ProductDescription", { productId });
        return;
      }
      await addItem(parsedProductId, vId, 1);
      cartAnim.setValue(0);
      Animated.timing(cartAnim, {
        toValue: 1,
        duration: 1300,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(() => setAddedToCart(true));
    } catch (error: any) {
      Alert.alert("Cart", String(error?.response?.data?.message || error?.message || "Failed to add to cart"));
    } finally {
      setAdding(false);
    }
  }, [adding, addedToCart, addItem, cartAnim, navigation, productId, resolvedVariantId, variantId]);

  const handleBuyNow = useCallback(async () => {
    if (buying) return;
    if (!isAuthenticated) {
      Alert.alert(appI18n.t("common:loginRequired"), "Please login to buy products.");
      const parent = (navigation as any)?.getParent?.();
      if (parent && typeof parent.navigate === "function") parent.navigate("AuthStack");
      return;
    }
    const parsedProductId = Number(productId);
    if (!parsedProductId || Number.isNaN(parsedProductId)) {
      Alert.alert("Buy Now", "Invalid product");
      return;
    }
    try {
      setBuying(true);
      let vId = Number(resolvedVariantId ?? variantId);
      if (!vId || Number.isNaN(vId)) {
        const details = await fetchProductDetailsByID(parsedProductId);
        vId = Number(
          details?.default_variant_id ??
            details?.variant_id ??
            details?.variants?.[0]?.variant_id ??
            details?.variants?.[0]?.id
        );
      }
      if (!vId || Number.isNaN(vId)) {
        navigation.navigate("ProductDescription", { productId });
        return;
      }
      (navigation as any).navigate("OrderStepUI", {
        mode: "buy_now",
        product_id: parsedProductId,
        variant_id: vId,
        qty: 1,
      });
    } catch (error: any) {
      Alert.alert("Buy Now", String(error?.message || "Something went wrong"));
    } finally {
      setBuying(false);
    }
  }, [buying, isAuthenticated, navigation, productId, resolvedVariantId, variantId]);

  const {
    brandText,
    productNameText,
    priceText,
    originalPriceText,
    rpPriceText,
    discount,
  } = useMemo(() => {
    return {
      brandText: item?.brand || item?.brand_name || "",
      productNameText: item?.product_name || item?.title || "",
      priceText: String(normalizedProduct.price ?? ""),
      originalPriceText: String(normalizedProduct.originalPrice ?? ""),
      rpPriceText: getRpPriceText(normalizedProduct.rp_price),
      discount: normalizedProduct.discount ?? "",
    };
  }, [item, normalizedProduct]);

  return (
    <View
      style={[
        styles.card,
        listing && styles.listingCard,
        {
          width: usedCardWidth,
          borderRadius: calculations.borderRadius,
          backgroundColor: listing || onDark ? "transparent" : isDark ? theme.card : "#FFFFFF",
        },
      ]}
    >
      <TouchableOpacity activeOpacity={0.85} onPress={goToDetails}>
        <View style={[
          styles.imageWrap,
          {
            height: listing ? usedCardWidth * 1.12 : calculations.imageDynamicSize,
            borderRadius: calculations.borderRadius,
            backgroundColor: isDark ? "#303038" : "#F3F4F6",
          },
        ]}>
          {/* Discount badge, top-left over the image */}
          {!listing && !!discount && (
            <View style={styles.discountBadgeWrap}>
              <View style={styles.discountBadge}>
                <Text style={[styles.discountArrow, { fontSize: calculations.fontSizeDiscount }]}>
                  ↓
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.discountText, { fontSize: calculations.fontSizeDiscount }]}
                >
                  {discount}
                </Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.heartIcon, { backgroundColor: isDark ? "rgba(38,38,43,0.92)" : "rgba(255,255,255,0.9)" }]}
            activeOpacity={0.85}
            onPress={handleWishlistPress}
            disabled={wishLoading}
          >
            <FontAwesome
              name={wishlisted ? "heart" : "heart-o"}
              size={14}
              color={wishlisted ? (isDark ? "#FFFFFF" : "#000000") : theme.secondaryText}
            />
          </TouchableOpacity>

          <OptimizedImage
            path={firstImage}
            width={calculations.imageDynamicSize}
            height={calculations.imageDynamicSize}
            resizeMode="contain"
            sizePreset="thumbnail"
            priority="high"
            quality={listing ? 75 : 40}
            loadEnabled={shouldLoadImage}
            style={styles.productImage}
            fallbackBackgroundColor="transparent"
          />
          {listing && rating > 0 && rating <= 5 && (
            <Text style={styles.ratingBadge}>{rating.toFixed(1)} ★</Text>
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.details}>
        <TouchableOpacity activeOpacity={0.75} onPress={goToDetails}>
        {!listing && !!brandText && (
          <Text
            style={[styles.brandName, { fontSize: calculations.fontSizeLabel, color: txt }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {brandText}
          </Text>
        )}

        <Text
          style={[styles.productTitle, { fontSize: calculations.fontSizeLabel, color: txt }, listing && styles.listingTitle]}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {productNameText}
        </Text>
        {listing && !!subtitle && (
          <Text numberOfLines={1} style={[styles.subtitle, { color: sec }]}>{subtitle}</Text>
        )}
        </TouchableOpacity>

        <View style={styles.priceRow}>
          <Text
            numberOfLines={1}
            style={[styles.price, { fontSize: calculations.fontSizePrice, color: txt }]}
          >
            {listing && /^\d/.test(priceText) ? "₹" : ""}{priceText}
          </Text>
          {!!originalPriceText && (
            <Text
              numberOfLines={1}
              style={[styles.original, { fontSize: calculations.fontSizeOriginal, color: sec }]}
            >
              {listing && /^\d/.test(originalPriceText) ? "₹" : ""}{originalPriceText}
            </Text>
          )}
        </View>

        {!!rpPriceText && (
          <Text numberOfLines={1} style={[styles.rpPrice, { fontSize: calculations.fontSizeOriginal }]}>
            {rpPriceText}
          </Text>
        )}

        {listing && <View style={{ flex: 1 }} />}
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.addBtn, listing && styles.listingButton, { borderColor: onDark ? "#71717A" : isDark ? theme.border : "#D1D5DB" }]}
          onPress={handleAddToCart}
          onLayout={(e) => setBtnWidth(e.nativeEvent.layout.width)}
        >
          {addedToCart ? (
            <Text style={[styles.addBtnText, styles.goToCartText, { color: txt }]} numberOfLines={1}>
              Go to Cart {">"}
            </Text>
          ) : (
            <>
              <Animated.Text
                numberOfLines={1}
                style={[
                  styles.addBtnText,
                  {
                    color: txt,
                    opacity: cartAnim.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0], extrapolate: "clamp" }),
                  },
                ]}
              >
                Add to Cart
              </Animated.Text>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.cartIconWrap,
                  {
                    opacity: cartAnim.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] }),
                    transform: [
                      {
                        translateX: cartAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, Math.max(btnWidth - 40, 0)],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <FontAwesome name="shopping-cart" size={15} color={txt} />
              </Animated.View>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.buyBtn, listing && styles.listingButton, { backgroundColor: invertedUi ? "#FFFFFF" : "#111111" }]}
          onPress={handleBuyNow}
        >
          <Text style={[styles.buyBtnText, { color: invertedUi ? "#111111" : "#FFFFFF" }]} numberOfLines={1}>
            Buy Now
          </Text>
        </TouchableOpacity>
      </View>

    </View>
  );
};

// Memoized export
const ProductCard = React.memo(ProductCardComponent, (prevProps, nextProps) => {
  if (prevProps.listing !== nextProps.listing || (nextProps.listing && prevProps.item !== nextProps.item)) return false;
  const prevItem = prevProps.item;
  const nextItem = nextProps.item;

  return (
    getProductId(prevItem) === getProductId(nextItem) &&
    prevItem?.is_wishlist === nextItem?.is_wishlist &&
    prevItem?.is_wishlisted === nextItem?.is_wishlisted &&
    prevProps.cardWidth === nextProps.cardWidth &&
    prevItem?.discount === nextItem?.discount &&
    prevItem?.discount_percent === nextItem?.discount_percent &&
    prevItem?.rp_price === nextItem?.rp_price &&
    prevItem?.rpPrice === nextItem?.rpPrice &&
    prevItem?.rp_amount === nextItem?.rp_amount &&
    prevItem?.rpAmount === nextItem?.rpAmount &&
    prevItem?.reward_price === nextItem?.reward_price &&
    prevItem?.rewardPrice === nextItem?.rewardPrice &&
    prevItem?.member_price === nextItem?.member_price &&
    prevItem?.memberPrice === nextItem?.memberPrice &&
    prevItem?.price === nextItem?.price &&
    prevItem?.selling_price === nextItem?.selling_price &&
    prevItem?.final_price === nextItem?.final_price &&
    prevItem?.originalPrice === nextItem?.originalPrice &&
    prevItem?.original_price === nextItem?.original_price &&
    prevItem?.mrp === nextItem?.mrp &&
    prevItem?.compare_at_price === nextItem?.compare_at_price &&
    prevItem?.regular_price === nextItem?.regular_price &&
    getProductImage(prevItem) === getProductImage(nextItem) &&
    prevItem?.product_name === nextItem?.product_name &&
    prevItem?.title === nextItem?.title &&
    prevItem?.brand === nextItem?.brand &&
    prevItem?.brand_name === nextItem?.brand_name &&
    prevProps.onDark === nextProps.onDark &&
    prevProps.shouldLoadImage === nextProps.shouldLoadImage &&
    prevProps.onProductPress === nextProps.onProductPress
  );
});

export default ProductCard;

// ======================= STYLES =======================
const styles = StyleSheet.create({
  listingCard: { paddingHorizontal: 0, paddingVertical: 0, marginBottom: 20 },
  listingTitle: { fontSize: 15, fontWeight: "800", lineHeight: 20, minHeight: 40 },
  subtitle: { fontSize: 13, fontWeight: "600", marginTop: 3 },
  listingButton: { width: "88%", height: 42, marginTop: 12 },
  ratingBadge: {
    position: "absolute", bottom: 10, left: 10, borderRadius: 5,
    backgroundColor: "#EDEDED", color: "#151515", overflow: "hidden",
    fontSize: 12, fontWeight: "800", paddingHorizontal: 5, paddingVertical: 3,
  },
  card: {
    backgroundColor: "#FFF",
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 6,
    justifyContent: "space-between",
  },
  imageWrap: {
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  discountBadgeWrap: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 10,
  },
  discountBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF8EF",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  discountArrow: {
    color: "#16A34A",
    fontWeight: "900",
    marginRight: 1,
  },
  discountText: {
    color: "#16A34A",
    fontWeight: "700",
  },
  heartIcon: {
    position: "absolute",
    top: 5,
    right: 5,
    zIndex: 3,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  productImage: {
    alignSelf: "center",
  },
  details: {
    marginTop: 7,
    flex: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandName: {
    fontFamily: "Manrope",
    fontWeight: "800",
    marginBottom: 1,
  },
  productTitle: {
    fontFamily: "Manrope",
    color: "#111827",
    fontWeight: "600",
    lineHeight: 18,
    minHeight: 36,
    marginTop: 0,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  rpPrice: {
    fontFamily: "Manrope",
    fontWeight: "700",
    color: RP_PRICE_COLOR,
    marginTop: 2,
  },
  addBtn: {
    marginTop: 7,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  goToCartText: {
    fontWeight: "800",
  },
  cartIconWrap: {
    position: "absolute",
    left: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  addBtnText: {
    fontFamily: "Manrope",
    fontSize: 12,
    fontWeight: "800",
  },
  buyBtn: {
    marginTop: 6,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  buyBtnText: {
    fontFamily: "Manrope",
    fontSize: 12,
    fontWeight: "700",
  },
  starText: {
    fontSize: 10,
    lineHeight: 12,
    includeFontPadding: false,
    letterSpacing: 0,
  },
  starTextFilled: {
    color: "#FFC514",
  },
  starTextEmpty: {
    color: "#E5E7EB",
  },
  reviews: {
    color: "#9CA3AF",
    marginLeft: 3,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    width: "100%",
    marginTop: 6,
    columnGap: 6,
    rowGap: 3,
  },
  original: {
    fontFamily: "Manrope",
    color: "#9CA3AF",
    textDecorationLine: "line-through",
  },
  price: {
    fontFamily: "Manrope",
    fontWeight: "800",
    color: "#111827",
  },
});
