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
import HomeSectionHeader, { useHomeAccent } from './HomeSectionHeader';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';

import { HomeStackParamList, ServiceItem } from '../../navigation/type';
import { useServiceHome } from '../../hooks/useServiceHome';
import ServiceGridCard from '../constant/ServiceGridCard';

const CONTAINER_PADDING = 16;
const GRID_COLUMNS = 3;
const GRID_GAP = 12;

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
  section: { marginTop: 28 },
  list: { paddingHorizontal: CONTAINER_PADDING, gap: 16 },
  outline: { borderRadius: 19 },
  card: {
    borderRadius: 18,
    paddingTop: 13,
    paddingHorizontal: 12,
    paddingBottom: 11,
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
  title: { fontSize: 18, lineHeight: 22, fontWeight: '800' },
  subtitle: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  priceBlock: { marginTop: 7 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  regular: { fontSize: 15, fontWeight: '500', textDecorationLine: 'line-through' },
  pricePill: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pricePillDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  payable: { fontSize: 18, fontWeight: '800' },
  payableLight: { color: '#3D0F4F' },
  payableDark: { color: '#F9FAFB' },
  note: { fontSize: 11.5, marginTop: 6 },
  feeNotice: { fontSize: 11.5, marginTop: 6, fontStyle: 'italic' },
  artWrap: { width: '33%', aspectRatio: 1, marginTop: 12, alignItems: 'center', justifyContent: 'center' },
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

  const services = useMemo((): ServiceItem[] => {
    if (!data?.data || !Array.isArray(data.data)) return [];

    const section = data.data.find(
      s => s.section_key === 'popular_services',
    );

    return (section?.items as ServiceItem[]) ?? [];
  }, [data]);

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#080B26', '#171F59', '#3545A3']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.container, styles.loaderContainer]}
      >
        <Text style={styles.title}>Most Booked Services</Text>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </LinearGradient>
    );
  }

  if (error || services.length === 0) {
    return null;
  }

  return (
    <LinearGradient
      colors={['#080B26', '#171F59', '#3545A3']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Most Booked Services</Text>
          <Text style={styles.subtitle}>Trusted by thousands of customers</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Trending</Text>
        </View>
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

      <View style={styles.dotContainer}>
        {services.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              activeIdx === index && styles.activeDot,
            ]}
          />
        ))}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
    paddingTop: 22,
    paddingBottom: 20,
    overflow: 'hidden',
    shadowColor: '#080B26',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: CONTAINER_PADDING,
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'left',
  },
  subtitle: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: 4,
    fontWeight: '500',
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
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
    paddingBottom: 30,
  },
  dotContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  activeDot: {
    width: 16,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
});
