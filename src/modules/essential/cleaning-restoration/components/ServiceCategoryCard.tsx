import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  CATEGORY_ART,
  NEUTRAL_ART_BACKGROUND,
  categoryArtworkKey,
  type ServiceKind,
} from '../assets/cleaningRestorationAssets';
import type { CatalogueItem, CategoryPricing } from '../api/cleaningRestorationAPI';
import { createCareStyles, lightPalette, radii } from '../theme/cleaningRestorationTokens';
import { iconNameFor } from './CleaningRestorationArtwork';
import ServiceArtwork from './ServiceArtwork';
import { compactPriceText, formatRupees, isPriceOnEnquiry } from '../utils/cleaningRestorationPricing';

/** The struck-through standard price, only for a single fixed option (never for a "From" teaser). */
function standardPriceOf(pricing?: CategoryPricing | null) {
  if (!pricing || pricing.isStartingFrom || (pricing.optionCount ?? 1) > 1) return undefined;
  const { standardPrice, rpPrice } = pricing;
  return typeof standardPrice === 'number' && typeof rpPrice === 'number' && standardPrice > rpPrice
    ? formatRupees(standardPrice) : undefined;
}


function ServiceCategoryCard({
  item,
  serviceKind,
  width,
  columnWidth,
  height,
  unavailable,
  onPress,
}: {
  item: CatalogueItem;
  serviceKind?: ServiceKind;
  width: number;
  columnWidth: number;
  height: number;
  unavailable: boolean;
  onPress: (item: CatalogueItem) => void;
}) {
  const key = categoryArtworkKey(item, serviceKind);
  const art = key ? CATEGORY_ART[key] : undefined;
  const { styles } = useStyles();
  const artHeight = Math.min(104, Math.round(columnWidth * 0.56));
  const artWidth = Math.round(columnWidth * 0.78);
  // The server's text is already formatted; a narrow card shows its first part.
  const fullPrice = item.pricing?.displayText?.trim();
  const price = compactPriceText(fullPrice);
  const onEnquiry = isPriceOnEnquiry(price);
  const priced = !!price;
  const standard = onEnquiry ? undefined : standardPriceOf(item.pricing);
  const accessibilityLabel = [
    item.name,
    fullPrice,
    standard && `standard price ${standard}`,
    unavailable && 'currently unavailable',
  ].filter(Boolean).join(', ');

  const artwork = (
    <ServiceArtwork
      category={item}
      serviceType={serviceKind}
      width={artWidth}
      height={artHeight}
      fallbackIcon={iconNameFor({ code: item.code || '', iconKey: item.iconKey })}
      fallbackColor="#5C4A2E"
      style={styles.art}
    />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: unavailable }}
      disabled={unavailable}
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.card,
        { width, minHeight: height },
        unavailable && styles.unavailable,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.media, { backgroundColor: art?.background ?? NEUTRAL_ART_BACKGROUND }]}>
        {artwork}
      </View>
      <View style={styles.details}>
        <View style={styles.copy}>
          <Text style={styles.title}>{item.name}</Text>
          {unavailable ? (
            <Text style={styles.muted}>Unavailable</Text>
          ) : priced ? (
            <View style={styles.priceRow}>
              <Text style={onEnquiry ? styles.muted : styles.price}>{price}</Text>
              {!!standard && <Text style={styles.standard}>{standard}</Text>}
            </View>
          ) : null}
        </View>
        {!unavailable && (
          <View style={styles.arrow}>
            <MaterialCommunityIcons name="chevron-right" size={18} color={lightPalette.ink} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  card: { flex: 1, borderRadius: radii.category, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card, overflow: 'hidden' },
  media: { alignItems: 'center', justifyContent: 'center', paddingVertical: 7 },
  art: { alignSelf: 'center' },
  details: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 4 },
  copy: { flex: 1, gap: 4 },
  title: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: CARE.text },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 5 },
  price: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: CARE.text },
  standard: { fontSize: 12, color: CARE.muted, textDecorationLine: 'line-through' },
  muted: { fontSize: 13, lineHeight: 18, color: CARE.muted },
  arrow: { width: 24, height: 24, borderRadius: 12, backgroundColor: CARE.accent, alignItems: 'center', justifyContent: 'center' },
  unavailable: { opacity: 0.55 },
  pressed: { opacity: 0.82 },
}));

export default React.memo(ServiceCategoryCard);
