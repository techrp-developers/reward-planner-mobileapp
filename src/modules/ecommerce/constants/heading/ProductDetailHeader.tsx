import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import type { HomeStackParamList } from "../../navigation/types";
import {
  handleNavigateWithPrefetch,
  prefetchCartScreenData,
} from "../../navigation/navigationPerformance";
import { useCart } from "../../context/CartContext";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Nav = NativeStackNavigationProp<HomeStackParamList>;

export default function ProductDetailHeader({
  title,
  onSearchPress,
}: {
  title?: string;
  onSearchPress?: () => void;
}) {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { totalQuantity } = useCart();
  const { theme } = useAppTheme();

  const goSearch = () =>
    onSearchPress ? onSearchPress() : handleNavigateWithPrefetch({
      navigate: () => {
        try {
          navigation.navigate("SearchScreen");
        } catch {
          (navigation as any).getParent?.()?.navigate?.("SearchScreen");
        }
      },
    });

  const goCart = () => {
    prefetchCartScreenData().catch(() => {});
    handleNavigateWithPrefetch({ navigate: () => navigation.navigate("Cart") });
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 6, backgroundColor: theme.background }]}>
      <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10} style={styles.btn}>
        <MaterialCommunityIcons name="chevron-left" size={30} color={theme.text} />
      </TouchableOpacity>

      {!!title && (
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>{title}</Text>
      )}

      <View style={styles.right}>
        <TouchableOpacity onPress={goSearch} hitSlop={10} style={styles.btn} accessibilityLabel="Search">
          <MaterialCommunityIcons name="magnify" size={27} color={theme.text} />
        </TouchableOpacity>
        <TouchableOpacity onPress={goCart} hitSlop={10} style={styles.btn} accessibilityLabel="Cart">
          <MaterialCommunityIcons name="shopping-outline" size={26} color={theme.text} />
          {totalQuantity > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalQuantity > 99 ? "99+" : totalQuantity}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  title: { flex: 1, fontSize: 18, fontWeight: "800", marginLeft: 4 },
  right: { flexDirection: "row", alignItems: "center", gap: 14 },
  btn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    top: 0,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 3,
    backgroundColor: "#000000",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "800" },
});
