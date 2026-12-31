import React, { memo, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { SectionOf } from '../../types/ServiceHomeTypes';
import { legacyServiceToCardItem, type HomeCardItem } from '../../utils/legacyHomeItems';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { EarnCoinsRow, RpPriceTag } from '../common/ServicePriceDisplay';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { prefersLightText } from '../../utils/colorContrast';
import { useServicesTheme } from '../../utils/useServicesTheme';
import HomeSectionHeader, { HOME_COLORS, HOME_SECTION_GAP, useHomeAccent } from './HomeSectionHeader';
import LinearGradient from 'react-native-linear-gradient';
import { useServiceHomeOrder } from '../../context/ServiceHomeDragContext';
import { moveServiceArrayItem, orderSectionItemsByKey } from '../../utils/serviceHomeLayoutPrefs';
import {
  DraggableServiceItemGrid,
  type ServiceGridDragTriggerProps,
} from './DraggableServiceItemGrid';

const TILE_PRESS_RETENTION = { top: 22, bottom: 22, left: 22, right: 22 };

import type { ServiceItem } from '../../navigation/type';
import { useServiceHome } from '../../hooks/useServiceHome';

const CONTAINER_PADDING = 16;



type OfferCardProps = {
  item: HomeCardItem;
  onOpen: (item: HomeCardItem) => void;
};

/** Service offer: copy and price left, artwork right, full-width CTA. */
export const ServiceOfferCard = memo(function ServiceOfferCard({ item, onOpen }: OfferCardProps) {
  const servicesTheme = useServicesTheme();
  const accent = useHomeAccent();
  const price = item.pricing ? getServicePriceDisplay(item.pricing) : null;
  const isEnquiry = item.pricing ? item.pricing.enquiry_only : item.cta_label === 'Enquire Now';
  const gradient = !servicesTheme.isDark && item.background ? [item.background.from, item.background.to] : null;
  const fill = servicesTheme.isDark ? servicesTheme.colors.surface : item.background_color || servicesTheme.colors.surfaceAlt;
  const ctaLabel = isEnquiry ? item.cta_label || 'Enquire Now' : item.cta_label || 'Book Now';
  // Manager-chosen colours can be dark; switch to light copy when that reads better.
  const lightCopy = servicesTheme.isDark || prefersLightText(gradient ? item.background : item.background_color, HOME_COLORS.text);
  const titleColor = lightCopy ? '#F9FAFB' : HOME_COLORS.text;
  const mutedColor = lightCopy ? '#E4E4E7' : '#475467';
  const hasBadge = price?.kind === 'price' && Boolean(price.discountLabel);

  const body = (
    <>
      {price?.kind === 'price' && price.discountLabel ? (
        <View style={offerStyles.badge}>
          <Text style={offerStyles.badgeText}>{price.discountLabel}</Text>
        </View>
      ) : null}

      <View style={offerStyles.topRow}>
        <View style={offerStyles.copy}>
          <Text style={[offerStyles.title, { color: titleColor }]} numberOfLines={2}>{item.title}</Text>
          {item.subtitle ? (
            <Text style={[offerStyles.subtitle, { color: mutedColor }]} numberOfLines={2}>{item.subtitle}</Text>
          ) : null}

          {price?.kind === 'price' ? (
            <View style={offerStyles.priceBlock}>
              <View style={offerStyles.priceRow}>
                {price.regular ? (
                  <Text style={[offerStyles.regular, { color: mutedColor }]}>{price.regular}</Text>
                ) : null}
                <View style={[offerStyles.pricePill, lightCopy && offerStyles.pricePillDark]}>
                  <Text
                    style={[offerStyles.payable, lightCopy ? offerStyles.payableDark : offerStyles.payableLight]}
                    accessibilityLabel={`Price ${price.payable}`}
                  >
                    {price.payable}
                  </Text>
                </View>
              </View>
              {price.rp ? <RpPriceTag rp={price.rp} mutedColor={mutedColor} /> : null}
              {price.earnCoins ? <EarnCoinsRow coins={price.earnCoins} /> : null}
            </View>
          ) : price?.kind === 'enquiry' ? (
            <Text style={[offerStyles.enquiry, { color: titleColor }]}>Price on enquiry</Text>
          ) : null}
          {price?.feeNotice ? (
            <Text style={[offerStyles.feeNotice, { color: mutedColor }]} numberOfLines={2}>{price.feeNotice}</Text>
          ) : null}
        </View>

        <View style={[offerStyles.artWrap, hasBadge && offerStyles.artBelowBadge]}>
          <CachedImage uri={item.image_url} style={offerStyles.art} resizeMode="contain" />
        </View>
      </View>

      <View style={[offerStyles.cta, { backgroundColor: accent }]}>
        <Text style={offerStyles.ctaText}>{ctaLabel}</Text>
      </View>

    </>
  );

  return (
    <ServiceCardPressable onPress={() => onOpen(item)} style={[offerStyles.outline, { borderColor: servicesTheme.colors.borderSoft }]}>
      {gradient ? (
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={offerStyles.card}>
          {body}
        </LinearGradient>
      ) : (
        <View style={[offerStyles.card, { backgroundColor: fill }]}>{body}</View>
      )}
    </ServiceCardPressable>
  );
});

type DynamicProps = { section: SectionOf<'service_offer_cards'> };

/** Compact two-column tile: image well, title, price, small CTA. */
const ServiceOfferTile = memo(function ServiceOfferTile({ item, onOpen, width, dragTriggerProps }: OfferCardProps & { width: number; dragTriggerProps?: ServiceGridDragTriggerProps }) {
  const servicesTheme = useServicesTheme();
  const accent = useHomeAccent();
  const price = item.pricing ? getServicePriceDisplay(item.pricing) : null;
  const isEnquiry = item.pricing ? item.pricing.enquiry_only : item.cta_label === 'Enquire Now';
  const ctaLabel = isEnquiry ? item.cta_label || 'Enquire' : item.cta_label || 'Book Now';
  const textColor = servicesTheme.isDark ? servicesTheme.colors.text : HOME_COLORS.text;
  const mutedColor = servicesTheme.isDark ? servicesTheme.colors.muted : HOME_COLORS.muted;
  const badge = price?.kind === 'price' ? price.discountLabel : null;

  return (
    <ServiceCardPressable
      onPress={() => onOpen(item)}
      onLongPress={dragTriggerProps?.onLongPress}
      onPressOut={dragTriggerProps?.onPressOut}
      delayLongPress={dragTriggerProps?.delayLongPress}
      pressRetentionOffset={TILE_PRESS_RETENTION}
      accessibilityLabel={price?.kind === 'price' ? `${item.title}, ${price.payable}` : item.title}
      style={[
        tileStyles.card,
        {
          width,
          backgroundColor: servicesTheme.colors.surface,
        },
        servicesTheme.isDark ? { borderColor: servicesTheme.colors.borderSoft } : tileStyles.cardLightBorder,
      ]}
    >
      <View style={[tileStyles.well, servicesTheme.isDark ? tileStyles.wellDark : tileStyles.wellLight]}>
        {badge ? (
          <View style={tileStyles.badge}><Text style={tileStyles.badgeText}>{badge}</Text></View>
        ) : null}
        <CachedImage uri={item.image_url} style={tileStyles.art} resizeMode="contain" />
      </View>
      <Text style={[tileStyles.title, { color: textColor }]} numberOfLines={2}>{item.title}</Text>
      {price?.kind === 'price' ? (
        <View style={tileStyles.priceRow}>
          <Text style={[tileStyles.price, { color: textColor }]} numberOfLines={1}>{price.payable}</Text>
          {price.regular ? <Text style={[tileStyles.regular, { color: mutedColor }]} numberOfLines={1}>{price.regular}</Text> : null}
        </View>
      ) : price?.kind === 'enquiry' ? (
        <Text style={[tileStyles.enquiry, { color: mutedColor }]} numberOfLines={1}>Price on enquiry</Text>
      ) : null}
      {price?.kind === 'price' && price.rp ? <RpPriceTag rp={price.rp} mutedColor={mutedColor} /> : null}
      {price?.kind === 'price' && price.earnCoins ? <EarnCoinsRow coins={price.earnCoins} /> : null}
      {price?.feeNotice ? <Text style={[tileStyles.fee, { color: mutedColor }]} numberOfLines={2}>{price.feeNotice}</Text> : null}
      <View style={[tileStyles.cta, { backgroundColor: accent }]}>
        <Text style={tileStyles.ctaText} numberOfLines={1}>{ctaLabel}</Text>
      </View>
    </ServiceCardPressable>
  );
});

export function ServiceOfferCardList({ items, sectionKey = 'most_booked' }: { items: HomeCardItem[]; sectionKey?: string }) {
  const { width } = useWindowDimensions();
  const { isDark } = useServicesTheme();
  const {
    insideDragHost,
    enableItemAutoScroll,
    itemOrderBySection,
    onReorderSectionItems,
    onItemDragActiveChange,
    getScrollY,
    getViewportHeight,
    getViewportTop,
    onRequestScrollBy,
  } = useServiceHomeOrder();
  const openDestination = useServiceHomeNavigation();
  const onOpen = useCallback((item: HomeCardItem) => openDestination(item.navigation, item.title, { displayed: item }), [openDestination]);
  const tileWidth = Math.floor((width - CONTAINER_PADDING * 2 - TILE_GAP) / 2);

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
      <DraggableServiceItemGrid
        items={orderedItems}
        getKey={(item) => item.key}
        columns={2}
        itemWidth={tileWidth}
        columnGap={TILE_GAP}
        rowGap={12}
        gridStyle={tileStyles.grid}
        isDark={isDark}
        onReorderItem={onReorderItem}
        onDragActiveChange={onItemDragActiveChange}
        getScrollY={enableItemAutoScroll ? getScrollY : undefined}
        getViewportHeight={enableItemAutoScroll ? getViewportHeight : undefined}
        getViewportTop={enableItemAutoScroll ? getViewportTop : undefined}
        onRequestScrollBy={enableItemAutoScroll ? onRequestScrollBy : undefined}
        renderItem={(item, _idx, dragTriggerProps) => (
          <ServiceOfferTile item={item} onOpen={onOpen} width={tileWidth} dragTriggerProps={dragTriggerProps} />
        )}
      />
    );
  }

  return (
    <View style={tileStyles.grid}>
      {orderedItems.map(item => (
        <ServiceOfferTile key={item.key} item={item} onOpen={onOpen} width={tileWidth} />
      ))}
    </View>
  );
}

const TILE_GAP = 12;

const tileStyles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: CONTAINER_PADDING, columnGap: TILE_GAP, rowGap: 12 },
  card: {
    borderRadius: 18, borderWidth: 1, padding: 10,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  cardLightBorder: { borderColor: 'transparent' },
  well: { height: 92, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  wellLight: { backgroundColor: '#F3F4F6' },
  wellDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  art: { width: 72, height: 72 },
  badge: { position: 'absolute', top: 6, left: 6, zIndex: 2, backgroundColor: HOME_COLORS.discount, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  title: { marginTop: 9, minHeight: 34, fontSize: 13, lineHeight: 17, fontFamily: 'Manrope', fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  price: { fontSize: 15, fontFamily: 'Manrope', fontWeight: '800', fontVariant: ['tabular-nums'] },
  regular: { fontSize: 11.5, textDecorationLine: 'line-through' },
  enquiry: { marginTop: 4, fontSize: 12, fontWeight: '600' },
  fee: { marginTop: 4, fontSize: 10.5, fontStyle: 'italic' },
  cta: { marginTop: 9, minHeight: 34, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  ctaText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
});

function DynamicMostBookedServices({ section }: DynamicProps) {
  const openDestination = useServiceHomeNavigation();
  const { insideDragHost } = useServiceHomeOrder();
  return (
    <View style={!insideDragHost ? offerStyles.section : undefined}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <ServiceOfferCardList items={section.items} sectionKey={section.section_key} />
    </View>
  );
}

export default function MostBookedServices({ section }: Partial<DynamicProps> = {}) {
  return section ? <DynamicMostBookedServices section={section} /> : <LegacyMostBookedServices />;
}

const offerStyles = StyleSheet.create({
  section: { marginTop: HOME_SECTION_GAP },
  list: { paddingHorizontal: CONTAINER_PADDING, gap: 14 },
  outline: { borderRadius: 15, borderWidth: 1 },
  // Grows with longer titles or extra price lines; never a fixed height that clips.
  card: {
    minHeight: 160,
    borderRadius: 14,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 14,
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 2,
    backgroundColor: HOME_COLORS.discount,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  topRow: { flexDirection: 'row', alignItems: 'flex-start' },
  copy: { flex: 1, paddingRight: 10 },
  title: { fontSize: 15, lineHeight: 20, fontWeight: '700', letterSpacing: -0.2 },
  subtitle: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  priceBlock: { marginTop: 10, gap: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  regular: { fontSize: 13.5, fontWeight: '500', textDecorationLine: 'line-through' },
  pricePill: {
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 3,
  },
  pricePillDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  payable: { fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  payableLight: { color: '#3D0F4F' },
  payableDark: { color: '#F9FAFB' },
  enquiry: { marginTop: 10, fontSize: 14, fontWeight: '700' },
  feeNotice: { fontSize: 11.5, marginTop: 6, fontStyle: 'italic' },
  // Illustration takes about a third of the card, never stretched.
  artWrap: { width: '32%', maxWidth: 96, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  artBelowBadge: { marginTop: 24 },
  art: { width: '100%', height: '100%' },
  cta: {
    marginTop: 12,
    minHeight: 40,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

/** No published layout: the legacy rows drawn as the same Figma offer cards. */
function LegacyMostBookedServices() {
  const { data, isLoading, error } = useServiceHome();
  const { colors } = useServicesTheme();
  const { insideDragHost } = useServiceHomeOrder();

  const section = useMemo(() => {
    if (!data?.data || !Array.isArray(data.data)) return null;
    return data.data.find(s => s.section_key === 'popular_services') ?? null;
  }, [data]);
  const items = useMemo(
    () => ((section?.items as ServiceItem[] | undefined) ?? []).map(legacyServiceToCardItem),
    [section],
  );

  if (isLoading) {
    return (
      <View style={[!insideDragHost && offerStyles.section, styles.loader]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (error || items.length === 0) return null;

  return (
    <View style={!insideDragHost ? offerStyles.section : undefined}>
      <HomeSectionHeader title={section?.title || 'Most Booked Services'} />
      <ServiceOfferCardList items={items} sectionKey="popular_services" />
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { minHeight: 120, justifyContent: 'center', alignItems: 'center' },
});