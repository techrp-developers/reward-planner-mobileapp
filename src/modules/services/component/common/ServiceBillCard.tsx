import React, { memo } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { useServicesTheme } from '../../utils/useServicesTheme';
import { formatInr } from '../../utils/formatInr';
import RewardCoin from '../../../../assets/product/rewards.svg';
import { RP_PRICE_COLOR } from './ServicePriceDisplay';
import type { TaxBreakdown } from '../../types/ServiceBookingTypes';

type Row = { label: string; amount: number; negative?: boolean; accent?: boolean };

export type BillRewards = {
  /** Coins in the customer's wallet (server available_coins). */
  available: number;
  /** Most coins this order accepts now (server, already capped by balance). */
  maxEligible: number;
  /** Coins the server applied on the current preview. */
  selected: number;
  /** Rupee value of the applied coins (server reward_discount). */
  benefit: string | null;
  /** Server RP Price for this order (summary.rp.rp_price), shown while coins are off. */
  rpPrice: string | null;
  enabled: boolean;
  /** A fresh preview is loading after a toggle; amounts below are being refreshed. */
  refreshing?: boolean;
  onToggle: (enabled: boolean) => void;
};

type Props = {
  title?: string;
  itemTotal: number;
  discount?: number;
  /** RP coins applied (count). */
  coinsUsed?: number;
  /** Rupee value of the applied coins from the server (reward_discount). Never derived from the count. */
  coinsValue?: number;
  total: number;
  /** RP coin redemption, offered only on Review & Pay when the server's wallet capability allows it. */
  rewards?: BillRewards | null;
  /** RP coins this order may earn; shown only when the server says earning is enabled. */
  earnCoins?: number;
  /** Customer-safe reason coins can't be used right now (server text). */
  rewardsNote?: string | null;
  /** Server tax breakdown (fixed-price lines). Already inside the total: shown, never added. */
  taxBreakdown?: TaxBreakdown | null;
  /** "18" when every GST line shares one rate; otherwise the GST row has no rate. */
  gstRate?: string | null;
  feeNotices?: string[];
  footnote?: string | null;
};

const money = (n: number) => formatInr(String(Number.isInteger(n) ? n : n.toFixed(2))) ?? `₹${n}`;
const isPositive = (v: string | null | undefined) => typeof v === 'string' && Number(v) > 0;

/** Bill summary for the service journey. Every amount comes from the server preview. */
function ServiceBillCard({
  title = 'Bill Details', itemTotal, discount = 0, coinsUsed = 0, coinsValue = 0, total, rewards, earnCoins = 0,
  rewardsNote, taxBreakdown, gstRate, feeNotices = [], footnote,
}: Props) {
  const { colors } = useServicesTheme();
  const rows: Row[] = [{ label: 'Regular price', amount: itemTotal }];
  if (discount > 0) rows.push({ label: 'Promotional discount', amount: discount, negative: true });
  if (coinsUsed > 0 && coinsValue > 0) {
    rows.push({ label: `RP benefit (${coinsUsed} coins)`, amount: coinsValue, negative: true, accent: true });
  }

  const taxRows: Array<[string, string]> = taxBreakdown
    ? ([
        ['Taxable value', taxBreakdown.taxable_amount],
        [gstRate ? `GST (${gstRate}%)` : 'GST', taxBreakdown.gst_amount],
        ['Government fees', taxBreakdown.govt_fee_amount],
        ['Follow-up fees', taxBreakdown.follow_up_fee_amount],
      ] as Array<[string, string]>).filter(([, v]) => isPositive(v) && formatInr(v))
    : [];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

      {rewards && rewards.maxEligible > 0 ? (
        <View style={[styles.rewards, { backgroundColor: colors.iconBg }]}>
          <View style={styles.rewardsTop}>
            <View style={styles.rewardsHead}>
              <RewardCoin width={18} height={18} />
              <Text style={[styles.rewardsTitle, { color: colors.text }]}>Use RP coins</Text>
            </View>
            {rewards.refreshing ? <ActivityIndicator size="small" color={colors.primary} /> : null}
            <Switch
              value={rewards.enabled}
              onValueChange={rewards.onToggle}
              disabled={rewards.refreshing}
              trackColor={{ true: colors.primary, false: colors.divider }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Use RP coins"
            />
          </View>
          <View style={styles.rewardsGrid}>
            <Stat label="Available" value={`${rewards.available} coins`} />
            <Stat label="Max eligible" value={`${rewards.maxEligible} coins`} />
            <Stat label="Selected" value={`${rewards.enabled ? rewards.selected : 0} coins`} />
          </View>
          {rewards.enabled && rewards.selected > 0 && rewards.benefit ? (
            <Text style={styles.rewardsBenefit}>RP benefit {rewards.benefit} applied</Text>
          ) : !rewards.enabled && rewards.rpPrice ? (
            <Text style={[styles.rewardsSub, { color: colors.muted }]}>
              Turn on to pay the RP Price <Text style={styles.rewardsBenefit}>{rewards.rpPrice}</Text>
            </Text>
          ) : null}
        </View>
      ) : null}

      {rows.map(row => (
        <View key={row.label} style={styles.row}>
          <Text style={[styles.label, { color: colors.muted }]}>{row.label}</Text>
          <Text style={[styles.value, { color: row.accent ? RP_PRICE_COLOR : row.negative ? colors.success : colors.text }]}>
            {row.negative ? `− ${money(row.amount)}` : money(row.amount)}
          </Text>
        </View>
      ))}

      {taxRows.length ? (
        <View style={[styles.taxBox, { borderColor: colors.divider }]}>
          <Text style={[styles.taxHead, { color: colors.subtle }]}>Included in the final payable</Text>
          {taxRows.map(([label, value]) => (
            <View key={label} style={styles.taxRow}>
              <Text style={[styles.taxLabel, { color: colors.muted }]}>{label}</Text>
              <Text style={[styles.taxValue, { color: colors.text }]}>{formatInr(value)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.totalRow, { borderTopColor: colors.divider }]}>
        <Text style={[styles.totalLabel, { color: colors.text }]}>Final payable</Text>
        <Text style={[styles.totalValue, { color: colors.text }]}>{money(total)}</Text>
      </View>

      {feeNotices.map(notice => (
        <View key={notice} style={styles.noticeRow}>
          <MaterialIcons name="info-outline" size={15} color="#B45309" />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ))}

      {earnCoins > 0 ? (
        <View style={[styles.earnBox, { borderColor: colors.divider }]}>
          <RewardCoin width={16} height={16} />
          <View style={styles.earnBody}>
            <Text style={[styles.earnText, { color: colors.text }]}>Earn {earnCoins} RP Coins</Text>
            <Text style={[styles.earnSub, { color: colors.muted }]}>Credited to your wallet after the service is completed</Text>
          </View>
        </View>
      ) : null}
      {rewardsNote ? <Text style={[styles.footnote, { color: colors.muted }]}>{rewardsNote}</Text> : null}
      {footnote ? <Text style={[styles.footnote, { color: colors.subtle }]}>{footnote}</Text> : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { colors } = useServicesTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

export default memo(ServiceBillCard);

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 16, borderRadius: 14, borderWidth: 1, padding: 16 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  rewards: { borderRadius: 12, padding: 12, marginVertical: 8 },
  rewardsTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rewardsHead: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  rewardsTitle: { fontSize: 14, fontWeight: '700' },
  rewardsGrid: { flexDirection: 'row', marginTop: 10, gap: 8 },
  stat: { flex: 1 },
  statLabel: { fontSize: 11.5 },
  statValue: { fontSize: 13, fontWeight: '700', marginTop: 1 },
  rewardsSub: { fontSize: 12.5, marginTop: 8 },
  rewardsBenefit: { color: RP_PRICE_COLOR, fontSize: 12.5, fontWeight: '800', marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  label: { fontSize: 14 },
  value: { fontSize: 14, fontWeight: '600' },
  taxBox: { marginTop: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  taxHead: { fontSize: 11.5, fontWeight: '600' },
  taxRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5, paddingLeft: 8 },
  taxLabel: { fontSize: 12.5 },
  taxValue: { fontSize: 12.5, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  totalLabel: { fontSize: 16, fontWeight: '700' },
  totalValue: { fontSize: 17, fontWeight: '800' },
  noticeRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  noticeText: { flex: 1, color: '#B45309', fontSize: 12.5, lineHeight: 17 },
  earnBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  earnBody: { flex: 1 },
  earnText: { fontSize: 13, fontWeight: '700' },
  earnSub: { fontSize: 11.5, marginTop: 1 },
  footnote: { fontSize: 12, marginTop: 10, lineHeight: 16 },
});
