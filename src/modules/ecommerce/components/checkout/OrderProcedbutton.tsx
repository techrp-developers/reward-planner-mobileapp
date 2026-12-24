import { useTranslation } from 'react-i18next';
import { formatMoney } from '../../utils/formatMoney';
import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import LinearGradient from '../../../common/components/AppGradient';
import StickyBottomCTA from '../../../../bottombar/StickyBottomCTA'
import { useStickyBottomCTA } from '../../../../bottombar/hooks/useStickyBottomCTA'
import { useAppTheme } from '../../../../theme/ThemeContext'

type Props = {
  total: number;
  count: number;
  loading?: boolean;
  disabled?: boolean;
  onPlaceOrder?: () => void | Promise<void>;
  wrapperPaddingBottom?: number;
  bottomOffset?: number;
  onLayout?: ReturnType<typeof useStickyBottomCTA>['onCtaLayout'];
  /** Button text; defaults to "Place Order" (ecommerce). Services use "Continue to Pay". */
  label?: string;
  /** Line under the total; defaults to "N items selected". */
  countLabel?: string;
  /** Black pill "Amount to pay" layout used on the Review Order screen. */
  reviewStyle?: boolean;
  earnText?: string;
};

export default function OrderProcedbutton({
  total,
  count,
  loading = false,
  disabled = false,
  onPlaceOrder,
  wrapperPaddingBottom = 16,
  bottomOffset,
  onLayout,
  label,
  countLabel,
  reviewStyle = false,
  earnText,
}: Props) {
  const { t: translateUi } = useTranslation('common');
  const { isDark, theme } = useAppTheme()
  const safeTotal = Number.isFinite(Number(total)) ? Number(total) : 0;
  const autoSticky = useStickyBottomCTA();
  const resolvedBottomOffset = bottomOffset ?? autoSticky.bottomOffset;
  const resolvedOnLayout = onLayout ?? autoSticky.onCtaLayout;

  if (reviewStyle) {
    return (
      <StickyBottomCTA bottomOffset={resolvedBottomOffset} onLayout={resolvedOnLayout}>
        {!!earnText && (
          <View style={styles.earnStrip}>
            <Text style={styles.earnText} numberOfLines={1}>{earnText}</Text>
          </View>
        )}
        <View style={[styles.reviewWrapper, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
          <View style={styles.bottomBar}>
            <View>
              <Text style={[styles.reviewLabel, { color: theme.secondaryText }]}>Amount to pay</Text>
              <Text style={[styles.reviewPrice, { color: theme.text }]}>{formatMoney(safeTotal)}</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={onPlaceOrder}
              disabled={loading || disabled}
              style={[styles.reviewButton, (loading || disabled) ? styles.disabledButton : null]}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.reviewButtonText}>{label ?? 'Proceed to Pay'}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </StickyBottomCTA>
    );
  }

  return (
    <StickyBottomCTA bottomOffset={resolvedBottomOffset} onLayout={resolvedOnLayout}>
    <View style={[
      styles.wrapper,
      {
        paddingBottom: wrapperPaddingBottom,
        backgroundColor: isDark ? '#111827' : '#F4F5FF',
        shadowColor: isDark ? '#000000' : '#111827',
      },
    ]}> 
      <View style={styles.bottomBar}>
        <View>
          <Text style={[styles.price, { color: theme.text }]}>{formatMoney(safeTotal)}</Text>
          <Text style={[styles.items, { color: theme.secondaryText }]}>{countLabel ?? `${count} items selected`}</Text>
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={onPlaceOrder} disabled={loading || disabled}>
          <LinearGradient colors={['#8665FF', '#5B47A3']} style={[styles.button, (loading || disabled) ? styles.disabledButton : null]}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{label ?? translateUi('common:placeOrder')}</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
    </StickyBottomCTA>
  );
}



const styles = StyleSheet.create({
  earnStrip: {
    alignItems: 'center',
    backgroundColor: '#FBE9A6',
    paddingVertical: 6,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  earnText: { fontSize: 11, fontWeight: '700', color: '#3B2F0B' },
  reviewWrapper: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16, borderTopWidth: 1 },
  reviewLabel: { fontSize: 11.5, fontWeight: '600' },
  reviewPrice: { fontSize: 19, fontWeight: '800' },
  reviewButton: {
    height: 42,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  wrapper: {
    backgroundColor: '#F4F5FF',
    padding: 16,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    elevation: 12,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  addressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  addressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  addressTitle: {
    fontWeight: '600',
    fontSize: 13,
  },
  addressSub: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  changeText: {
    color: '#7C3AED',
    fontWeight: '600',
    fontSize: 13,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
  },
  items: {
    fontSize: 12,
    color: '#777',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  disabledButton: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    marginRight: 6,
  },
})
