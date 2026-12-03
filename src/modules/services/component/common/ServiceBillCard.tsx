import React, { memo } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useServicesTheme } from '../../utils/useServicesTheme';
import { formatInr } from '../../utils/formatInr';

type Row = { label: string; amount: number; negative?: boolean };

type Props = {
  title?: string;
  itemTotal: number;
  discount?: number;
  coinsUsed?: number;
  total: number;
  /** RP coin redemption, offered only on Review & Pay when the server says coins are redeemable. */
  rewards?: { redeemable: number; enabled: boolean; onToggle: (enabled: boolean) => void } | null;
  footnote?: string | null;
};

const money = (n: number) => formatInr(String(Number.isInteger(n) ? n : n.toFixed(2))) ?? `₹${n}`;

/** Bill summary for the service journey. Every amount comes from the server preview. */
function ServiceBillCard({ title = 'Bill Details', itemTotal, discount = 0, coinsUsed = 0, total, rewards, footnote }: Props) {
  const { colors } = useServicesTheme();
  const rows: Row[] = [{ label: 'Item total', amount: itemTotal }];
  if (discount > 0) rows.push({ label: 'Discount', amount: discount, negative: true });
  if (coinsUsed > 0) rows.push({ label: 'RP coins used', amount: coinsUsed, negative: true });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

      {rewards && rewards.redeemable > 0 ? (
        <View style={[styles.rewards, { backgroundColor: colors.iconBg }]}>
          <View style={styles.rewardsBody}>
            <Text style={[styles.rewardsTitle, { color: colors.text }]}>Use RP coins</Text>
            <Text style={[styles.rewardsSub, { color: colors.muted }]}>Save up to {money(rewards.redeemable)} on this booking</Text>
          </View>
          <Switch
            value={rewards.enabled}
            onValueChange={rewards.onToggle}
            trackColor={{ true: colors.primary, false: colors.divider }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Use RP coins"
          />
        </View>
      ) : null}

      {rows.map(row => (
        <View key={row.label} style={styles.row}>
          <Text style={[styles.label, { color: colors.muted }]}>{row.label}</Text>
          <Text style={[styles.value, { color: row.negative ? colors.success : colors.text }]}>
            {row.negative ? `− ${money(row.amount)}` : money(row.amount)}
          </Text>
        </View>
      ))}

      <View style={[styles.totalRow, { borderTopColor: colors.divider }]}>
        <Text style={[styles.totalLabel, { color: colors.text }]}>Total</Text>
        <Text style={[styles.totalValue, { color: colors.text }]}>{money(total)}</Text>
      </View>
      {footnote ? <Text style={[styles.footnote, { color: colors.subtle }]}>{footnote}</Text> : null}
    </View>
  );
}

export default memo(ServiceBillCard);

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 16, borderRadius: 14, borderWidth: 1, padding: 16 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  rewards: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12, marginVertical: 8 },
  rewardsBody: { flex: 1 },
  rewardsTitle: { fontSize: 14, fontWeight: '600' },
  rewardsSub: { fontSize: 12.5, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  label: { fontSize: 14 },
  value: { fontSize: 14, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  totalLabel: { fontSize: 16, fontWeight: '700' },
  totalValue: { fontSize: 17, fontWeight: '800' },
  footnote: { fontSize: 12, marginTop: 10, lineHeight: 16 },
});
