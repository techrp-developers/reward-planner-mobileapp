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
<<<<<<< HEAD
import { lightPalette, radii } from '../theme/cleaningRestorationTokens';
import { iconNameFor } from './CleaningRestorationArtwork';
import ServiceArtwork from './ServiceArtwork';
import { fitTitle } from '../utils/cleaningRestorationPresentation';
import { compactPriceText, formatRupees, isPriceOnEnquiry } from '../utils/cleaningRestorationPricing';

const CARD_PAD = 12;
const PILL_HEIGHT = 34;
const PILL_GAP = 8;
const ARROW_SIZE = 26;
// A bold 13.5 pt character is about this wide; used to decide whether the struck price fits.
const PRICE_CHAR_WIDTH = 7.9;

=======
import { createCareStyles, lightPalette, radii } from '../theme/cleaningRestorationTokens';
import { iconNameFor } from './CleaningRestorationArtwork';
import ServiceArtwork from './ServiceArtwork';
import { compactPriceText, formatRupees, isPriceOnEnquiry } from '../utils/cleaningRestorationPricing';

>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
/** The struck-through standard price, only for a single fixed option (never for a "From" teaser). */
function standardPriceOf(pricing?: CategoryPricing | null) {
  if (!pricing || pricing.isStartingFrom || (pricing.optionCount ?? 1) > 1) return undefined;
  const { standardPrice, rpPrice } = pricing;
  return typeof standardPrice === 'number' && typeof rpPrice === 'number' && standardPrice > rpPrice
    ? formatRupees(standardPrice) : undefined;
}


<<<<<<< HEAD
/**
 * A category tile on the category's pastel. Text and artwork have separate
 * boxes. With published prices, a frosted pill at the bottom carries the
 * price and the arrow.
 * `columnWidth` is a half-row card's width; a full-row card keeps the same
 * artwork size so a lone last card does not get an oversized product.
 */
=======
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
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
<<<<<<< HEAD
  const { artWidth, titleSize } = fitTitle(item.name, width, columnWidth, art?.width ?? 0.4);
=======
  const { styles } = useStyles();
  const artHeight = Math.min(104, Math.round(columnWidth * 0.56));
  const artWidth = Math.round(columnWidth * 0.78);
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  // The server's text is already formatted; a narrow card shows its first part.
  const fullPrice = item.pricing?.displayText?.trim();
  const price = compactPriceText(fullPrice);
  const onEnquiry = isPriceOnEnquiry(price);
  const priced = !!price;
  const standard = onEnquiry ? undefined : standardPriceOf(item.pricing);
<<<<<<< HEAD
  const pillChars = Math.floor((width - CARD_PAD * 2 - ARROW_SIZE - 22) / PRICE_CHAR_WIDTH);
  const showStandard = !!standard && !!price && price.length + standard.length + 1 <= pillChars;
  const artArea = priced ? height - CARD_PAD * 2 - PILL_HEIGHT - PILL_GAP : height;
  const artHeight = Math.round(priced ? artArea * Math.min(1, (art?.height ?? 0.7) + 0.14) : height * (art?.height ?? 0.7));
=======
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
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
<<<<<<< HEAD
  const title = (
    <Text
      numberOfLines={3}
      adjustsFontSizeToFit
      minimumFontScale={0.82}
      style={[styles.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.2) }]}
    >
      {item.name}
    </Text>
  );

=======
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: unavailable }}
      disabled={unavailable}
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.card,
<<<<<<< HEAD
        priced ? styles.cardPriced : styles.cardPlain,
        { width, minHeight: height, backgroundColor: art?.background ?? NEUTRAL_ART_BACKGROUND },
=======
        { width, minHeight: height },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        unavailable && styles.unavailable,
        pressed && styles.pressed,
      ]}
    >
<<<<<<< HEAD
      {priced ? (
        <>
          <View style={[styles.top, { minHeight: artArea }]}>
            <View style={styles.topCopy}>
              {title}
            </View>
            {artwork}
          </View>
          {unavailable ? (
            <View style={styles.pill}><Text style={styles.pillMuted}>Unavailable</Text></View>
          ) : (
            <View style={styles.pill}>
              <View style={styles.pillCopy}>
                {showStandard && <Text style={styles.standard}>{standard}</Text>}
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={onEnquiry ? styles.pillMuted : styles.pillPrice}>{price}</Text>
              </View>
              <View style={styles.arrowButton}>
                <MaterialCommunityIcons name="arrow-right" size={16} color="#FFFFFF" />
              </View>
            </View>
          )}
        </>
      ) : (
        <>
          <View style={styles.copy}>
            {title}
            {unavailable ? (
              <Text style={styles.unavailableText}>Unavailable</Text>
            ) : (
              <MaterialCommunityIcons name="arrow-right" size={20} color={lightPalette.ink} style={styles.arrow} />
            )}
          </View>
          {artwork}
        </>
      )}
=======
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
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    </Pressable>
  );
}

<<<<<<< HEAD
const styles = StyleSheet.create({
  card: { borderRadius: radii.category, overflow: 'hidden' },
  cardPlain: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 8 },
  cardPriced: { padding: CARD_PAD, paddingLeft: 14 },
  copy: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 12, paddingRight: 4 },
  title: { color: lightPalette.ink, fontWeight: '700', letterSpacing: -0.2 },
  arrow: { marginTop: 8 },
  art: { alignSelf: 'center' },

  top: { flex: 1, flexDirection: 'row', alignItems: 'center', marginBottom: PILL_GAP },
  topCopy: { flex: 1, alignSelf: 'flex-start', paddingTop: 4, paddingRight: 4 },
  pill: {
    height: PILL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(17,17,17,0.08)',
    shadowColor: '#111111',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  pillCopy: { flexShrink: 1, flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  pillPrice: { flexShrink: 1, color: lightPalette.ink, fontSize: 13.5, fontWeight: '800', letterSpacing: -0.1 },
  pillMuted: { flexShrink: 1, color: '#5B606B', fontSize: 12.5, fontWeight: '600', paddingRight: 2 },
  standard: { color: '#7A7F89', fontSize: 11.5, fontWeight: '500', textDecorationLine: 'line-through' },
  arrowButton: { width: ARROW_SIZE, height: ARROW_SIZE, borderRadius: ARROW_SIZE / 2, backgroundColor: lightPalette.ink, alignItems: 'center', justifyContent: 'center' },

  unavailable: { opacity: 0.5 },
  unavailableText: { marginTop: 8, color: '#4B5563', fontSize: 11.5, fontWeight: '700' },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.94 },
});
=======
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
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

export default React.memo(ServiceCategoryCard);
