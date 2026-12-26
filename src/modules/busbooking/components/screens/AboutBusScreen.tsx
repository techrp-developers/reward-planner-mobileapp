import { createBusStyles } from "../busTheme";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import type { BusBookingStackParamList } from "../../navigation/BusBookingStack";

export default function AboutBusScreen() {
  const { styles, palette } = useStyles();
  const navigation = useNavigation<NativeStackNavigationProp<BusBookingStackParamList>>();
  const route = useRoute<RouteProp<BusBookingStackParamList, "AboutBusScreen">>();
  const { bus } = route.params;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={palette.secondary} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>About Bus</Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.operatorText}>{bus.operator}</Text>
          <Text style={styles.subtitleText}>{bus.subtitle}</Text>

          <View style={styles.routeRow}>
            <Text style={styles.routeText}>{bus.from}</Text>
            <MaterialCommunityIcons name="arrow-right" size={16} color={palette.action} />
            <Text style={styles.routeText}>{bus.to}</Text>
          </View>

          {bus.about ? <Text style={styles.aboutText}>{bus.about}</Text> : null}
        </View>

        <AboutList title="Amenities" items={bus.features} />
        <AboutList title="Boarding Points" items={bus.boardingPoints} />
        <AboutList title="Dropping Points" items={bus.droppingPoints} />
      </ScrollView>
    </SafeAreaView>
  );
}

// Shown only when the provider sent this information for the bus.
function AboutList({ title, items }: { title: string; items?: string[] }) {
  const { styles } = useStyles();
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  return (
    <View style={[styles.card, styles.listCard]}>
      <Text style={styles.listTitle}>{title}</Text>
      {items.map((item, index) => (
        <Text key={`${item}-${index}`} style={styles.listItem}>
          {item}
        </Text>
      ))}
    </View>
  );
}

const useStyles = createBusStyles(palette => StyleSheet.create({
  listCard: {
    marginTop: 12,
  },
  listTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
  },
  listItem: {
    marginTop: 6,
    color: palette.secondary,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 19,
  },
  safeArea: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  header: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
    marginRight: 38,
  },
  headerSpacer: {
    width: 38,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 18,
  },
  operatorText: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  subtitleText: {
    marginTop: 4,
    color: palette.secondary,
    fontSize: 13,
    fontWeight: "500",
  },
  routeRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  routeText: {
    flex: 1,
    color: palette.ink,
    fontSize: 14,
    fontWeight: "600",
  },
  aboutText: {
    marginTop: 18,
    color: palette.secondary,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "500",
  },
}));
