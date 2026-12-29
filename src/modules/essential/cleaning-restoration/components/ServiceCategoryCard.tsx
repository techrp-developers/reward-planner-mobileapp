import { fs, rs } from '../../../../utils/responsive';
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
import { createCareStyles } from '../theme/cleaningRestorationTokens';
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
  mediaHeight,
  unavailable,
  onPress,
}: {
  item: CatalogueItem;
  serviceKind?: ServiceKind;
  width: number;
  mediaHeight: number;
  unavailable: boolean;
  onPress: (item: CatalogueItem) => void;
}) {
  const key = categoryArtworkKey(item, serviceKind);
  const art = key ? CATEGORY_ART[key] : undefined;
  const { styles, CARE } = useStyles();
  const artHeight = Math.round(mediaHeight * 0.82);
  const artWidth = Math.round(width * 0.8);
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
        { width },
        unavailable && styles.unavailable,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.media, { height: mediaHeight, backgroundColor: art?.background ?? NEUTRAL_ART_BACKGROUND }]}>
        {artwork}
        {!unavailable && (
          <View style={styles.arrow}>
            <MaterialCommunityIcons name="arrow-top-right" size={16} color={CARE.text} />
          </View>
        )}
      </View>
      <View style={styles.details}>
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
    </Pressable>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  card: { flexGrow: 1, borderRadius: rs(16), borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card, overflow: 'hidden' },
  media: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  art: { alignSelf: 'center' },
  details: { flexGrow: 1, padding: rs(12), gap: rs(5), justifyContent: 'space-between' },
  title: { fontSize: fs(14), lineHeight: fs(19), fontWeight: '600', color: CARE.text },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 5 },
  price: { fontSize: fs(15), lineHeight: fs(20), fontWeight: '700', color: CARE.text },
  standard: { fontSize: fs(12), color: CARE.muted, textDecorationLine: 'line-through' },
  muted: { fontSize: fs(12), lineHeight: fs(17), color: CARE.muted },
  arrow: { position: 'absolute', right: 8, top: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: CARE.card, alignItems: 'center', justifyContent: 'center' },
  unavailable: { opacity: 0.55 },
  pressed: { opacity: 0.82 },
}));

export default React.memo(ServiceCategoryCard);
