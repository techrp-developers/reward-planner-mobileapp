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
import { RpPriceTag } from '../common/ServicePriceDisplay';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { SectionOf } from '../../types/ServiceHomeTypes';
import { legacyServiceToCardItem, type HomeCardItem } from '../../utils/legacyHomeItems';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { prefersLightText } from '../../utils/colorContrast';
import { useServicesTheme } from '../../utils/useServicesTheme';
import HomeSectionHeader, { HOME_COLORS, HOME_GRID_GAP, HOME_PAGE_MARGIN, HOME_SECTION_GAP, useHomeAccent } from './HomeSectionHeader';
import { useServiceHomeOrder } from '../../context/ServiceHomeDragContext';
import { moveServiceArrayItem, orderSectionItemsByKey } from '../../utils/serviceHomeLayoutPrefs';
import { DraggableServiceCarousel } from './DraggableServiceCarousel';
import type { ServiceGridDragTriggerProps } from './DraggableServiceItemGrid';

const TILE_PRESS_RETENTION = { top: 22, bottom: 22, left: 22, right: 22 };

const GRID_GAP = 10;
/** About two cards on screen, the next one peeking in (Figma). */
const CARDS_VISIBLE = 2.1;


const CardSeparator = () => <View style={styles.cardGap} />;

type DynamicProps = { section: SectionOf<'service_carousel'> };

/** Compact pastel offer card: title, short line, price, illustration, CTA. */
const ExclusiveOfferCard = memo(function ExclusiveOfferCard({ item, width, onOpen, dragTriggerProps }: {
  item: HomeCardItem;
  index: number;
  width: number;
  onOpen: (item: HomeCardItem) => void;
  dragTriggerProps?: ServiceGridDragTriggerProps;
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
      {price?.kind === 'price' && price.discountLabel ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{price.discountLabel}</Text>
        </View>
      ) : null}
      {item.image_url ? <CachedImage uri={item.image_url} style={styles.art} resizeMode="contain" /> : null}
      <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>{item.title}</Text>
      {item.subtitle ? (
        <Text style={[styles.subtitle, { color: mutedColor }]} numberOfLines={2}>{item.subtitle}</Text>
      ) : null}
      <View style={styles.bottomRow}>
        <View style={styles.priceCol}>
          {price?.kind === 'price' ? (
            <>
              {price.regular ? <Text style={[styles.regular, { color: mutedColor }]}>{price.regular}</Text> : null}
              <Text style={[styles.payable, { color: titleColor }]} numberOfLines={1}>{price.payable}</Text>
              {price.rp ? <RpPriceTag rp={price.rp} size="sm" mutedColor={mutedColor} /> : null}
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
      onLongPress={dragTriggerProps?.onLongPress}
      onPressOut={dragTriggerProps?.onPressOut}
      delayLongPress={dragTriggerProps?.delayLongPress}
      pressRetentionOffset={TILE_PRESS_RETENTION}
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
  const { insideDragHost } = useServiceHomeOrder();

  return (
    <View style={!insideDragHost ? styles.dynamicSection : undefined}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <ExclusiveOfferList items={section.items} sectionKey={section.section_key} />
    </View>
  );
}

/** The horizontal swipe of offer cards (about two on screen). */
function ExclusiveOfferList({ items, sectionKey = 'exclusive_offers' }: { items: HomeCardItem[]; sectionKey?: string }) {
  const { width } = useWindowDimensions();
  const { isDark } = useServicesTheme();
  const { insideDragHost, itemOrderBySection, onReorderSectionItems, onItemDragActiveChange } = useServiceHomeOrder();
  const openDestination = useServiceHomeNavigation();
  const cardWidth = Math.floor((width - HOME_PAGE_MARGIN - HOME_GRID_GAP * 2) / CARDS_VISIBLE);
  const onOpen = useCallback(
    (item: HomeCardItem) => openDestination(item.navigation, item.title, { displayed: item }),
    [openDestination],
  );
  const orderedItems = useMemo(
    () => orderSectionItemsByKey(items, (item) => item.key, itemOrderBySection[sectionKey]),
    [items, itemOrderBySection, sectionKey],
  );
  const onReorderItem = useCallback((fromIndex: number, toIndex: number) => {
    const next = moveServiceArrayItem(orderedItems, fromIndex, toIndex);
    onReorderSectionItems(sectionKey, next.map((item) => item.key));
  }, [orderedItems, onReorderSectionItems, sectionKey]);

  if (insideDragHost) {
    return (
      <DraggableServiceCarousel
        items={orderedItems}
        getKey={(item) => item.key}
        cardWidth={cardWidth}
        gap={GRID_GAP}
        paddingHorizontal={HOME_PAGE_MARGIN}
        isDark={isDark}
        onReorderItem={onReorderItem}
        onDragActiveChange={onItemDragActiveChange}
        renderItem={(item, index, dragTriggerProps) => (
          <ExclusiveOfferCard item={item} index={index} width={cardWidth} onOpen={onOpen} dragTriggerProps={dragTriggerProps} />
        )}
      />
    );
  }

  return (
    <FlatList
      horizontal
      data={orderedItems}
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
  const { insideDragHost } = useServiceHomeOrder();
  const section = useMemo(() => data?.data?.find(s => s.section_key === 'exclusive_offers') ?? null, [data]);
  const items = useMemo(
    () => ((section?.items as ServiceItem[] | undefined) ?? []).map(legacyServiceToCardItem),
    [section],
  );

  if (isLoading) {
    return (
      <View style={[!insideDragHost && styles.dynamicSection, styles.loadingBox]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (error || items.length === 0) return null;

  // No static "Up to 50% off" artwork: only offers the backend actually returns are shown.
  return (
    <View style={!insideDragHost ? styles.dynamicSection : undefined}>
      <HomeSectionHeader title={section?.title || 'Exclusive Offers'} />
      <ExclusiveOfferList items={items} sectionKey="exclusive_offers" />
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
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: HOME_COLORS.discount,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginBottom: 6,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  title: { fontSize: 14, lineHeight: 19, fontWeight: '700' },
  subtitle: { fontSize: 12, lineHeight: 16, marginTop: 3 },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 'auto', paddingTop: 8, gap: 6 },
  priceCol: { flex: 1 },
  regular: { fontSize: 12, textDecorationLine: 'line-through' },
  payable: { fontSize: 16.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  enquiry: { fontSize: 13, fontWeight: '700' },
  art: { width: '100%', height: 84, marginBottom: 10 },
  action: { marginTop: 10, minHeight: 36, padding: 6, borderRadius: 22, justifyContent: 'center' },
  cta: { color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: '700' },
});