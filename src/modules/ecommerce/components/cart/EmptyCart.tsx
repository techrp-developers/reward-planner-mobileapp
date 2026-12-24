import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import EmptyServiceCartIllustration from '../../../../assets/services/empty_service_cart.svg';
const EMPTY_CART_IMAGE = require("../../../../assets/product/empty_cart_illustration.png");
import { useAppTheme } from "../../../../theme/ThemeContext";

type EmptyCartProps = {
  onBrowse?: () => void;
  message?: string;
  variant?: 'products' | 'services';
};

export default function EmptyCart({ onBrowse, message, variant = 'products' }: EmptyCartProps) {
  const { theme } = useAppTheme();
  const isServiceCart = variant === 'services';

  // Services use the same layout as the product cart, with a service
  // illustration in place of the shopping cart.
  return (
    <View style={[styles.container, styles.containerTop, { backgroundColor: theme.background }]}>
      {isServiceCart ? (
        <EmptyServiceCartIllustration width={190} height={165} />
      ) : (
        <Image source={EMPTY_CART_IMAGE} style={styles.illustration} resizeMode="contain" />
      )}
      <Text style={[styles.timeTo, { color: theme.text }]}>Time to</Text>
      <Text style={[styles.fillCart, { color: theme.text }]}>
        {isServiceCart ? "book a Service!" : "fill your Cart!"}
      </Text>
      <Text style={[styles.discover, { color: theme.secondaryText }]}>
        {message ?? (isServiceCart
          ? "Explore trusted services and\nadd them here to book in a few taps"
          : "Discover amazing products and\nfill it up to unlock great deals")}
      </Text>
      <TouchableOpacity activeOpacity={0.9} onPress={onBrowse} style={styles.continueBtn}>
        <Text style={styles.continueText}>{isServiceCart ? "BROWSE SERVICES" : "CONTINUE SHOPPING"}</Text>
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  illustration: { width: 190, height: 165 },
  containerTop: { justifyContent: "flex-start", paddingTop: 48 },
  timeTo: { marginTop: 20, fontSize: 14, fontWeight: "400" },
  fillCart: { marginTop: 2, fontSize: 20, fontWeight: "800" },
  discover: { marginTop: 12, fontSize: 12.5, fontWeight: "600", textAlign: "center", lineHeight: 18 },
  continueBtn: {
    marginTop: 20,
    height: 44,
    paddingHorizontal: 26,
    borderRadius: 999,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },
  continueText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800", letterSpacing: 0.3 },

  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "#FFFF",
  },
});
