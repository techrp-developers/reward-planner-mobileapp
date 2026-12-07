import React, { memo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { useServicesTheme } from '../../utils/useServicesTheme';
import ServiceCardPressable from './ServiceCardPressable';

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
      style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: 8 + bottomOffset }]}
    >
      {price !== null ? (
        <View style={styles.priceBlock}>
          {caption ? <Text style={[styles.caption, { color: colors.muted }]} numberOfLines={1}>{caption}</Text> : null}
          <Text style={[styles.price, { color: colors.text }]} numberOfLines={1}>{price}</Text>
        </View>
      ) : null}
      <ServiceCardPressable
        onPress={onPress}
        disabled={inactive}
        containerStyle={price === null ? styles.buttonFull : styles.buttonWithPrice}
        style={[styles.button, { backgroundColor: colors.primaryDark }, inactive && styles.disabled]}
        accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
      >
        {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : (
          <>
            <Text style={styles.buttonText}>{label}</Text>
            {!inactive ? <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" /> : null}
          </>
        )}
      </ServiceCardPressable>
    </View>
  );
}

export default memo(ServiceBottomBar);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth,
  },
  priceBlock: { flex: 1 },
  caption: { fontSize: 12 },
  price: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  button: { minHeight: 44, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  buttonWithPrice: { maxWidth: '66%', flexShrink: 1 },
  buttonFull: { flex: 1 },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
});
