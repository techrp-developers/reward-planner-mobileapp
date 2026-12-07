import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import RewardCoin from '../../../../assets/product/rewards.svg';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import {
  getServicePriceDisplay,
  RP_CONDITION_TEXT,
  type RpPriceDisplay,
  type ServicePriceDisplay as Display,
} from '../../utils/servicePriceDisplay';
import { useServicesTheme } from '../../utils/useServicesTheme';

/** Same RP Price colour as the Product module (ProductCard RP_PRICE_COLOR). */
export const RP_PRICE_COLOR = '#F2811D';
const OFFER_COLOR = '#15803D';

export type ServicePriceMode =
  /** Category / related cards: price row + RP row. */
  | 'card'
  /** Right side of a variant option: stacked, right-aligned. */
  | 'variant'
  /** Service Details price block: price, RP Price, earning, GST and fee notes. */
  | 'details';

type Props = {
  pricing: ServicePricing | null | undefined;
  mode?: ServicePriceMode;
  /** "From ₹…" — only when the backend marks a starting price (is_starting_price). */
  fromPrefix?: boolean;
  /** Text colour override for coloured cards. */
  textColor?: string;
};

type PriceDisplay = Extract<Display, { kind: 'price' }>;

/** Product-style RP Price line: coin + "RP ₹250", with its condition underneath. */
export const RpPriceTag = memo(function RpPriceTag({
  rp, size = 'sm', fromPrefix = false, showCondition = true, mutedColor,
}: { rp: Pick<RpPriceDisplay, 'amount'>; size?: 'sm' | 'md' | 'lg'; fromPrefix?: boolean; showCondition?: boolean; mutedColor?: string }) {
  const { colors, isDark } = useServicesTheme();
  const icon = size === 'lg' ? 22 : size === 'md' ? 18 : 14;
  return (
    <View
      style={styles.rpWrap}
      accessibilityLabel={`RP Price ${fromPrefix ? 'from ' : ''}${rp.amount}, ${RP_CONDITION_TEXT.toLowerCase()}`}
    >
      <View style={[styles.rpRow, { backgroundColor: isDark ? '#3C2919' : '#FFF1E2' }]}>
        <RewardCoin width={icon} height={icon} />
        <Text
          style={[styles.rpText, { color: isDark ? '#FDB875' : '#9A430B' }, size === 'md' && styles.rpTextMd, size === 'lg' && styles.rpTextLg]}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          numberOfLines={1}
        >
          {fromPrefix ? 'RP from ' : 'RP '}{rp.amount}
        </Text>
      </View>
      {showCondition ? (
        <Text style={[styles.rpNote, { color: mutedColor ?? colors.muted }]}>
          {RP_CONDITION_TEXT}
        </Text>
      ) : null}
    </View>
  );
});

/**
 * The price line above the RP Price. With an offer: dark Service Price, struck MRP and
 * discount. With an RP Price but no offer: Product-style muted, struck "MRP ₹300" above the
 * orange RP Price. Otherwise a single dark price; never the same amount twice.
 */
function PriceLine({ display, size, fromPrefix, ink }: {
  display: PriceDisplay; size: 'card' | 'variant' | 'details'; fromPrefix: boolean; ink: string;
}) {
  const { colors, isDark } = useServicesTheme();
  const from = fromPrefix ? 'From ' : '';
  const big = size === 'details';

  if (display.payableAsMrp) {
    return (
      <Text
        style={[styles.mrpLabel, big && styles.mrpLabelBig, { color: colors.muted }]}
        numberOfLines={1}
        accessibilityLabel={`MRP ${from}${display.payable}`}
      >
        MRP {from}<Text style={styles.struck}>{display.payable}</Text>
      </Text>
    );
  }

  return (
    <View style={[styles.priceRow, size === 'variant' && styles.priceRowEnd]}>
      <Text
        style={[styles.payable, size === 'variant' && styles.payableVariant, big && styles.payableBig, { color: ink }]}
        numberOfLines={1}
        accessibilityLabel={`Service price ${from}${display.payable}`}
      >
        {from}{display.payable}
      </Text>
      {display.regular ? (
        <Text
          style={[styles.mrpLabel, big && styles.mrpLabelBig, { color: colors.subtle }]}
          numberOfLines={1}
          accessibilityLabel={`MRP ${display.regular}`}
        >
          MRP <Text style={styles.struck}>{display.regular}</Text>
        </Text>
      ) : null}
      {display.discountLabel ? (
        big ? (
          <View style={[styles.offBadge, { backgroundColor: isDark ? '#14321F' : '#ECFDF3' }]}>
            <Text style={styles.offText}>{display.discountLabel}</Text>
          </View>
        ) : (
          <Text style={styles.cardOff} numberOfLines={1}>{display.discountLabel}</Text>
        )
      ) : null}
    </View>
  );
}

/**
 * One price presentation for the Service module, in the Product module's language:
 * MRP muted, Service Price dark, discount green, RP Price orange with its condition.
 * Every amount and gate comes from customer_pricing (price_display when present) via
 * getServicePriceDisplay; nothing is computed here. Enquiry-only renders nothing (the
 * caller shows Enquire Now).
 */
function ServicePriceDisplay({ pricing, mode = 'card', fromPrefix = false, textColor }: Props) {
  const { colors, isDark } = useServicesTheme();
  const display = pricing ? getServicePriceDisplay(pricing) : null;
  if (!display || display.kind !== 'price') return null;
  const ink = textColor ?? colors.text;

  if (mode === 'variant') {
    return (
      <View style={styles.variantCol}>
        <PriceLine display={display} size="variant" fromPrefix={fromPrefix} ink={ink} />
        {display.rp ? <RpPriceTag rp={display.rp} showCondition={false} /> : null}
      </View>
    );
  }

  if (mode === 'details') {
    return (
      <View>
        <View style={styles.detailsTop}>
          <PriceLine display={display} size="details" fromPrefix={fromPrefix} ink={ink} />
        </View>
        {display.taxNote ? <Text style={[styles.note, { color: colors.muted }]}>{display.taxNote}</Text> : null}

        {display.rp ? (
          <View
            style={[
              styles.rpPanel,
              { backgroundColor: isDark ? '#2A1E10' : '#FFF6EC', borderColor: isDark ? '#4A3218' : '#FCDDBA' },
            ]}
          >
            <RpPriceTag rp={display.rp} size="md" showCondition={false} />
            <Text style={[styles.rpPanelSub, { color: colors.muted }]}>
              {RP_CONDITION_TEXT}
              {display.rp.coins > 0 ? ` · uses up to ${display.rp.coins} RP coins` : ''}
              {display.rp.benefit ? ` (${display.rp.benefit} off)` : ''}
            </Text>
            <Text style={[styles.rpPanelHint, { color: colors.muted }]}>
              Coins are applied on Review & Pay, subject to your wallet balance.
            </Text>
          </View>
        ) : null}

        {display.earnCoins ? (
          <View style={[styles.earnRow, { backgroundColor: isDark ? '#14321F' : '#ECFDF3' }]}>
            <RewardCoin width={14} height={14} />
            <Text style={[styles.note, styles.earnText, { color: isDark ? '#86EFAC' : '#166534' }]}>
              Earn {display.earnCoins} RP Coins after the service is completed
            </Text>
          </View>
        ) : null}
        {display.feeNotice ? <Text style={[styles.note, { color: colors.muted }]}>{display.feeNotice}</Text> : null}
        {display.unavailableReason ? (
          <Text style={[styles.note, styles.unavailable]}>{display.unavailableReason}</Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.cardWrap}>
      <PriceLine display={display} size="card" fromPrefix={fromPrefix} ink={ink} />
      {display.rp ? <RpPriceTag rp={display.rp} fromPrefix={fromPrefix} /> : null}
      {display.earnCoins ? (
        <Text style={[styles.cardNote, { color: colors.muted }]} numberOfLines={1}>
          Earn {display.earnCoins} RP Coins
        </Text>
      ) : null}
      {display.feeNotice ? <Text style={[styles.cardNote, { color: colors.muted }]} numberOfLines={2}>{display.feeNotice}</Text> : null}
    </View>
  );
}

export default memo(ServicePriceDisplay);

const styles = StyleSheet.create({
  struck: { textDecorationLine: 'line-through' },
  // RP tag
  rpWrap: { marginTop: 3 },
  rpRow: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 7 },
  rpText: { flexShrink: 1, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  rpTextMd: { fontSize: 15 },
  rpTextLg: { fontSize: 20 },
  rpNote: { fontSize: 11, marginTop: 1 },
  // price line
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6, rowGap: 2 },
  priceRowEnd: { justifyContent: 'flex-end' },
  payable: { fontSize: 16, fontWeight: '800' },
  payableVariant: { fontSize: 13.5 },
  payableBig: { fontSize: 22 },
  mrpLabel: { fontSize: 12.5, fontWeight: '500' },
  mrpLabelBig: { fontSize: 14 },
  cardOff: { color: OFFER_COLOR, fontSize: 12, fontWeight: '700' },
  offBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  offText: { color: OFFER_COLOR, fontSize: 12.5, fontWeight: '800' },
  // card
  cardWrap: { marginTop: 5 },
  cardNote: { fontSize: 11.5, marginTop: 3, lineHeight: 15 },
  // variant
  variantCol: { alignItems: 'flex-end', maxWidth: '43%' },
  // details
  detailsTop: { marginTop: 0 },
  note: { fontSize: 12, marginTop: 5, lineHeight: 16 },
  rpPanel: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8, marginTop: 8 },
  rpPanelSub: { fontSize: 12, marginTop: 3, lineHeight: 16 },
  rpPanelHint: { fontSize: 11.5, marginTop: 1, lineHeight: 15 },
  earnRow: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  earnText: { marginTop: 0, flexShrink: 1, fontWeight: '600' },
  unavailable: { color: '#B45309', fontWeight: '600' },
});
