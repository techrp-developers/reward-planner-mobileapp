import React, { memo, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import type { ServiceItem } from '../../navigation/type';
import { useServiceHome } from '../../hooks/useServiceHome';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { MrpExclGstLabel } from '../common/ServicePriceDisplay';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { SectionOf } from '../../types/ServiceHomeTypes';
import { legacyServiceToCardItem, type HomeCardItem } from '../../utils/legacyHomeItems';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { prefersLightText } from '../../utils/colorContrast';
import { useServicesTheme } from '../../utils/useServicesTheme';
import HomeSectionHeader, { HOME_COLORS, HOME_GRID_GAP, HOME_PAGE_MARGIN, HOME_SECTION_GAP, useHomeAccent } from './HomeSectionHeader';

const GRID_GAP = 10;
/** About two cards on screen, the next one peeking in (Figma). */
const CARDS_VISIBLE = 2.1;


const CardSeparator = () => <View style={styles.cardGap} />;

type DynamicProps = { section: SectionOf<'service_carousel'> };

/** Compact pastel offer card: title, short line, price, illustration, CTA. */
const ExclusiveOfferCard = memo(function ExclusiveOfferCard({ item, width, onOpen }: {
  item: HomeCardItem;
  index: number;
  width: number;
  onOpen: (item: HomeCardItem) => void;
}) {
  const { colors, isDark } = useServicesTheme();
  const accent = useHomeAccent();
  const price = item.pricing ? getServicePriceDisplay(item.pricing) : null;
  const managerGradient = !isDark && item.background ? [item.background.from, item.background.to] : null;
  const flat = isDark ? colors.surface : item.background_color;
  const gradient = managerGradient ?? (flat ? null : [colors.surfaceAlt, colors.iconBg]);
  const lightCopy = isDark || prefersLightText(managerGradient ? item.background : item.background_color, HOME_COLORS.text);
  const titleColor = lightCopy ? '#F9FAFB' : HOME_COLORS.text;
  const mutedColor = lightCopy ? colors.muted : '#475467';
  const isEnquiry = price ? price.kind === 'enquiry' : item.cta_label === 'Enquire Now';
  const ctaLabel = item.cta_label || (isEnquiry ? 'Enquire Now' : 'Book Now');

  const body = (
    <>
      {/* Every slot below keeps a fixed size (art, 2-line title, 2-line subtitle,
          price block) so all cards in the row are exactly the same height. */}
      <View style={styles.artSlot}>
        {item.image_url ? <CachedImage uri={item.image_url} style={styles.art} resizeMode="contain" /> : null}
        {price?.kind === 'price' && price.discountLabel ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{price.discountLabel}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>{item.title}</Text>
      <Text style={[styles.subtitle, { color: mutedColor }]} numberOfLines={2}>{item.subtitle ?? ''}</Text>
      <View style={styles.bottomRow}>
        <View style={styles.priceCol}>
          {price?.kind === 'price' ? (
            <>
              <MrpExclGstLabel color={mutedColor} />
              <View style={styles.priceRow}>
                <Text style={[styles.payable, { color: titleColor }]} numberOfLines={1}>{price.payable}</Text>
                {price.regular ? <Text style={[styles.regular, { color: mutedColor }]} numberOfLines={1}>{price.regular}</Text> : null}
              </View>
            </>
          ) : isEnquiry ? (
            <Text style={[styles.enquiry, { color: titleColor }]}>Price on enquiry</Text>
          ) : null}
        </View>
      </View>
      <View style={[styles.action, { backgroundColor: accent }]}>
        <Text style={styles.cta} numberOfLines={2}>{ctaLabel}</Text>
      </View>
    </>
  );

  return (
    <ServiceCardPressable
      onPress={() => onOpen(item)}
      style={[styles.cardOuter, { width }]}
      accessibilityLabel={price?.kind === 'price' ? `${item.title}, ${price.payable}` : item.title}
    >
      {gradient ? (
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>{body}</LinearGradient>
      ) : (
        <View style={[styles.card, { backgroundColor: flat ?? undefined }]}>{body}</View>
      )}
    </ServiceCardPressable>
  );
});

/** Figma Exclusive Offers: white section, compact pastel cards in a horizontal swipe. */
function DynamicExclusiveOffers({ section }: DynamicProps) {
  const openDestination = useServiceHomeNavigation();

  return (
    <View style={styles.dynamicSection}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <ExclusiveOfferList items={section.items} />
    </View>
  );
}

/** The horizontal swipe of offer cards (about two on screen). */
function ExclusiveOfferList({ items }: { items: HomeCardItem[] }) {
  const { width } = useWindowDimensions();
  const openDestination = useServiceHomeNavigation();
  const cardWidth = Math.floor((width - HOME_PAGE_MARGIN - HOME_GRID_GAP * 2) / CARDS_VISIBLE);
  const onOpen = useCallback(
    (item: HomeCardItem) => openDestination(item.navigation, item.title, { displayed: item }),
    [openDestination],
  );
  return (
    <FlatList
        horizontal
      data={items}
      keyExtractor={(item) => item.key}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.dynamicList}
      ItemSeparatorComponent={CardSeparator}
      decelerationRate="fast"
      snapToInterval={cardWidth + GRID_GAP}
      snapToAlignment="start"
      nestedScrollEnabled
      renderItem={({ item, index }) => <ExclusiveOfferCard item={item} index={index} width={cardWidth} onOpen={onOpen} />}
    />
  );
}


export default function ExclusiveOffers({ section }: Partial<DynamicProps> = {}) {
  return section ? <DynamicExclusiveOffers section={section} /> : <LegacyExclusiveOffers />;
}

/** No published layout: the legacy rows drawn as the same compact offer cards. */
function LegacyExclusiveOffers() {
  const { data, isLoading, error } = useServiceHome();
  const { colors } = useServicesTheme();
  const section = useMemo(() => data?.data?.find(s => s.section_key === 'exclusive_offers') ?? null, [data]);
  const items = useMemo(
    () => ((section?.items as ServiceItem[] | undefined) ?? []).map(legacyServiceToCardItem),
    [section],
  );

  if (isLoading) {
    return (
      <View style={[styles.dynamicSection, styles.loadingBox]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (error || items.length === 0) return null;

  // No static "Up to 50% off" artwork: only offers the backend actually returns are shown.
  return (
    <View style={styles.dynamicSection}>
      <HomeSectionHeader title={section?.title || 'Exclusive Offers'} />
      <ExclusiveOfferList items={items} />
    </View>
  );
}

const styles = StyleSheet.create({
  dynamicSection: { marginTop: HOME_SECTION_GAP },
  dynamicList: { paddingHorizontal: HOME_PAGE_MARGIN },
  loadingBox: { height: 150, justifyContent: 'center', alignItems: 'center' },
  cardGap: { width: GRID_GAP },
  cardOuter: { borderRadius: 16 },
  // One height for the row (two-line titles and one-line titles line up); grows if needed.
  card: { flex: 1, minHeight: 192, borderRadius: 16, padding: 12, overflow: 'hidden' },
  artSlot: { height: 94 },
  badge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: HOME_COLORS.discount,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  title: { fontSize: 14, lineHeight: 19, minHeight: 38, fontWeight: '700' },
  subtitle: { fontSize: 12, lineHeight: 16, minHeight: 32, marginTop: 3 },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 'auto', paddingTop: 8, gap: 6 },
  // Same height whether the card shows a price or 'Price on enquiry'.
  priceCol: { flex: 1, minHeight: 38, justifyContent: 'flex-end' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  regular: { fontSize: 12, textDecorationLine: 'line-through' },
  payable: { fontSize: 16.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  enquiry: { fontSize: 13, fontWeight: '700' },
  art: { width: '100%', height: 84, marginBottom: 10 },
  action: { marginTop: 10, minHeight: 36, padding: 6, borderRadius: 22, justifyContent: 'center' },
  cta: { color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: '700' },
});