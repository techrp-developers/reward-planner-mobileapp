import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import OfferDetails from '../../../common/order/OfferDetails';
import type { AppliedOffer } from '../../../common/order/appliedOffer';
import { getServiceImageUrl } from '../../utils/serviceImage';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { formatInr } from '../../utils/formatInr';
import { variantLabel } from '../../utils/serviceDetailsContent';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import ServicePriceDisplay from '../common/ServicePriceDisplay';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export type CartCardProps = {
  offer?: AppliedOffer | null;
  id: string | number;
  serviceName: string;
  variantName: string;
  /** Variant title from the cart API (used as the label when the variant is "Default"). */
  description?: string;
  price: number;
  mrp: number;
  isBundle?: boolean;
  imageUrl?: string;
  documents?: string[];
  onRemove?: () => void;
  onBuyNow?: () => void;
  removing?: boolean;
  buyingNow?: boolean;
  /** Booking Details status for this line (null while unknown). */
  bookingStatus?: 'missing' | 'invalid' | 'complete' | null;
  /** Line customer_pricing (standalone lines only; bundles are priced by the bundle). */
  pricing?: ServicePricing | null;
  /** false: the cart line amount differs from today's catalogue price. */
  priceMatchesCatalogue?: boolean | null;
};

const BOOKING_STATUS = {
  complete: { label: 'Booking details completed', icon: 'check-circle', color: '#15803D' },
  invalid: { label: 'Booking details need attention', icon: 'error-outline', color: '#B45309' },
  missing: { label: 'Booking details not added yet', icon: 'radio-button-unchecked', color: '#6B7280' },
} as const;

const money = (n: number) => formatInr(String(Number.isInteger(n) ? n : n.toFixed(2))) ?? `₹${n}`;

/** Cart line, styled like Service Details cards. */
const CartCard = ({
  offer,
  serviceName,
  variantName,
  description,
  price,
  imageUrl,
  documents,
  onRemove,
  onBuyNow,
  removing = false,
  buyingNow = false,
  bookingStatus = null,
  pricing = null,
  priceMatchesCatalogue = null,
}: CartCardProps) => {
  const { colors, isDark } = useServicesTheme();
  const [open, setOpen] = useState(false);
  const docs = Array.isArray(documents) ? documents : [];
  // "Default" variants are named by their title, so the name never repeats.
  const { label, planTitle } = variantLabel({ variant_name: variantName || '', title: description || '' });

  const toggleDocs = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(v => !v);
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}>
        <View style={[styles.thumb, { backgroundColor: colors.surfaceAlt }]}>
          {imageUrl ? (
            <Image source={{ uri: getServiceImageUrl(imageUrl) }} style={styles.thumbImage} resizeMode="cover" />
          ) : (
            <MaterialIcons name="description" size={28} color={colors.primary} />
          )}
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>{serviceName}</Text>
          <View style={[styles.chip, { backgroundColor: isDark ? '#221A3A' : '#F2EDFF' }]}>
            <Text style={[styles.chipText, { color: colors.primary }]} numberOfLines={1}>{label}</Text>
          </View>
          {planTitle ? <Text style={[styles.plan, { color: colors.muted }]} numberOfLines={2}>{planTitle}</Text> : null}
          {/* Catalogue MRP / price / RP only while it matches what this line is charged. */}
          {pricing && priceMatchesCatalogue !== false ? (
            <ServicePriceDisplay pricing={pricing} mode="card" />
          ) : (
            <Text style={[styles.price, { color: colors.text }]}>{money(price)}</Text>
          )}
          {priceMatchesCatalogue === false ? (
            <Text style={[styles.plan, styles.changed]}>Price updated since you added this. Final amount is confirmed on Review & Pay.</Text>
          ) : null}
        </View>
      </View>

      <OfferDetails item={{ offer }} />

      {bookingStatus ? (
        <View style={styles.status}>
          <MaterialIcons name={BOOKING_STATUS[bookingStatus].icon} size={15} color={BOOKING_STATUS[bookingStatus].color} />
          <Text style={[styles.statusText, { color: BOOKING_STATUS[bookingStatus].color }]}>{BOOKING_STATUS[bookingStatus].label}</Text>
        </View>
      ) : null}

      {docs.length || onRemove || onBuyNow ? (
      <View style={[styles.footer, { borderTopColor: colors.divider }]}>
        {docs.length ? (
          <TouchableOpacity onPress={toggleDocs} style={styles.footerBtn} accessibilityRole="button" accessibilityState={{ expanded: open }}>
            <MaterialIcons name="description" size={16} color={colors.muted} />
            <Text style={[styles.footerText, { color: colors.text }]}>Documents ({docs.length})</Text>
            <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={18} color={colors.muted} />
          </TouchableOpacity>
        ) : <View style={styles.footerSpacer} />}
        <View style={styles.footerActions}>
          {onBuyNow ? (
            <TouchableOpacity onPress={onBuyNow} disabled={buyingNow} style={styles.footerBtn} accessibilityRole="button">
              {buyingNow ? <ActivityIndicator size={14} color={colors.primary} /> : null}
              <Text style={[styles.footerText, { color: colors.primary }]}>Book Now</Text>
            </TouchableOpacity>
          ) : null}
          {onRemove ? (
            <TouchableOpacity onPress={onRemove} disabled={removing} style={styles.footerBtn} accessibilityRole="button" accessibilityLabel={`Remove ${serviceName}`}>
              {removing ? <ActivityIndicator size={14} color="#B91C1C" /> : <MaterialIcons name="delete-outline" size={17} color="#B91C1C" />}
              <Text style={[styles.footerText, styles.remove]}>{removing ? 'Removing…' : 'Remove'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      ) : null}

      {open ? (
        <View style={styles.docs}>
          {docs.map((doc, i) => (
            <View key={`${doc}-${i}`} style={styles.docRow}>
              <View style={[styles.docDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.docText, { color: colors.text }]}>{doc}</Text>
            </View>
          ))}
          <Text style={[styles.docNote, { color: colors.muted }]}>Upload these after payment.</Text>
        </View>
      ) : null}
    </View>
  );
};

export default React.memo(CartCard);

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 12, borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 12, padding: 14 },
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thumbImage: { width: '100%', height: '100%' },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', lineHeight: 20 },
  chip: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginTop: 6, maxWidth: '100%' },
  chipText: { fontSize: 12, fontWeight: '600' },
  plan: { fontSize: 12.5, marginTop: 4 },
  price: { fontSize: 17, fontWeight: '800', marginTop: 8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingBottom: 12 },
  statusText: { fontSize: 12.5, fontWeight: '600' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 8 },
  footerSpacer: { flex: 1 },
  footerActions: { flexDirection: 'row' },
  footerBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingHorizontal: 8 },
  footerText: { fontSize: 13.5, fontWeight: '600' },
  remove: { color: '#B91C1C' },
  changed: { color: '#B45309' },
  docs: { paddingHorizontal: 16, paddingBottom: 14 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  docDot: { width: 6, height: 6, borderRadius: 3 },
  docText: { flex: 1, fontSize: 13.5 },
  docNote: { fontSize: 12, marginTop: 6 },
});
