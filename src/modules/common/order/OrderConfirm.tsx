import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  StatusBar,
  Animated,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useRoute } from "@react-navigation/native";
import OrderReceipt from "./OrderReceipt";
import { useAppTheme } from "../../../theme/ThemeContext";
import ReturnHomeButton from './ReturnHomeButton';
import { fetchOrderReceipt } from "../../ecommerce/api/OrderApi";

const { height } = Dimensions.get("window");

export default function OrderConfirmScreen() {
  const { theme, isDark } = useAppTheme();
  const route = useRoute<any>();
  const { order_id } = route.params ?? {};

  const [showReceipt, setShowReceipt] = useState(false);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState<any>(null);

  const slideAnim = useRef(new Animated.Value(height)).current;

  /* ---------------- LOAD RECEIPT ---------------- */
  const loadReceipt = useCallback(async () => {
    try {
      const res = await fetchOrderReceipt(order_id);
      if (res?.success) {
        setReceipt(res.receipt);
      }
    } catch (e) {
      console.log("Receipt load failed:", e);
    } finally {
      setLoading(false);
    }
  }, [order_id]);

  useEffect(() => {
    loadReceipt();
  }, [loadReceipt]);

  /* ---------------- RECEIPT SLIDE ANIMATION ---------------- */
  useEffect(() => {
    if (!receipt || !['paid', 'confirmed', 'processing', 'shipped', 'delivered', 'completed'].includes(String(receipt.status).toLowerCase())) return;

    const timer = setTimeout(() => {
      setShowReceipt(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, 1200);

    return () => clearTimeout(timer);
  }, [receipt, slideAnim]);

  const status = String(receipt?.status ?? 'pending').toLowerCase();
  const confirmed = ['paid', 'confirmed', 'processing', 'shipped', 'delivered', 'completed'].includes(status);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={styles.headerSide} />
        <Text style={[styles.headerTitle, { color: theme.text }]}>Order summary</Text>
        <ReturnHomeButton />
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={theme.text} /></View>
      ) : !receipt ? (
        <View style={styles.center}>
          <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Unable to load your order. Check order history before paying again.</Text>
          <Pressable onPress={loadReceipt} style={[styles.button, { backgroundColor: theme.text }]}>
            <Text style={[styles.buttonText, { color: theme.background }]}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.body}>
          <View style={styles.confirmation}>
            <View style={[styles.check, { backgroundColor: theme.text }]}>
              <MaterialCommunityIcons name={confirmed ? 'check' : 'clock-outline'} size={26} color={theme.background} />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>{confirmed ? 'Order placed successfully' : 'Payment not yet confirmed'}</Text>
            <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
              {confirmed ? "We'll keep you updated on your delivery." : 'Check this order before paying again.'}
            </Text>
            <Text style={[styles.orderMeta, { color: theme.secondaryText }]}>#{receipt.orderId} ? {receipt.orderDate}</Text>
          </View>
          {showReceipt && confirmed ? (
            <Animated.View style={[styles.receiptWrap, { transform: [{ translateY: slideAnim }] }]}>
              <OrderReceipt orderId={order_id} receiptData={receipt} embedded />
            </Animated.View>
          ) : !confirmed ? (
            <Pressable onPress={loadReceipt} style={[styles.button, { backgroundColor: theme.text }]}>
              <Text style={[styles.buttonText, { color: theme.background }]}>Refresh payment status</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  headerSide: { width: 44 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  body: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  confirmation: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 18, gap: 8 },
  check: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  orderMeta: { fontSize: 12, textAlign: 'center' },
  receiptWrap: { flex: 1, minHeight: 0 },
  button: { alignSelf: 'center', borderRadius: 24, paddingHorizontal: 24, paddingVertical: 13, marginVertical: 12 },
  buttonText: { fontSize: 13, fontWeight: '600' },
});
