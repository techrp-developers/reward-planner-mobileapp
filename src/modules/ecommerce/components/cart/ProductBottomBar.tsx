import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import StickyBottomCTA from "../../../../bottombar/StickyBottomCTA";
import { useStickyBottomCTA } from "../../../../bottombar/hooks/useStickyBottomCTA";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Props = {
  onAddToCart: () => void;
  onBuyNow: () => void;
  isAdding?: boolean;
  isInCart?: boolean;
  inStock?: boolean;
  bottomOffset: number;
  onLayout: ReturnType<typeof useStickyBottomCTA>["onCtaLayout"];
};

export default function ProductBottomBar({
  onAddToCart,
  onBuyNow,
  isAdding = false,
  isInCart = false,
  inStock = true,
  bottomOffset,
  onLayout,
}: Props) {
  const { isDark, theme } = useAppTheme();

  return (
    <StickyBottomCTA bottomOffset={bottomOffset} onLayout={onLayout}>
      <View style={[styles.wrap, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={!inStock || isAdding}
          onPress={onAddToCart}
          style={[styles.btn, styles.outline, { borderColor: theme.border }, !inStock && styles.disabled]}
        >
          {isAdding ? (
            <ActivityIndicator size="small" color={theme.text} />
          ) : (
            <Text style={[styles.btnText, { color: theme.text }]}>{isInCart ? "Go to Cart" : "Add to Cart"}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.9}
          disabled={!inStock}
          onPress={onBuyNow}
          style={[styles.btn, { backgroundColor: isDark ? "#FFFFFF" : "#111111" }, !inStock && styles.disabled]}
        >
          <Text style={[styles.btnText, { color: isDark ? "#111111" : "#FFFFFF" }]}>Buy Now</Text>
        </TouchableOpacity>
      </View>
    </StickyBottomCTA>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  btn: { flex: 1, height: 46, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  outline: { borderWidth: 1 },
  btnText: { fontSize: 14.5, fontWeight: "800" },
  disabled: { opacity: 0.5 },
});
