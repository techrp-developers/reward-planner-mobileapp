import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import CachedImage from '../../../common/components/CachedImage';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeServiceItem, SectionOf } from '../../types/ServiceHomeTypes';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { RpPriceTag } from '../common/ServicePriceDisplay';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { prefersLightText } from '../../utils/colorContrast';
import { useServicesTheme } from '../../utils/useServicesTheme';
import HomeSectionHeader, { HOME_SECTION_GAP, useHomeAccent } from './HomeSectionHeader';
import { useCategoryTheme } from '../../theme/serviceTheme';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';

import { HomeStackParamList, ServiceItem } from '../../navigation/type';
import { useServiceHome } from '../../hooks/useServiceHome';
import ServiceGridCard from '../constant/ServiceGridCard';

const CONTAINER_PADDING = 16;
const GRID_COLUMNS = 3;
const GRID_GAP = 10;

const CardSeparator = () => <View style={styles.cardGap} />;

/** Figma card backgrounds (light cyan, light peach, …), cycled when none is configured. */
const OFFER_CARD_PALETTE = ['#DDF4FB', '#FDE7D3', '#EDE5FD', '#E3F6E8', '#FDE3EC'];
const OFFER_CARD_PALETTE_DARK = ['#1F3640', '#3D3024', '#2E2840', '#22362A', '#3A2630'];
const CUTOUT_SIZE = 22;

type OfferCardProps = {
  item: HomeServiceItem;
  index: number;
  /** Colour behind the card, used for the ticket cutouts. */
  pageColor: string;
  onOpen: (item: HomeServiceItem) => void;
};

/** Figma 04 coupon card: copy and price left, artwork right, full-width CTA. */
export const ServiceOfferCard = memo(function ServiceOfferCard({ item, index, pageColor, onOpen }: OfferCardProps) {
  const servicesTheme = useServicesTheme();
  const accent = useHomeAccent();
  const price = getServicePriceDisplay(item.pricing);
  const isEnquiry = item.pricing.enquiry_only;
  const palette = servicesTheme.isDark ? OFFER_CARD_PALETTE_DARK : OFFER_CARD_PALETTE;
  const fill = (!servicesTheme.isDark && item.background_color) || palette[index % palette.length];
  const gradient = !servicesTheme.isDark && item.background ? [item.background.from, item.background.to] : null;
  const ctaLabel = isEnquiry ? item.cta_label || 'Enquire Now' : item.cta_label || 'Book Now';
  // Manager-chosen colours can be dark; switch to light copy when that reads better.
  const lightCopy = servicesTheme.isDark || prefersLightText(gradient ? item.background : item.background_color, '#14123B');
  const titleColor = lightCopy ? '#F9FAFB' : '#14123B';
  const mutedColor = lightCopy ? '#E4E4E7' : '#4B5563';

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
            </View>
          ) : null}
          {price?.feeNotice ? (
            <Text style={[offerStyles.feeNotice, { color: mutedColor }]} numberOfLines={2}>{price.feeNotice}</Text>
          ) : null}
        </View>

        <View style={offerStyles.artWrap}>
          <CachedImage uri={item.image_url} style={offerStyles.art} resizeMode="contain" />
        </View>
      </View>

      <View style={[offerStyles.cta, { backgroundColor: accent }]}>
        <Text style={offerStyles.ctaText}>{ctaLabel}</Text>
        <MaterialIcons name="arrow-forward" size={17} color="#FFFFFF" />
      </View>

      <View pointerEvents="none" style={[offerStyles.cutout, offerStyles.cutoutLeft, { backgroundColor: pageColor }]} />
      <View pointerEvents="none" style={[offerStyles.cutout, offerStyles.cutoutRight, { backgroundColor: pageColor }]} />
    </>
  );

  return (
    <ServiceCardPressable onPress={() => onOpen(item)} style={offerStyles.outline}>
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

export function ServiceOfferCardList({ items }: { items: HomeServiceItem[] }) {
  const { colors } = useServicesTheme();
  const openDestination = useServiceHomeNavigation();
  const onOpen = useCallback((item: HomeServiceItem) => openDestination(item.navigation, item.title, { displayed: item }), [openDestination]);
  return (
    <View style={offerStyles.list}>
      {items.map((item, index) => (
        <ServiceOfferCard key={item.key} item={item} index={index} pageColor={colors.surface} onOpen={onOpen} />
      ))}
    </View>
  );
}

function DynamicMostBookedServices({ section }: DynamicProps) {
  const openDestination = useServiceHomeNavigation();
  return (
    <View style={offerStyles.section}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <ServiceOfferCardList items={section.items} />
    </View>
  );
}

export default function MostBookedServices({ section }: Partial<DynamicProps> = {}) {
  return section ? <DynamicMostBookedServices section={section} /> : <LegacyMostBookedServices />;
}

const offerStyles = StyleSheet.create({
  section: { marginTop: HOME_SECTION_GAP },
  list: { paddingHorizontal: CONTAINER_PADDING, gap: 10 },
  outline: { borderRadius: 17 },
  card: {
    borderRadius: 16,
    paddingTop: 11,
    paddingHorizontal: 12,
    paddingBottom: 10,
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    backgroundColor: '#F0263C',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  topRow: { flexDirection: 'row', alignItems: 'flex-start' },
  copy: { flex: 1, paddingRight: 8 },
  title: { fontSize: 16, lineHeight: 20, fontWeight: '800' },
  subtitle: { fontSize: 12.5, lineHeight: 17, marginTop: 3 },
  priceBlock: { marginTop: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  regular: { fontSize: 15, fontWeight: '500', textDecorationLine: 'line-through' },
  pricePill: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pricePillDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  payable: { fontSize: 17, fontWeight: '800' },
  payableLight: { color: '#3D0F4F' },
  payableDark: { color: '#F9FAFB' },
  note: { fontSize: 11.5, marginTop: 6 },
  feeNotice: { fontSize: 11.5, marginTop: 6, fontStyle: 'italic' },
  artWrap: { width: '28%', maxWidth: 104, aspectRatio: 1, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  art: { width: '100%', height: '100%' },
  cta: {
    marginTop: 7,
    minHeight: 40,
    borderRadius: 9,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', flexShrink: 1 },
  cutout: {
    position: 'absolute',
    top: '42%',
    width: CUTOUT_SIZE,
    height: CUTOUT_SIZE,
    borderRadius: CUTOUT_SIZE / 2,
  },
  cutoutLeft: { left: -CUTOUT_SIZE / 2 },
  cutoutRight: { right: -CUTOUT_SIZE / 2 },
});

function LegacyMostBookedServices() {
  const navigation = useNavigation<NavigationProp<HomeStackParamList>>();
  const { data, isLoading, error } = useServiceHome();
  const { width } = useWindowDimensions();
  const [activeIdx, setActiveIdx] = useState(0);
  const cardWidth = Math.floor(
    (width - CONTAINER_PADDING * 2 - GRID_GAP * (GRID_COLUMNS - 1)) /
    GRID_COLUMNS,
  );

  const viewConfigPairs = useRef([
    {
      viewabilityConfig: {
        viewAreaCoveragePercentThreshold: 60,
        minimumViewTime: 30,
      },
      onViewableItemsChanged: ({ viewableItems }: any) => {
        const idx = viewableItems?.[0]?.index;
        if (idx != null) setActiveIdx(idx);
      },
    },
  ]);

  const { colors } = useServicesTheme();
  const theme = useCategoryTheme();

  const section = useMemo(() => {
    if (!data?.data || !Array.isArray(data.data)) return null;
    return data.data.find(s => s.section_key === 'popular_services') ?? null;
  }, [data]);
  const services = (section?.items as ServiceItem[] | undefined) ?? [];
  const title = section?.title || 'Most Booked Services';

  if (isLoading) {
    return (
      <LinearGradient
        colors={theme.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.container, styles.loaderContainer]}
      >
        <ActivityIndicator size="small" color={theme.primary} />
      </LinearGradient>
    );
  }

  if (error || services.length === 0) {
    return null;
  }

  return (
    <LinearGradient
      colors={theme.headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{title}</Text>
      </View>

      <FlatList
        horizontal
        data={services}
        keyExtractor={item => `${item.service_id}-${item.variant_id}`}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={CardSeparator}
        decelerationRate="fast"
        disableIntervalMomentum={true}
        viewabilityConfigCallbackPairs={viewConfigPairs.current}
        renderItem={({ item }) => {
          const imageSource =
            item.variant_image
              ? { uri: item.variant_image }
              : item.service_image
                ? { uri: item.service_image }
                : item.image
                  ? { uri: item.image }
                  : null;

          return (
            <ServiceGridCard
              item={item}
              image={imageSource}
              cardWidth={cardWidth}
              onPress={() =>
                navigation.navigate('ServiceDescription', {
                  serviceId: item.service_id,
                  variantId: item.variant_id || undefined,
                  title: item.name,
                })
              }
            />
          );
        }}
      />

      {services.length > 3 ? (
        <View style={styles.dotContainer}>
          {services.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                activeIdx === index && [styles.activeDot, { backgroundColor: theme.primary }],
              ]}
            />
          ))}
        </View>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  // Soft themed band (was a heavy navy block with a large shadow).
  container: {
    marginTop: HOME_SECTION_GAP,
    paddingTop: 12,
    paddingBottom: 14,
    overflow: 'hidden',
  },
  headerRow: {
    paddingHorizontal: CONTAINER_PADDING,
    marginBottom: 10,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  listContent: {
    paddingLeft: CONTAINER_PADDING,
    paddingRight: 6,
  },
  cardGap: {
    width: GRID_GAP,
  },
  loaderContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 120,
  },
  dotContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#D9D9DE',
  },
  activeDot: {
    width: 16,
  },
});
