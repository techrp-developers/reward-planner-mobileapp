import React, { memo } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View, type LayoutChangeEvent } from 'react-native';

import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = {
  /** Formatted amount (e.g. "₹1,150"); hidden when null. */
  price: string | null;
  /** Small line above the price, e.g. "Total · 2 services". */
  caption?: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  bottomOffset: number;
  onLayout?: (event: LayoutChangeEvent) => void;
};

/**
 * The one sticky action bar for the service journey (Cart, Review & Pay),
 * matching Service Details: white surface, hairline top border, price on the
 * left, flat purple primary button on the right.
 */
function ServiceBottomBar({ price, caption, label, onPress, disabled, loading, bottomOffset, onLayout }: Props) {
  const { colors } = useServicesTheme();
  const inactive = Boolean(disabled || loading);
  return (
    <View
      onLayout={onLayout}
      style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: 12 + bottomOffset }]}
    >
      {price !== null ? (
        <View style={styles.priceBlock}>
          {caption ? <Text style={[styles.caption, { color: colors.muted }]} numberOfLines={1}>{caption}</Text> : null}
          <Text style={[styles.price, { color: colors.text }]} numberOfLines={1}>{price}</Text>
        </View>
      ) : null}
      <TouchableOpacity
        onPress={onPress}
        disabled={inactive}
        style={[styles.button, { backgroundColor: colors.primary }, price === null && styles.buttonFull, inactive && styles.disabled]}
        accessibilityRole="button"
        accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
      >
        {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{label}</Text>}
      </TouchableOpacity>
    </View>
  );
}

export default memo(ServiceBottomBar);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth,
  },
  priceBlock: { flex: 1 },
  caption: { fontSize: 12 },
  price: { fontSize: 20, fontWeight: '800' },
  button: { minHeight: 50, minWidth: 170, borderRadius: 12, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  buttonFull: { flex: 1 },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
