import { useTranslation } from 'react-i18next';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatInr } from '../../../utils/formatInr';
import { useServicesTheme } from '../../../utils/useServicesTheme';
import ServiceCardPressable from '../../common/ServiceCardPressable';

interface StatItem {
  value: string;
  label: string;
}

interface Props {
  totalPrice: number;
  originalPrice: number;
  stats: StatItem[];

  onPrimaryPress: () => void;
  onEnquirePress: () => void;

  onAddToCart?: () => void;
  isAddingToCart?: boolean;
}

const PackFooterCTA: React.FC<Props> = ({
  totalPrice,
  originalPrice,
  stats,
  onPrimaryPress,
  onEnquirePress,

  onAddToCart,
  isAddingToCart = false,
}) => {
  const { t: translateUi } = useTranslation('common');
  const { colors } = useServicesTheme();
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={[styles.total, { color: colors.text }]}>Total</Text>
        {originalPrice > totalPrice && (
          <Text style={[styles.strike, { color: colors.muted }]}>{formatInr(originalPrice.toFixed(2))}</Text>
        )}
        <Text style={[styles.total, { color: colors.text }]}>{formatInr(totalPrice.toFixed(2))}</Text>
      </View>
      <View style={styles.row}>
        <ServiceCardPressable
          containerStyle={styles.flex}
          style={[styles.button, { borderColor: colors.primary }]}
          onPress={onAddToCart}
          disabled={isAddingToCart}
          accessibilityState={{ disabled: isAddingToCart, busy: isAddingToCart }}
        >
          <Text style={[styles.label, { color: colors.primary }]}>
            {isAddingToCart ? 'Adding...' : translateUi('common:addToCart')}
          </Text>
        </ServiceCardPressable>
        <ServiceCardPressable
          containerStyle={styles.flex}
          style={[styles.button, { backgroundColor: colors.button, borderColor: colors.button }]}
          onPress={onPrimaryPress}
        >
          <Text style={[styles.label, { color: '#FFFFFF' }]}>Book Now</Text>
        </ServiceCardPressable>
      </View>
      <ServiceCardPressable onPress={onEnquirePress} style={styles.enquire}>
        <Text style={[styles.label, { color: colors.primary }]}>{translateUi('common:enquireNow')}</Text>
      </ServiceCardPressable>
      {stats.map((item, index) => (
        <View key={index} style={[styles.row, styles.stat, { borderColor: colors.divider }]}>
          <Text style={[styles.flex, { color: colors.muted }]}>{item.label}</Text>
          <Text style={[styles.label, { color: colors.text }]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
};

export default PackFooterCTA;

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  total: { fontSize: 17, fontWeight: '700' },
  strike: { marginLeft: 'auto', textDecorationLine: 'line-through', fontSize: 13 },
  flex: { flex: 1 },
  button: { minHeight: 46, borderRadius: 24, borderWidth: 1, padding: 8, justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  enquire: { minHeight: 44, justifyContent: 'center' },
  stat: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
});
