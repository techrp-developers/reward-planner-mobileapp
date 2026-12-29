import React from "react";
import { View, Text, StyleSheet } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import QtyDropdown from "../../constants/itemcart/QtyDropdown";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Props = {
  offPercent: string;
  price: string;          // sale price
  mrp: string;
  pointsPrice?: string | number;
  points: number;
  qty: number;
  stock: number | null;
  inStock: boolean;
  onQtyChange: (v: number) => void;
  // Kept for compatibility with existing callers; the buttons now live in
  // the sticky bottom bar (ProductBottomBar).
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  isAdding?: boolean;
  isInCart?: boolean;
};

export default function BuySection({
  offPercent,
  price,
  mrp,
  points,
  qty,
  stock,
  inStock,
  onQtyChange,
}: Props) {
  const { theme } = useAppTheme();

  return (
    <View style={styles.wrap}>
      <View style={styles.priceRow}>
        <Text style={[styles.priceText, { color: theme.text }]}>{price}</Text>
        {!!mrp && (
          <Text style={[styles.mrpText, { color: theme.text }]}>
            MRP: <Text style={styles.mrpStrike}>{mrp}</Text>
          </Text>
        )}
        {!!offPercent && <Text style={[styles.offText, { color: theme.text }]}>{offPercent} off</Text>}
        <Text style={[styles.taxText, { color: theme.text }]}>(Inclusive of all taxes)</Text>
      </View>

      {points > 0 && (
        <View style={[styles.earnStrip, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <MaterialCommunityIcons name="star-circle" size={20} color="#C58A16" />
          <Text style={[styles.earnText, { color: theme.secondaryText }]} numberOfLines={1}>
            You'll earn an additional <Text style={{ fontWeight: "800", color: theme.text }}>{points} Reward Points</Text> (1 RP = ₹1)
          </Text>
        </View>
      )}

      <View style={styles.qtyRow}>
        <QtyDropdown quantity={qty} onChange={onQtyChange} max={stock} disabled={!inStock} />
        {stock !== null && stock > 0 && stock <= 5 && inStock && (
          <Text style={styles.lowStockText}>Only {stock} left in stock!</Text>
        )}
        {!inStock && <Text style={styles.outStockText}>Out of stock</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 14, marginTop: 14 },
  priceRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: 8 },
  priceText: { fontSize: 26, fontWeight: "800" },
  mrpText: { fontSize: 12.5, fontWeight: "500" },
  mrpStrike: { textDecorationLine: "line-through", fontWeight: "700" },
  offText: { fontSize: 14, fontWeight: "800" },
  taxText: { fontSize: 11.5 },
  earnStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  earnText: { flex: 1, fontSize: 12 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 },
  lowStockText: { fontSize: 12, color: "#E11D48", fontWeight: "700" },
  outStockText: { fontSize: 12, color: "#E11D48", fontWeight: "800" },
});
