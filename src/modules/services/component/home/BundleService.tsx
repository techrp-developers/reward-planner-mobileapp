import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  useWindowDimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { HomeStackParamList } from '../../navigation/type';
import { useServiceBundles } from '../../hooks/useServiceBundles';
import { useServicesTheme } from '../../utils/useServicesTheme';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeBundleItem, SectionOf } from '../../types/ServiceHomeTypes';
import { discountPercentLabel, getBundlePriceDisplay } from '../../utils/servicePriceDisplay';
import { formatInr } from '../../utils/formatInr';
import HomeSectionHeader, { HOME_COLORS, HOME_GRID_GAP, HOME_PAGE_MARGIN, HOME_SECTION_GAP, useHomeAccent } from './HomeSectionHeader';
import { SERVICE_RADIUS, useThemeFor } from '../../theme/serviceTheme';
import { useServiceHomeOrder } from '../../context/ServiceHomeDragContext';
import { moveServiceArrayItem, orderSectionItemsByKey } from '../../utils/serviceHomeLayoutPrefs';
import { DraggableServiceCarousel } from './DraggableServiceCarousel';
import type { ServiceGridDragTriggerProps } from './DraggableServiceItemGrid';

const TILE_PRESS_RETENTION = { top: 22, bottom: 22, left: 22, right: 22 };

const fallbackImage = require('../../assete/service/PackBanner.png');


type BundleSectionProps = { section: SectionOf<'bundle_horizontal_cards'> };


const BundlePackCard = ({
  item,
  index,
  width,
  onOpen,
  dragTriggerProps,
}: {
  item: HomeBundleItem;
  index: number;
  width: number;
  onOpen: (item: HomeBundleItem) => void;
  dragTriggerProps?: ServiceGridDragTriggerProps;
}) => {
  const servicesTheme = useServicesTheme();
  const theme = useThemeFor({ key: 'bundles' });
  const accent = useHomeAccent();
  const price = getBundlePriceDisplay(item.pricing);
  const isDark = servicesTheme.isDark;
  const textColor = isDark ? servicesTheme.colors.text : HOME_COLORS.text;
  const mutedColor = isDark ? servicesTheme.colors.muted : HOME_COLORS.muted;
  const discount = item.pricing.is_offer && item.pricing.discount_percent !== null
    ? discountPercentLabel(item.pricing.discount_percent, item.pricing.from_price)
    : null;
  // Struck only when the backend sends a separate total that differs from the pack price.
  const individual = price?.kind === 'price' ? formatInr(item.pricing.individual_total ?? null) : null;
  const showIndividual = Boolean(individual) && price?.kind === 'price' && individual !== price.amount;
  const services = item.services ?? [];
  const count = item.service_count ?? (services.length || null);
  const ctaLabel = item.cta_label || (price?.kind === 'enquiry' ? 'Enquire Now' : 'View Package');

  const body = (
    <>
      <View style={dynamicStyles.top}>
        <View style={[dynamicStyles.artWell, isDark ? dynamicStyles.artWellDark : dynamicStyles.artWellLight]}>
          <CachedImage uri={item.image_url} fallbackSource={fallbackImage} style={dynamicStyles.art} resizeMode="contain" />
        </View>
        <View style={dynamicStyles.copy}>
          {item.label ? (
            <Text style={[dynamicStyles.label, { color: theme.accentText }]} numberOfLines={1}>{item.label.toUpperCase()}</Text>
          ) : null}
          <Text style={[dynamicStyles.title, { color: textColor }]} numberOfLines={2}>{item.title}</Text>
          {count ? (
            <Text style={[dynamicStyles.count, { color: mutedColor }]}>{`${count} service${count === 1 ? '' : 's'} included`}</Text>
          ) : item.subtitle ? (
            <Text style={[dynamicStyles.count, { color: mutedColor }]} numberOfLines={2}>{item.subtitle}</Text>
          ) : null}
        </View>
      </View>

      <View style={[dynamicStyles.divider, isDark ? dynamicStyles.dividerDark : dynamicStyles.dividerLight]} />
      <View style={dynamicStyles.footer}>
        <View style={dynamicStyles.priceCol}>
          {price?.kind === 'price' ? (
            <>
              <View style={dynamicStyles.priceRow}>
                {showIndividual ? <Text style={[dynamicStyles.individual, { color: mutedColor }]}>{individual}</Text> : null}
                {discount ? (
                  <View style={dynamicStyles.badge}><Text style={dynamicStyles.badgeText}>{`${discount}% OFF`}</Text></View>
                ) : null}
              </View>
              <Text style={[dynamicStyles.price, { color: textColor }]} numberOfLines={1}>
                {price.prefix ? <Text style={dynamicStyles.pricePrefix}>{price.prefix}</Text> : null}
                {price.amount}
              </Text>
              {price.basisNote ? (
                <Text style={[dynamicStyles.basis, { color: mutedColor }]} numberOfLines={1}>{price.basisNote}</Text>
              ) : null}
            </>
          ) : price?.kind === 'enquiry' ? (
            <Text style={[dynamicStyles.enquiry, { color: textColor }]}>Price on enquiry</Text>
          ) : null}
        </View>
        <View style={[dynamicStyles.cta, { backgroundColor: accent }]}>
          <Text style={dynamicStyles.ctaText} numberOfLines={1}>{ctaLabel}</Text>
        </View>
      </View>
    </>
  );

  // Ecommerce-style: clean white card in light mode (no pastel), tinted surface in dark mode.
  const flat = isDark ? (index % 2 ? theme.backgroundAlt : theme.background) : '#FFFFFF';
  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => onOpen(item)}
      onLongPress={dragTriggerProps?.onLongPress}
      onPressOut={dragTriggerProps?.onPressOut}
      delayLongPress={dragTriggerProps?.delayLongPress}
      pressRetentionOffset={TILE_PRESS_RETENTION}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}${count ? `, ${count} services` : ''}${price?.kind === 'price' ? `, ${price.prefix}${price.amount}` : ''}`}
      style={[dynamicStyles.cardOuter, { width }]}
    >
      <View style={[dynamicStyles.card, { backgroundColor: flat }]}>{body}</View>
    </TouchableOpacity>
  );
};

/** Figma 05: horizontal pastel pack cards; the next card peeks in. */
function DynamicBundleService({ section }: BundleSectionProps) {
  const { width } = useWindowDimensions();
  const { isDark } = useServicesTheme();
  const { insideDragHost, itemOrderBySection, onReorderSectionItems, onItemDragActiveChange } = useServiceHomeOrder();
  const openDestination = useServiceHomeNavigation();
  const cardWidth = Math.round(Math.min(width * 0.76, 310));
  const onOpen = useCallback((item: HomeBundleItem) => openDestination(item.navigation, item.title), [openDestination]);

  const orderedItems = useMemo(
    () => orderSectionItemsByKey(section.items, (item) => item.key, itemOrderBySection[section.section_key]),
    [section.items, itemOrderBySection, section.section_key],
  );
  const onReorderItem = useCallback((fromIndex: number, toIndex: number) => {
    const next = moveServiceArrayItem(orderedItems, fromIndex, toIndex);
    onReorderSectionItems(section.section_key, next.map((item) => item.key));
  }, [orderedItems, onReorderSectionItems, section.section_key]);

  return (
    <View style={!insideDragHost ? dynamicStyles.section : undefined}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      {insideDragHost ? (
        <DraggableServiceCarousel
          items={orderedItems}
          getKey={(item) => item.key}
          cardWidth={cardWidth}
          gap={HOME_GRID_GAP}
          paddingHorizontal={HOME_PAGE_MARGIN}
          isDark={isDark}
          onReorderItem={onReorderItem}
          onDragActiveChange={onItemDragActiveChange}
          renderItem={(item, index, dragTriggerProps) => (
            <BundlePackCard item={item} index={index} width={cardWidth} onOpen={onOpen} dragTriggerProps={dragTriggerProps} />
          )}
        />
      ) : (
        <FlatList
          horizontal
          data={orderedItems}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={dynamicStyles.list}
          decelerationRate="fast"
          snapToInterval={cardWidth + HOME_GRID_GAP}
          snapToAlignment="start"
          renderItem={({ item, index }) => (
            <BundlePackCard item={item} index={index} width={cardWidth} onOpen={onOpen} />
          )}
        />
      )}
    </View>
  );
}

export default function BundleService({ section }: Partial<BundleSectionProps> = {}) {
  return section ? <DynamicBundleService section={section} /> : <LegacyBundleService />;
}

const dynamicStyles = StyleSheet.create({
  section: { marginTop: HOME_SECTION_GAP },
  list: { paddingHorizontal: HOME_PAGE_MARGIN, gap: HOME_GRID_GAP },
  cardOuter: {
    borderRadius: 20, marginVertical: 4,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
  },
  card: { flex: 1, minHeight: 172, borderRadius: 20, padding: 16, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  artWell: { width: 104, height: 104, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  artWellLight: { backgroundColor: '#F3F4F6' },
  artWellDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  copy: { flex: 1 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8, marginBottom: 3 },
  title: { fontSize: 16, lineHeight: 21, fontFamily: 'Manrope', fontWeight: '700' },
  count: { fontSize: 12.5, lineHeight: 17, marginTop: 3 },
  art: { width: 88, height: 88 },
  divider: { height: StyleSheet.hairlineWidth, marginTop: 14 },
  dividerLight: { backgroundColor: '#EEF0F3' },
  dividerDark: { backgroundColor: 'rgba(255,255,255,0.1)' },
  footer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 12, gap: 8 },
  priceCol: { flex: 1 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  individual: { fontSize: 12.5, textDecorationLine: 'line-through' },
  badge: { backgroundColor: HOME_COLORS.discount, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1 },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  price: { fontSize: 19, fontFamily: 'Manrope', fontWeight: '800', fontVariant: ['tabular-nums'] },
  pricePrefix: { fontSize: 12.5, fontWeight: '600' },
  basis: { fontSize: 11, marginTop: 1 },
  enquiry: { fontSize: 14, fontWeight: '700' },
  cta: { minHeight: 38, borderRadius: 22, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', maxWidth: '52%' },
  ctaText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
});

const PACK_TYPE_MAP: { [key: number]: 'home' | 'married' | 'job' } = {
  1: 'home',
  2: 'married',
  3: 'job',
};

type NavProp = NativeStackNavigationProp<HomeStackParamList>;

type BundleCardProps = {
  title: string;
  description: string;
  price: string;
  oldPrice: string;
  imageUrl?: string;
  onPress: () => void;
  servicesTheme: ReturnType<typeof useServicesTheme>;
};

const parseBundleServices = (description: string) =>
  String(description || '')
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);

const formatBundlePrice = (value: string | number) => {
  const amount = Number(String(value || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return '';

  return amount.toLocaleString('en-IN', {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  });
};

/**
 * Compact package card on the bundles theme: name, included-service count and
 * chips, backend bundle price (struck original only when the backend sends a
 * higher one), View Package, and the bundle artwork on the right.
 */
function BundleCard({
  title,
  description,
  price,
  oldPrice,
  imageUrl,
  onPress,
  servicesTheme,
  width,
  dragTriggerProps,
}: BundleCardProps & { width: number; dragTriggerProps?: ServiceGridDragTriggerProps }) {
  const [imgError, setImgError] = useState(false);
  const theme = useThemeFor({ key: 'bundles' });
  const services = useMemo(() => parseBundleServices(description), [description]);
  const displayPrice = formatBundlePrice(price);
  const displayOldPrice = formatBundlePrice(oldPrice);
  const showOld = Boolean(displayOldPrice) && Number(String(oldPrice).replace(/[^0-9.]/g, '')) > Number(String(price).replace(/[^0-9.]/g, ''));

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      onLongPress={dragTriggerProps?.onLongPress}
      onPressOut={dragTriggerProps?.onPressOut}
      delayLongPress={dragTriggerProps?.delayLongPress}
      pressRetentionOffset={TILE_PRESS_RETENTION}
      accessibilityRole="button"
      accessibilityLabel={`${title}${services.length ? `, ${services.length} services` : ''}${displayPrice ? `, \u20B9${displayPrice}` : ''}`}
      style={[styles.cardOuter, { width }]}
    >
      <View
        style={[
          styles.card,
          servicesTheme.isDark
            ? { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.borderSoft }
            : styles.cardLight,
        ]}
      >
        <View style={styles.cardTop}>
          <View style={styles.textContainer}>
            <Text style={[styles.cardTitle, { color: servicesTheme.colors.textStrong }]} numberOfLines={2}>
              {title}
            </Text>
            {services.length ? (
              <Text style={[styles.cardDesc, { color: theme.accentText }]}>
                {services.length} service{services.length === 1 ? '' : 's'} included
              </Text>
            ) : null}
          </View>
          <View style={[styles.imageContainer, servicesTheme.isDark ? { backgroundColor: theme.iconBg } : styles.imageContainerLight]}>
            <Image
              source={!imgError && imageUrl ? { uri: imageUrl } : fallbackImage}
              style={styles.bundleImage}
              resizeMode="contain"
              onError={(event) => {
                __DEV__ && console.log('BundleCard image error:', event.nativeEvent.error, 'url:', imageUrl);
                setImgError(true);
              }}
            />
          </View>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.priceRow}>
            {!!displayPrice && (
              <Text style={[styles.bundlePrice, { color: servicesTheme.colors.text }]}>
                {'\u20B9'}{displayPrice}
              </Text>
            )}
            {showOld && (
              <Text style={[styles.bundleOldPrice, { color: servicesTheme.colors.subtle }]}>
                {'\u20B9'}{displayOldPrice}
              </Text>
            )}
          </View>
          <View style={[styles.cta, { backgroundColor: theme.button }]}>
            <Text style={[styles.ctaText, { color: theme.buttonText }]}>View Package</Text>
            <MaterialIcons name="arrow-forward" size={14} color={theme.buttonText} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function LegacyBundleService() {
  const navigation = useNavigation<NavProp>();
  const servicesTheme = useServicesTheme();
  const { width } = useWindowDimensions();
  const { insideDragHost, itemOrderBySection, onReorderSectionItems, onItemDragActiveChange } = useServiceHomeOrder();
  const { data, isLoading } = useServiceBundles();
  const orderedData = useMemo(
    () => orderSectionItemsByKey(data ?? [], (item) => String(item.id), itemOrderBySection.bundles),
    [data, itemOrderBySection.bundles],
  );
  const single = orderedData.length <= 1;
  // One bundle fills the row; several scroll sideways with the next one peeking in.
  const cardWidth = single ? width - HOME_PAGE_MARGIN * 2 : Math.round(Math.min(width * 0.82, 340));
  const onReorderItem = useCallback((fromIndex: number, toIndex: number) => {
    const next = moveServiceArrayItem(orderedData, fromIndex, toIndex);
    onReorderSectionItems('bundles', next.map((item) => String(item.id)));
  }, [orderedData, onReorderSectionItems]);

  if (isLoading) {
    return (
      <View style={!insideDragHost ? styles.container : undefined}>
        <HomeSectionHeader title="Bundle Services" />
        <ActivityIndicator size="small" color={servicesTheme.colors.primary} style={styles.loader} />
      </View>
    );
  }

  if (orderedData.length === 0) return null;

  return (
    <View style={!insideDragHost ? styles.container : undefined}>
      <HomeSectionHeader title="Bundle Services" />

      {insideDragHost ? (
        <DraggableServiceCarousel
          items={orderedData}
          getKey={(item) => String(item.id)}
          cardWidth={cardWidth}
          gap={HOME_GRID_GAP}
          paddingHorizontal={HOME_PAGE_MARGIN}
          isDark={servicesTheme.isDark}
          onReorderItem={onReorderItem}
          onDragActiveChange={onItemDragActiveChange}
          renderItem={(item, _idx, dragTriggerProps) => (
            <BundleCard
              title={item.name}
              description={item.description}
              price={item.bundle_price}
              oldPrice={item.original_price}
              imageUrl={item.banner_image || undefined}
              servicesTheme={servicesTheme}
              width={cardWidth}
              dragTriggerProps={dragTriggerProps}
              onPress={() =>
                navigation.navigate('PackScreen', {
                  packType: PACK_TYPE_MAP[item.id] ?? 'home',
                  bundleId: item.id,
                  title: item.name,
                })
              }
            />
          )}
        />
      ) : (
        <ScrollView
          horizontal
          scrollEnabled={!single}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + HOME_GRID_GAP}
          snapToAlignment="start"
          contentContainerStyle={styles.legacyList}
        >
          {orderedData.map((item) => (
            <BundleCard
              key={item.id}
              title={item.name}
              description={item.description}
              price={item.bundle_price}
              oldPrice={item.original_price}
              imageUrl={item.banner_image || undefined}
              servicesTheme={servicesTheme}
              width={cardWidth}
              onPress={() =>
                navigation.navigate('PackScreen', {
                  packType: PACK_TYPE_MAP[item.id] ?? 'home',
                  bundleId: item.id,
                  title: item.name,
                })
              }
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: HOME_SECTION_GAP,
  },
  mainHeading: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 10,
    paddingHorizontal: HOME_PAGE_MARGIN,
  },
  legacyList: {
    paddingHorizontal: HOME_PAGE_MARGIN,
    gap: HOME_GRID_GAP,
  },
  cardOuter: {
    borderRadius: 20,
    marginVertical: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: 'transparent',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: 6,
    flexShrink: 1,
  },
  bundlePrice: {
    fontSize: 19,
    fontWeight: '700',
  },
  bundleOldPrice: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  cta: {
    minHeight: 36,
    borderRadius: SERVICE_RADIUS.button,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ctaText: {
    fontSize: 13,
    fontWeight: '700',
  },
  imageContainer: {
    width: 104,
    height: 104,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageContainerLight: {
    backgroundColor: '#F3F4F6',
  },
  bundleImage: {
    width: 88,
    height: 88,
  },
  loader: {
    marginVertical: 20,
  },
});
