import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image } from "react-native";
import LinearGradient from '../../../common/components/AppGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
const EMPTY_CART_IMAGE = require("../../../../assets/product/empty_cart_illustration.png");
import { useAppTheme } from "../../../../theme/ThemeContext";

const { width } = Dimensions.get("window");

type EmptyCartProps = {
  onBrowse?: () => void;
  message?: string;
  variant?: 'products' | 'services';
};

export default function EmptyCart({ onBrowse, message, variant = 'products' }: EmptyCartProps) {
  const { theme } = useAppTheme();
  const isServiceCart = variant === 'services';

  if (!isServiceCart) {
    return (
      <View style={[styles.container, styles.containerTop, { backgroundColor: theme.background }]}>
        <Image source={EMPTY_CART_IMAGE} style={styles.illustration} resizeMode="contain" />
        <Text style={[styles.timeTo, { color: theme.text }]}>Time to</Text>
        <Text style={[styles.fillCart, { color: theme.text }]}>fill your Cart!</Text>
        <Text style={[styles.discover, { color: theme.secondaryText }]}>
          {message ?? "Discover amazing products and\nfill it up to unlock great deals"}
        </Text>
        <TouchableOpacity activeOpacity={0.9} onPress={onBrowse} style={styles.continueBtn}>
          <Text style={styles.continueText}>CONTINUE SHOPPING</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.serviceIllustration}>
        <MaterialCommunityIcons name="briefcase-outline" size={88} color="#6D50C7" />
      </View>

      <Text style={[styles.title, { color: theme.text }]}>Your service cart is empty</Text>

      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
        {message ?? "Add a few favourites and watch this space glow up. ✨"}
      </Text>

      <TouchableOpacity activeOpacity={0.9} onPress={onBrowse}>
        <LinearGradient
          colors={["#8665FF", "#5B47A3"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Browse services</Text>
        </LinearGradient>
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

  serviceIllustration: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#EDE7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    marginTop: 24,
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },

  button: {
    marginTop: 24,
    height: 48,
    minWidth: width * 0.6,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },

  buttonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
