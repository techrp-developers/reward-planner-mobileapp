import React from "react";
import {
  Alert,
  TurboModuleRegistry,
  type TurboModule,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useAppTheme } from "../../../theme/ThemeContext";

type Props = {
  image: React.ReactNode; // SVG or Image
  title: string;
  weight: string;
  orderId: string;
  /** Optional: makes the card tappable (e.g. open the product page). */
  onPress?: () => void;
};

export default function OrderItemCard({
  image,
  title,
  weight,
  orderId,
  onPress,
}: Props) {
  const { theme } = useAppTheme();
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    setCopied(false);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [orderId]);

  const copyOrderId = () => {
    try {
      const clipboard = TurboModuleRegistry.getEnforcing<TurboModule & {
        setString(value: string): void;
      }>("Clipboard");
      clipboard.setString(String(orderId));
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      Alert.alert("Copy failed", "Could not copy the order ID.");
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.85 : 1}
      accessible={false}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      {/* Image */}
      <View style={[styles.imageWrap, { backgroundColor: theme.background, borderColor: theme.border }]}>{image}</View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
          {title}
        </Text>

        <Text style={[styles.weight, { color: theme.secondaryText }]}>{weight}</Text>

        <TouchableOpacity
          style={styles.orderRow}
          accessibilityRole="button"
          accessibilityLabel={copied ? "Order ID copied" : "Copy order ID " + orderId}
          onPress={event => {
            event.stopPropagation();
            copyOrderId();
          }}
          hitSlop={6}
        >
          <Text style={[styles.orderText, { color: theme.secondaryText }]}>Order ID - #{orderId}</Text>
          <MaterialCommunityIcons name={copied ? "check" : "content-copy"} size={16} color={theme.text} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 12,
  },

  imageWrap: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  info: {
    flex: 1,
  },

  title: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    lineHeight: 18,
  },

  weight: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
    marginBottom: 6,
  },

  orderRow: {
    minHeight: 32,
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
  },

  orderText: {
    flexShrink: 1,
    fontSize: 12,
    color: "#6B7280",
    marginRight: 6,
  },


});
