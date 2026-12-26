  import { useTranslation } from 'react-i18next';
  import React from "react";
  import { View, Text, StyleSheet } from "react-native";
  import MaterialIcons from "react-native-vector-icons/MaterialIcons";
  import { useAppTheme } from "../../../theme/ThemeContext";

  type Props = {
    offerSavings?: number;
    itemTotal: number;
    deliveryFee: number;
    rewardDiscount: number;
    orderTotal: number;
    rewardEarned: number;
    rewardPotential?: number;
    isRewardCredited?: boolean;
    rewardRedeemed: number;
    paymentMethod: string;
    /**
     * 'service': no delivery fee, no zero rows, coins wording, earning tied to service
     * completion. Default 'product' keeps the Product layout unchanged.
     */
    variant?: 'product' | 'service';
    /** Service only: server tax/fee lines already inside orderTotal (shown, never added). */
    includedRows?: Array<{ label: string; value: string }>;
  };

  export default function PriceDetailsCard({
    offerSavings = 0,
    itemTotal,
    deliveryFee,
    rewardDiscount,
    orderTotal,
    rewardEarned,
    rewardPotential = 0,
    isRewardCredited = false,
    rewardRedeemed,
    paymentMethod,
    variant = 'product',
    includedRows = [],
  }: Props) {
    const { t: translateUi } = useTranslation('common');
    const { isDark, theme } = useAppTheme();

    const service = variant === 'service';
    const showEarnedBanner = isRewardCredited && rewardEarned > 0;
    const showPendingBanner = !isRewardCredited && rewardPotential > 0;

    return (
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {/* Title */}
        <Text accessibilityRole="header" style={[styles.title, service && styles.serviceTitle, { color: theme.text }]}>{translateUi('products:priceDetails')}</Text>

        {/* Green reward earned banner */}
        {showEarnedBanner ? (
          <View style={[styles.earnedBanner, { backgroundColor: isDark ? "#143524" : "#E7FBEF" }]}>
            <Text style={styles.earnedText}>
              {service ? `${rewardEarned} RP Coins credited` : `${rewardEarned} RP Points Earned`}
            </Text>
          </View>
        ) : showPendingBanner ? (
          <View style={[styles.earnedBanner, { backgroundColor: isDark ? "#2A2410" : "#FFF7E0" }]}>
            <Text style={[styles.earnedText, styles.pendingText]}>
              {service
                ? `Earn ${rewardPotential} RP Coins after the service is completed`
                : `You'll earn ${rewardPotential} RP Points on delivery`}
            </Text>
          </View>
        ) : null}

        {offerSavings > 0 && <Row label={translateUi('common:includedSavings')} value={`₹${offerSavings.toFixed(2)}`} valueStyle={styles.negative} />}
        {/* Price rows */}
        <Row label={translateUi('common:itemTotal')} value={`₹${itemTotal}`} />
        {service && !(deliveryFee > 0) ? null : (
          <Row label={translateUi('common:deliveryFee')} value={`₹${deliveryFee}`} />
        )}
        {service && !(rewardDiscount > 0) ? null : (
          <Row
            label={service ? 'RP benefit' : translateUi('common:rewardDiscount')}
            value={`-₹${rewardDiscount}`}
            valueStyle={styles.negative}
          />
        )}

        {service && includedRows.length ? (
          <>
            <Text style={[styles.includedHead, { color: theme.secondaryText }]}>Included in the total</Text>
            {includedRows.map(row => <Row key={row.label} label={row.label} value={row.value} />)}
          </>
        ) : null}

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        {/* Order total */}
        <View style={[styles.rowBetween, service && styles.serviceTotal, service && { backgroundColor: isDark ? '#303038' : '#F7F7FA' }]}>
          <Text style={[styles.totalLabel, { color: theme.text }]}>{translateUi('common:orderTotal')}</Text>
          <Text style={[styles.totalValue, { color: theme.text }]}>₹{orderTotal}</Text>
        </View>

        {/* Payment method */}
        <View style={styles.rowBetween}>
          <Text style={[styles.paymentLabel, { color: theme.secondaryText }]}>{translateUi('products:paymentMethod')}</Text>
          <Text style={[styles.paymentValue, { color: theme.text }]}>{paymentMethod}</Text>
        </View>

        {/* Purple redeemed banner */}
        {service && !(rewardRedeemed > 0) ? null : (
          <View style={[styles.redeemedBanner, service ? { backgroundColor: isDark ? '#3C2919' : '#FFF1E2' } : { backgroundColor: isDark ? "#26262B" : "#F1F1F3" }]}>
            <MaterialIcons name={service ? 'toll' : 'auto-awesome'} size={18} color={service ? (isDark ? '#FDB875' : '#9A430B') : theme.text} />
            <Text style={[styles.redeemedText, service ? { color: isDark ? '#FDB875' : '#9A430B' } : { color: theme.text }]}>
              {rewardRedeemed} {service ? 'RP Coins Redeemed' : 'RP Points Redeemed'}
            </Text>
            {service ? null : <MaterialIcons name="auto-awesome" size={18} color={theme.text} />}
          </View>
        )}
      </View>
    );
  }

  /* Row component */
  function Row({ label, value, valueStyle }: any) {
    const { theme } = useAppTheme();

    return (
      <View style={styles.rowBetween}>
        <Text style={[styles.label, { color: theme.secondaryText }]}>{label}</Text>
        <Text style={[styles.value, { color: theme.text }, valueStyle]}>{value}</Text>
      </View>
    );
  }
  const styles = StyleSheet.create({
    card: {
      backgroundColor: "#FFFFFF",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "#E5E7EB",
      padding: 14,
      marginVertical: 12,
    },

    title: {
      fontSize: 15,
      fontWeight: "600",
      color: "#111827",
      marginBottom: 10,
    },
    serviceTitle: { fontSize: 17, fontWeight: '800' },
    serviceTotal: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },

    earnedBanner: {
      backgroundColor: "#E7FBEF",
      borderRadius: 8,
      paddingVertical: 6,
      marginBottom: 12,
      alignItems: "center",
    },

    earnedText: {
      fontSize: 13,
      fontWeight: "600",
      color: "#16A34A",
    },

    includedHead: {
      fontSize: 12,
      fontWeight: "600",
      marginTop: 6,
    },

    pendingText: {
      color: "#B45309",
    },

    rowBetween: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginVertical: 6,
    },

    label: {
      fontSize: 13,
      color: "#374151",
    },

    value: {
      fontSize: 13,
      color: "#111827",
      fontWeight: "500",
    },

    negative: {
      color: "#16A34A",
      fontWeight: "600",
    },

    divider: {
      height: 1,
      backgroundColor: "#E5E7EB",
      marginVertical: 10,
    },

    totalLabel: {
      fontSize: 14,
      fontWeight: "600",
      color: "#111827",
    },

    totalValue: {
      fontSize: 15,
      fontWeight: "700",
      color: "#111827",
    },

    paymentLabel: {
      fontSize: 13,
      color: "#6B7280",
    },

    paymentValue: {
      fontSize: 13,
      color: "#374151",
      fontWeight: "500",
    },

    redeemedBanner: {
      marginTop: 12,
      backgroundColor: "#F3E8FF",
      borderRadius: 8,
      paddingVertical: 8,
      paddingHorizontal: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },

    redeemedText: {
      fontSize: 13,
      fontWeight: "600",
      color: "#111827",
    },
  });
