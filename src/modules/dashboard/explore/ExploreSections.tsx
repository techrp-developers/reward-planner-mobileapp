import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type GestureResponderEvent,
  type ImageSourcePropType,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { fs, rs } from '../../../utils/responsive';
import PromotionalBanner from '../../ecommerce/components/home/PromotionalBanner';
import type { CmsZoneEntry } from '../../common/cms/cmsContentApi';
import type { ExploreBanner } from './explorePlacements';
import type { SectionDragTriggerProps } from './DraggableSectionList';
import {
  EditableTileRow,
  type TileDragTriggerProps,
} from './EditableTileRow';
import type { ExploreSectionId } from './exploreLayoutPrefs';

const tileColors = (isDark: boolean) =>
  isDark ? ['#292929', '#1B1B1B'] : ['#FAFAFA', '#EFEFEF'];

const HERO_BANNER_PNG = require('./assets/hero_banner.png');
const SVC_MUTUAL_FUND_PNG = require('./assets/svc_mutual_fund.png');
const SVC_GOVT_DOC_PNG = require('./assets/svc_govt_doc.png');
const SVC_INSURANCE_PNG = require('./assets/svc_insurance.png');
const SVC_TAX_FILING_PNG = require('./assets/svc_tax_filing.png');
const ESS_LAUNDRY_PNG = require('./assets/ess_laundry.png');
const ESS_SALOON_PNG = require('./assets/ess_saloon.png');
const ESS_HOUSE_CLEANING_PNG = require('./assets/ess_house_cleaning.png');
const ESS_CLEANING_RESTORATION_PNG = require('./assets/ess_cleaning_restoration.png');
const PRODUCT_BEAUTY_PNG = require('./assets/product_beauty.png');
const PRODUCT_FASHION_PNG = require('./assets/product_fashion.png');
const PRODUCT_APPLIANCES_PNG = require('./assets/product_appliances.png');
const PRODUCT_ELECTRONICS_PNG = require('./assets/product_electronics.png');
const HEALTH_LABS_PNG = require('./assets/health_labs.png');
const HEALTH_GYM_PNG = require('./assets/health_gym.png');
const HEALTH_CONSULTANCY_PNG = require('./assets/health_consultancy.png');
const HEALTH_WELLNESS_PNG = require('./assets/health_wellness.png');
const TRAVEL_BUS_PNG = require('./assets/travel_bus.png');
const TRAVEL_TURF_PNG = require('./assets/travel_turf.png');

export const HORIZONTAL_PADDING = rs(16);
export const FOUR_COL_GAP = rs(10);
export const TWO_COL_GAP = rs(12);

export type ExploreRowDragConfig = {
  sectionId: ExploreSectionId;
  onMoveTile?: (
    sectionId: ExploreSectionId,
    fromIndex: number,
    toIndex: number,
  ) => void;
  onDragActiveChange?: (dragging: boolean) => void;
};

// Matches standard app typography across Dashboard, Ecommerce, and Services
const APP_BOLD_LABEL: TextStyle = {
  fontWeight: '700',
  letterSpacing: -0.15,
  ...Platform.select({
    android: { includeFontPadding: false },
  }),
};

export type ServiceTileId =
  | 'mutual_fund'
  | 'govt_doc'
  | 'insurance'
  | 'tax_filing'
  | 'laundry'
  | 'saloon'
  | 'house_cleaning'
  | 'cleaning_restoration';

export type ProductTileId =
  | 'beauty'
  | 'electronics'
  | 'fashion'
  | 'home_appliances';

export type HealthTileId = 'labs' | 'gym' | 'consultancy' | 'wellness';

export type TravelTileId = 'bus_booking' | 'turf_booking';

export type TileDef<T extends string> = {
  id: T;
  label: string;
  searchLabel: string;
  singleLine?: boolean;
};

export const DISCOVER_SERVICES_TILES: readonly TileDef<ServiceTileId>[] = [
  { id: 'mutual_fund', label: 'Mutual\nFund', searchLabel: 'Mutual Fund' },
  { id: 'govt_doc', label: 'Govt Doc', searchLabel: 'Govt Doc', singleLine: true },
  { id: 'insurance', label: 'Insurance', searchLabel: 'Insurance', singleLine: true },
  { id: 'tax_filing', label: 'Tax Filing', searchLabel: 'Tax Filing', singleLine: true },
];

export const ESSENTIALS_TILES: readonly TileDef<ServiceTileId>[] = [
  { id: 'cleaning_restoration', label: 'Cleaning &\nRestoration', searchLabel: 'Cleaning & Restoration' },
  { id: 'laundry', label: 'Laundry', searchLabel: 'Laundry', singleLine: true },
  { id: 'saloon', label: 'Salon', searchLabel: 'Saloon', singleLine: true },
  { id: 'house_cleaning', label: 'House\nCleaning', searchLabel: 'House Cleaning' },
];

export const DISCOVER_PRODUCTS_TILES: readonly TileDef<ProductTileId>[] = [
  { id: 'beauty', label: 'Beauty', searchLabel: 'Beauty', singleLine: true },
  { id: 'electronics', label: 'Electronics', searchLabel: 'Electronics', singleLine: true },
  { id: 'fashion', label: 'Fashion', searchLabel: 'Fashion', singleLine: true },
  { id: 'home_appliances', label: 'Home\nAppliances', searchLabel: 'Home Appliances' },
];

export const DISCOVER_HEALTH_TILES: readonly TileDef<HealthTileId>[] = [
  { id: 'labs', label: 'Labs', searchLabel: 'Labs', singleLine: true },
  { id: 'wellness', label: 'Wellness', searchLabel: 'Wellness', singleLine: true },
  { id: 'gym', label: 'Gym', searchLabel: 'Gym', singleLine: true },
  { id: 'consultancy', label: 'Consultancy', searchLabel: 'Consultancy', singleLine: true },
];

export const TRAVEL_PLAY_TILES: readonly TileDef<TravelTileId>[] = [
  { id: 'bus_booking', label: 'Bus Booking', searchLabel: 'Bus Booking' },
  { id: 'turf_booking', label: 'Turf Booking', searchLabel: 'Turf Booking' },
];

type CardSpec = {
  baseW: number;
  baseH: number;
  radius: number;
  image: ImageSourcePropType;
  box: { x: number; y: number; w: number; h: number };
  img: { l: number; t: number; w: number; h: number };
};

const SERVICE_CARD_SPECS: Record<ServiceTileId, CardSpec> = {
  mutual_fund: {
    baseW: 95,
    baseH: 64,
    radius: 10,
    image: SVC_MUTUAL_FUND_PNG,
    box: { x: 19, y: 9, w: 56, h: 48 },
    img: { l: 0, t: -0.18, w: 56, h: 48.36 },
  },
  govt_doc: {
    baseW: 95,
    baseH: 64,
    radius: 10,
    image: SVC_GOVT_DOC_PNG,
    box: { x: 12, y: 6, w: 69, h: 52 },
    img: { l: -0.07, t: 0, w: 69.14, h: 52 },
  },
  insurance: {
    baseW: 95,
    baseH: 64,
    radius: 10,
    image: SVC_INSURANCE_PNG,
    box: { x: 12, y: 6, w: 70, h: 49 },
    img: { l: 0, t: -0.13, w: 70, h: 49.26 },
  },
  tax_filing: {
    baseW: 95,
    baseH: 64,
    radius: 10,
    image: SVC_TAX_FILING_PNG,
    box: { x: 12, y: 6, w: 62, h: 51 },
    img: { l: 0, t: -0.06, w: 62, h: 51.11 },
  },
  laundry: {
    baseW: 91.85,
    baseH: 101.52,
    radius: 9.67,
    image: ESS_LAUNDRY_PNG,
    box: { x: 13.54, y: 27.07, w: 63.81, h: 55.11 },
    img: { l: 0, t: -1.61, w: 63.81, h: 58.32 },
  },
  saloon: {
    baseW: 91.85,
    baseH: 101.52,
    radius: 9.67,
    image: ESS_SALOON_PNG,
    box: { x: 11.6, y: 33.84, w: 67.5, h: 47.5 },
    img: { l: 0, t: -7.09, w: 67.5, h: 61.69 },
  },
  house_cleaning: {
    baseW: 91.85,
    baseH: 101.52,
    radius: 9.67,
    image: ESS_HOUSE_CLEANING_PNG,
    box: { x: 11.6, y: 32.87, w: 64.52, h: 48.53 },
    img: { l: 0, t: -5.22, w: 64.52, h: 58.97 },
  },
  cleaning_restoration: {
    baseW: 91.85,
    baseH: 101.52,
    radius: 9.67,
    image: ESS_CLEANING_RESTORATION_PNG,
    box: { x: 8, y: 13, w: 76, h: 76 },
    img: { l: 0, t: 0, w: 76, h: 76 },
  },
};

type ProductSpec = {
  image: ImageSourcePropType;
  box: { l: number; t: number; w: number; h: number };
  img: { l: number; t: number; w: number; h: number };
  isProtruding?: boolean;
};

const PRODUCT_SPECS: Record<ProductTileId, ProductSpec> = {
  beauty: {
    image: PRODUCT_BEAUTY_PNG,
    box: { l: 6, t: 6, w: 52, h: 52 },
    img: { l: 0, t: 0, w: 52, h: 52 },
  },
  electronics: {
    image: PRODUCT_ELECTRONICS_PNG,
    box: { l: 10, t: 0, w: 45, h: 68 },
    img: { l: -0.17, t: 0, w: 45.33, h: 68 },
    isProtruding: true,
  },
  fashion: {
    image: PRODUCT_FASHION_PNG,
    box: { l: 5, t: 5, w: 54, h: 54 },
    img: { l: 0, t: 0, w: 54, h: 54 },
  },
  home_appliances: {
    image: PRODUCT_APPLIANCES_PNG,
    box: { l: 2, t: 10, w: 61, h: 45 },
    img: { l: 0, t: -0.28, w: 61, h: 45.56 },
  },
};

const hasContent = (entry?: CmsZoneEntry | null): entry is CmsZoneEntry =>
  Boolean(entry && (entry.content_type === 'color' || entry.image_url || entry.images?.some(image => image.image_url)));

export function ExploreCampaignBanner({ zone, content: entry }: { zone: ExploreBanner; content?: CmsZoneEntry | null }) {
  if (!hasContent(entry)) return null;

  return (
    <View style={{ marginTop: rs(20), marginHorizontal: HORIZONTAL_PADDING, borderRadius: rs(14), overflow: 'hidden' }}>
      <PromotionalBanner module="mobile_dashboard" zone={zone} content={entry} />
    </View>
  );
}

type ExploreHeroBannerProps = {
  zone?: ExploreBanner;
  content?: CmsZoneEntry | null;
  width: number;
  topInset: number;
  onBack: () => void;
  onStartEarning: () => void;
};

export const ExploreHeroBanner = React.memo(function ExploreHeroBanner({
  zone,
  content: promotionalBanner,
  width,
  topInset,
  onBack,
  onStartEarning,
}: ExploreHeroBannerProps) {
  const sourceSize = Image.resolveAssetSource(HERO_BANNER_PNG);
  const sourceAspectRatio =
    sourceSize.width > 0 && sourceSize.height > 0
      ? sourceSize.height / sourceSize.width
      : 302 / 440;
  const bannerHeight = Math.round(width * sourceAspectRatio);
  const safeTopPad = Math.max(topInset - rs(22), 0);
  const controlsTop = Math.max(topInset, rs(8)) + rs(4);

  return (
    <View style={styles.heroWrapper}>
      {safeTopPad > 0 && (
        <LinearGradient
          colors={['#29041D', '#32031E', '#601A38']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width, height: safeTopPad }}
        />
      )}

      {hasContent(promotionalBanner) ? (
        <View style={[styles.heroBannerContainer, { width }]}>
          <PromotionalBanner
            module="mobile_dashboard"
            zone={zone}
            content={promotionalBanner}
          />
        </View>
      ) : zone !== 'promotional_banner' ? (
        <View style={{ height: controlsTop + rs(40) - safeTopPad, backgroundColor: '#29041D' }} />
      ) : (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onStartEarning}
          accessibilityRole="button"
          accessibilityLabel="Start Earning"
          style={[styles.heroBannerContainer, { width, height: bannerHeight }]}
        >
          <Image
            source={HERO_BANNER_PNG}
            style={{ width, height: bannerHeight }}
            resizeMode="cover"
          />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Back to Dashboard"
        style={[styles.backButton, { top: controlsTop }]}
      >
        <MaterialCommunityIcons name="chevron-left" size={rs(24)} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
});

type TileWrapperProps = {
  onPress?: () => void;
  onLongPress?: () => void;
  onPressOut?: (event?: GestureResponderEvent) => void;
  delayLongPress?: number;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  activeOpacity?: number;
  children: React.ReactNode;
};

const TILE_PRESS_RETENTION = { top: 22, bottom: 22, left: 22, right: 22 };
const SECTION_PRESS_RETENTION = { top: 26, bottom: 26, left: 26, right: 26 };

function TileWrapper({
  onPress,
  onLongPress,
  onPressOut,
  delayLongPress,
  accessibilityLabel,
  style,
  activeOpacity = 0.8,
  children,
}: TileWrapperProps) {
  if (onPress) {
    return (
      <TouchableOpacity
        style={style}
        activeOpacity={activeOpacity}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressOut={onPressOut}
        delayLongPress={delayLongPress}
        pressRetentionOffset={TILE_PRESS_RETENTION}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>
    );
  }
  if (onLongPress || onPressOut) {
    return (
      <Pressable
        style={style}
        onLongPress={onLongPress}
        onPressOut={onPressOut}
        delayLongPress={delayLongPress}
        pressRetentionOffset={TILE_PRESS_RETENTION}
        accessible
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={style} accessible accessibilityRole="button"
      accessibilityState={{ disabled: true }} accessibilityLabel={accessibilityLabel}>
      {children}
    </View>
  );
}

type SectionHeaderProps = {
  title: string;
  isDark: boolean;
  onViewAll?: () => void;
  dragTriggerProps?: SectionDragTriggerProps;
};

export function SectionHeader({
  title,
  isDark,
  onViewAll,
  dragTriggerProps,
}: SectionHeaderProps) {
  const textColor = isDark ? '#FFFFFF' : '#222222';
  const viewAllColor = textColor;

  return (
    <View style={styles.sectionHeader}>
      <Pressable
        onLongPress={dragTriggerProps?.onLongPress}
        onPressOut={dragTriggerProps?.onPressOut}
        delayLongPress={dragTriggerProps?.delayLongPress}
        hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
        pressRetentionOffset={SECTION_PRESS_RETENTION}
        accessibilityHint="Long press and drag to reorder section"
        style={styles.sectionTitleWrap}
      >
        <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
      </Pressable>

      {onViewAll ? (
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={onViewAll}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 12, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={`View All ${title}`}
        >
          <Text style={[styles.viewAllText, { color: viewAllColor }]}>
            View All
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={rs(15)} color={viewAllColor} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function ComingSoon({ isDark }: { isDark: boolean }) {
  return (
    <View pointerEvents="none" style={styles.badgeFrame}>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[styles.soonBadge, isDark ? styles.soonBadgeDark : styles.soonBadgeLight]}
      >
        Coming soon
      </Text>
    </View>
  );
}

type ServiceCardRowProps = {
  tiles: readonly TileDef<ServiceTileId>[];
  cardWidth: number;
  aspectRatio: number;
  isDark: boolean;
  navigableIds?: readonly ServiceTileId[];
  onPressTile?: (tile: TileDef<ServiceTileId>) => void;
  dragConfig?: ExploreRowDragConfig;
};

export function ServiceCardRow({
  tiles,
  cardWidth,
  aspectRatio,
  isDark,
  navigableIds,
  onPressTile,
  dragConfig,
}: ServiceCardRowProps) {
  const cardHeight = Math.round(cardWidth / aspectRatio);
  const labelColor = isDark ? '#FFFFFF' : '#222222';
  const borderColor = isDark
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(218, 218, 218, 0.45)';

  const renderTile = (
    tile: TileDef<ServiceTileId>,
    dragProps?: TileDragTriggerProps,
  ) => {
    const enabled = onPressTile && (!navigableIds || navigableIds.includes(tile.id));
    const spec = SERVICE_CARD_SPECS[tile.id];
    const s = cardWidth / spec.baseW;
    const colors = tileColors(isDark);

    return (
      <TileWrapper
        key={tile.id}
        style={[styles.centeredColumn, { width: cardWidth }]}
        onPress={enabled ? () => onPressTile(tile) : undefined}
        onLongPress={dragProps?.onLongPress}
        onPressOut={dragProps?.onPressOut}
        delayLongPress={dragProps?.delayLongPress}
        accessibilityLabel={enabled ? tile.searchLabel : tile.searchLabel + ', coming soon'}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.cardFrame,
            !enabled && styles.dimmed,
            {
              width: cardWidth,
              height: cardHeight,
              borderRadius: spec.radius * s,
              borderColor,
            },
          ]}
        >
          <View
            style={[
              styles.clippedBox,
              {
                left: spec.box.x * s,
                top: spec.box.y * s,
                width: spec.box.w * s,
                height: spec.box.h * s,
              },
            ]}
          >
            <Image
              source={spec.image}
              style={[
                styles.absoluteItem,
                {
                  left: spec.img.l * s,
                  top: spec.img.t * s,
                  width: spec.img.w * s,
                  height: spec.img.h * s,
                },
              ]}
              resizeMode="stretch"
            />
          </View>
        </LinearGradient>
        {!enabled && <ComingSoon isDark={isDark} />}

        <Text
          style={[styles.tileLabel, { color: labelColor }, !enabled && styles.disabledLabel]}
          numberOfLines={tile.singleLine ? 1 : 2}
          adjustsFontSizeToFit={Boolean(tile.singleLine) || tile.id === 'cleaning_restoration'}
          minimumFontScale={0.85}
        >
          {tile.label}
        </Text>
      </TileWrapper>
    );
  };

  if (!dragConfig) {
    return <View style={styles.fourColRow}>{tiles.map((t) => renderTile(t))}</View>;
  }

  return (
    <EditableTileRow
      sectionId={dragConfig.sectionId}
      tiles={tiles}
      itemWidth={cardWidth}
      gap={FOUR_COL_GAP}
      rowStyle={styles.fourColRow}
      isDark={isDark}
      onMoveTile={dragConfig.onMoveTile}
      onDragActiveChange={dragConfig.onDragActiveChange}
      renderTile={(tile, _idx, dragProps) => renderTile(tile, dragProps)}
    />
  );
}

type ProductCircleRowProps = {
  tiles: readonly TileDef<ProductTileId>[];
  colWidth: number;
  circleSize: number;
  isDark: boolean;
  onPressTile: (tile: TileDef<ProductTileId>) => void;
  dragConfig?: ExploreRowDragConfig;
};

export function ProductCircleRow({
  tiles,
  colWidth,
  circleSize,
  isDark,
  onPressTile,
  dragConfig,
}: ProductCircleRowProps) {
  const labelColor = isDark ? '#FFFFFF' : '#222222';
  const unit = circleSize / 64;
  const slotHeight = Math.round(68 * unit);
  const circleTop = Math.round(2 * unit);
  const borderColor = isDark
    ? 'rgba(255, 255, 255, 0.12)'
    : 'rgba(218, 218, 218, 0.28)';

  const renderTile = (
    tile: TileDef<ProductTileId>,
    dragProps?: TileDragTriggerProps,
  ) => {
    const spec = PRODUCT_SPECS[tile.id];
    const colors = tileColors(isDark);

    return (
      <TouchableOpacity
        key={tile.id}
        style={[styles.centeredColumn, { width: colWidth }]}
        activeOpacity={0.8}
        onPress={() => onPressTile(tile)}
        onLongPress={dragProps?.onLongPress}
        onPressOut={dragProps?.onPressOut}
        delayLongPress={dragProps?.delayLongPress}
        pressRetentionOffset={TILE_PRESS_RETENTION}
        accessibilityRole="button"
        accessibilityLabel={tile.searchLabel}
      >
        <View style={[styles.productSlot, { width: circleSize, height: slotHeight }]}>
          <LinearGradient
            colors={colors}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[
              styles.circleBase,
              styles.borderedCircle,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: circleSize / 2,
                top: circleTop,
                borderColor,
              },
            ]}
          />
          <View
            style={[
              styles.clippedBox,
              {
                left: spec.box.l * unit,
                top: (spec.isProtruding ? spec.box.t : 2 + spec.box.t) * unit,
                width: spec.box.w * unit,
                height: spec.box.h * unit,
              },
            ]}
          >
            <Image
              source={spec.image}
              style={[
                styles.absoluteItem,
                {
                  left: spec.img.l * unit,
                  top: spec.img.t * unit,
                  width: spec.img.w * unit,
                  height: spec.img.h * unit,
                },
              ]}
              resizeMode="stretch"
            />
          </View>
        </View>

        <Text
          style={[styles.productLabel, { color: labelColor }]}
          numberOfLines={tile.singleLine ? 1 : 2}
          adjustsFontSizeToFit={Boolean(tile.singleLine)}
          minimumFontScale={0.85}
        >
          {tile.label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (!dragConfig) {
    return <View style={styles.fourColRow}>{tiles.map((t) => renderTile(t))}</View>;
  }

  return (
    <EditableTileRow
      sectionId={dragConfig.sectionId}
      tiles={tiles}
      itemWidth={colWidth}
      gap={FOUR_COL_GAP}
      rowStyle={styles.fourColRow}
      isDark={isDark}
      onMoveTile={dragConfig.onMoveTile}
      onDragActiveChange={dragConfig.onDragActiveChange}
      renderTile={(tile, _idx, dragProps) => renderTile(tile, dragProps)}
    />
  );
}

type HealthCardRowProps = {
  tiles: readonly TileDef<HealthTileId>[];
  cardWidth: number;
  isDark: boolean;
  navigableIds?: readonly HealthTileId[];
  onPressTile?: (tile: TileDef<HealthTileId>) => void;
  dragConfig?: ExploreRowDragConfig;
};

export function HealthCardRow({
  tiles,
  cardWidth,
  isDark,
  navigableIds,
  onPressTile,
  dragConfig,
}: HealthCardRowProps) {
  const labelColor = isDark ? '#FFFFFF' : '#222222';
  const s = cardWidth / 95;
  const cardH = Math.round(64 * s);
  const headReserve = Math.round(6 * s);
  const tailReserve = Math.round(5 * s);
  const slotHeight = headReserve + cardH + tailReserve;
  const radius = Math.round(10 * s);
  const borderColor = isDark
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(218, 218, 218, 0.28)';

  const renderCard = (id: HealthTileId) => {
    switch (id) {
      case 'labs':
        return (
          <LinearGradient
            colors={tileColors(isDark)}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[
              styles.healthCardRect,
              {
                top: headReserve,
                width: cardWidth,
                height: cardH,
                borderRadius: radius,
                borderColor,
              },
            ]}
          >
            <Image
              source={HEALTH_LABS_PNG}
              style={[
                styles.absoluteItem,
                { left: 20 * s, top: 9 * s, width: 50 * s, height: 50 * s },
              ]}
              resizeMode="stretch"
            />
          </LinearGradient>
        );

      case 'gym':
        return (
          <View style={[styles.healthSlotInner, { width: cardWidth, height: slotHeight }]}>
            <LinearGradient
              colors={tileColors(isDark)}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[
                styles.healthCardRect,
                {
                  top: headReserve,
                  width: cardWidth,
                  height: cardH,
                  borderRadius: radius,
                  borderColor,
                },
              ]}
            />
            <Image
              source={HEALTH_GYM_PNG}
              style={[
                styles.absoluteItem,
                {
                  left: cardWidth / 2 - 36.5 * s,
                  top: headReserve + cardH / 2 - 36.5 * s,
                  width: 73 * s,
                  height: 73 * s,
                  transform: [{ rotate: '-24.97deg' }],
                },
              ]}
              resizeMode="stretch"
            />
          </View>
        );

      case 'consultancy':
        return (
          <View style={[styles.healthSlotInner, { width: cardWidth, height: slotHeight }]}>
            <LinearGradient
              colors={tileColors(isDark)}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[
                styles.healthCardRect,
                {
                  top: headReserve,
                  width: cardWidth,
                  height: cardH,
                  borderRadius: radius,
                  borderColor,
                },
              ]}
            />
            <Image
              source={HEALTH_CONSULTANCY_PNG}
              style={[
                styles.absoluteItem,
                {
                  left: 13 * s,
                  top: headReserve - 5 * s,
                  width: 69 * s,
                  height: 69 * s,
                  borderBottomLeftRadius: radius,
                  borderBottomRightRadius: radius,
                },
              ]}
              resizeMode="stretch"
            />
          </View>
        );

      case 'wellness':
        return (
          <View style={[styles.healthSlotInner, { width: cardWidth, height: slotHeight }]}>
            <LinearGradient
              colors={tileColors(isDark)}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[
                styles.healthCardRect,
                {
                  top: headReserve,
                  width: cardWidth,
                  height: cardH,
                  borderRadius: radius,
                  borderColor,
                },
              ]}
            />
            <View
              style={[
                styles.clippedBox,
                {
                  left: 21 * s,
                  top: headReserve - 4 * s,
                  width: 56 * s,
                  height: 73 * s,
                },
              ]}
            >
              <Image
                source={HEALTH_WELLNESS_PNG}
                style={[
                  styles.absoluteLeftZero,
                  {
                    top: -3.42 * s,
                    width: 56 * s,
                    height: 79.84 * s,
                  },
                ]}
                resizeMode="stretch"
              />
            </View>
          </View>
        );
    }
  };

  const renderHealthTile = (
    tile: TileDef<HealthTileId>,
    dragProps?: TileDragTriggerProps,
  ) => {
    const isNavigable =
      Boolean(onPressTile) &&
      (!navigableIds || navigableIds.includes(tile.id));
    return (
      <TileWrapper
        key={tile.id}
        style={[styles.centeredColumn, { width: cardWidth }]}
        onPress={isNavigable && onPressTile ? () => onPressTile(tile) : undefined}
        onLongPress={dragProps?.onLongPress}
        onPressOut={dragProps?.onPressOut}
        delayLongPress={dragProps?.delayLongPress}
        accessibilityLabel={isNavigable ? tile.searchLabel : tile.searchLabel + ', coming soon'}
      >
        <View style={[styles.healthSlotInner, { width: cardWidth, height: slotHeight }]}>
          <View style={[StyleSheet.absoluteFill, !isNavigable && styles.dimmed]}>
            {renderCard(tile.id)}
          </View>
          {!isNavigable && <ComingSoon isDark={isDark} />}
        </View>
        <Text
          style={[styles.healthLabel, { color: labelColor }, !isNavigable && styles.disabledLabel]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {tile.label}
        </Text>
      </TileWrapper>
    );
  };

  if (!dragConfig) {
    return <View style={styles.fourColRow}>{tiles.map((t) => renderHealthTile(t))}</View>;
  }

  return (
    <EditableTileRow
      sectionId={dragConfig.sectionId}
      tiles={tiles}
      itemWidth={cardWidth}
      gap={FOUR_COL_GAP}
      rowStyle={styles.fourColRow}
      isDark={isDark}
      onMoveTile={dragConfig.onMoveTile}
      onDragActiveChange={dragConfig.onDragActiveChange}
      renderTile={(tile, _idx, dragProps) => renderHealthTile(tile, dragProps)}
    />
  );
}

type TravelPlayRowProps = {
  tiles: readonly TileDef<TravelTileId>[];
  cardWidth: number;
  isDark: boolean;
  navigableIds?: readonly TravelTileId[];
  onPressTile?: (tile: TileDef<TravelTileId>) => void;
  dragConfig?: ExploreRowDragConfig;
};

export function TravelPlayRow({
  tiles,
  cardWidth,
  isDark,
  navigableIds,
  onPressTile,
  dragConfig,
}: TravelPlayRowProps) {
  const s = cardWidth / 187;
  const topOffset = Math.round(3 * s);
  const cardH = Math.round(200 * s);
  const slotHeight = topOffset + cardH;
  const footerH = Math.round(49 * s);
  const cardRadius = Math.round(16 * s);
  const circleBtnSize = Math.round(32 * s);

  const renderTravelTile = (
    tile: TileDef<TravelTileId>,
    dragProps?: TileDragTriggerProps,
  ) => {
    const isBus = tile.id === 'bus_booking';
    const isNavigable =
      Boolean(onPressTile) &&
      (!navigableIds || navigableIds.includes(tile.id));
    const topTint = isDark ? '#242424' : '#F3F3F3';
    const badgeColor = isDark ? '#FFFFFF' : '#222222';

    return (
      <TileWrapper
        key={tile.id}
        style={{ width: cardWidth, height: slotHeight }}
        activeOpacity={0.85}
        onPress={isNavigable && onPressTile ? () => onPressTile(tile) : undefined}
        onLongPress={dragProps?.onLongPress}
        onPressOut={dragProps?.onPressOut}
        delayLongPress={dragProps?.delayLongPress}
        accessibilityLabel={isNavigable ? tile.searchLabel : tile.searchLabel + ', coming soon'}
      >
        <View
          style={[
            styles.travelCardBody,
            {
              top: topOffset,
              width: cardWidth,
              height: cardH,
              borderRadius: cardRadius,
              backgroundColor: topTint,
            },
          ]}
        >
          {isBus && (
            <View
              style={[
                styles.clippedBox,
                {
                  left: 9 * s,
                  top: 13 * s,
                  width: 168 * s,
                  height: 129 * s,
                },
              ]}
            >
              <Image
                source={TRAVEL_BUS_PNG}
                style={[
                  styles.absoluteTopZero,
                  {
                    left: -13.25 * s,
                    width: 193.5 * s,
                    height: 129 * s,
                  },
                ]}
                resizeMode="stretch"
              />
            </View>
          )}
        </View>

        {!isBus && (
          <Image
            source={TRAVEL_TURF_PNG}
            style={[
              styles.absoluteTopZero,
              !isNavigable && styles.dimmed,
              {
                left: 12 * s,
                width: 158 * s,
                height: 158 * s,
              },
            ]}
            resizeMode="stretch"
          />
        )}

        {!isNavigable && <ComingSoon isDark={isDark} />}

        <View
          style={[
            styles.travelFooter,
            isDark ? styles.travelFooterDark : styles.travelFooterLight,
            {
              top: topOffset + cardH - footerH,
              width: cardWidth,
              height: footerH,
              borderBottomLeftRadius: cardRadius,
              borderBottomRightRadius: cardRadius,
              paddingHorizontal: Math.round(14 * s),
            },
          ]}
        >
          <Text style={[styles.travelLabel, { color: badgeColor }, !isNavigable && styles.disabledLabel]} adjustsFontSizeToFit numberOfLines={1}>
            {tile.label}
          </Text>
          {isNavigable && (
            <View
              style={[
                styles.travelArrowCircle,
                {
                  width: circleBtnSize,
                  height: circleBtnSize,
                  borderRadius: circleBtnSize / 2,
                  backgroundColor: badgeColor,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="arrow-top-right"
                size={Math.round(20 * s)}
                color={isDark ? '#111111' : '#FFFFFF'}
              />
            </View>
          )}
        </View>
      </TileWrapper>
    );
  };

  if (!dragConfig) {
    return <View style={styles.twoColRow}>{tiles.map((t) => renderTravelTile(t))}</View>;
  }

  return (
    <EditableTileRow
      sectionId={dragConfig.sectionId}
      tiles={tiles}
      itemWidth={cardWidth}
      gap={TWO_COL_GAP}
      rowStyle={styles.twoColRow}
      isDark={isDark}
      onMoveTile={dragConfig.onMoveTile}
      onDragActiveChange={dragConfig.onDragActiveChange}
      renderTile={(tile, _idx, dragProps) => renderTravelTile(tile, dragProps)}
    />
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.36 },
  disabledLabel: { opacity: 0.58 },
  badgeFrame: {
    position: 'absolute',
    top: 0,
    right: rs(2),
    maxWidth: '96%',
    borderRadius: rs(10),
    overflow: 'hidden',
  },
  soonBadge: {
    paddingHorizontal: rs(6),
    paddingVertical: rs(2),
    fontSize: fs(9),
    lineHeight: fs(12),
    fontWeight: '600',
    textAlign: 'center',
  },
  soonBadgeLight: {
    backgroundColor: '#222222',
    color: '#FFFFFF',
  },
  soonBadgeDark: {
    backgroundColor: '#F5F5F5',
    color: '#171717',
  },
  heroWrapper: {
    width: '100%',
  },
  heroBannerContainer: {
    overflow: 'hidden',
  },
  backButton: {
    position: 'absolute',
    left: rs(12),
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: rs(30),
    paddingHorizontal: HORIZONTAL_PADDING,
    marginBottom: rs(12),
  },
  sectionTitleWrap: {
    flex: 1,
    minHeight: rs(30),
    justifyContent: 'center',
  },
  sectionTitle: {
    ...APP_BOLD_LABEL,
    fontSize: fs(18),
    lineHeight: fs(24),
    marginRight: rs(8),
    flexShrink: 1,
    letterSpacing: -0.2,
  },
  viewAllButton: {
    flexDirection: 'row', alignItems: 'center', gap: rs(5),
    paddingLeft: rs(12), minHeight: rs(30),
  },
  viewAllText: {
    ...APP_BOLD_LABEL,
    fontSize: fs(13),
  },
  fourColRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING,
  },
  twoColRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING,
  },
  centeredColumn: {
    alignItems: 'center',
  },
  cardFrame: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  clippedBox: {
    position: 'absolute',
    overflow: 'hidden',
  },
  absoluteItem: {
    position: 'absolute',
  },
  productSlot: {
    position: 'relative',
  },
  circleBase: {
    position: 'absolute',
    left: 0,
  },
  borderedCircle: {
    borderWidth: 1,
  },
  tileLabel: {
    ...APP_BOLD_LABEL,
    fontWeight: '600',
    marginTop: rs(7),
    minHeight: fs(34),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    textAlign: 'center',
  },
  productLabel: {
    ...APP_BOLD_LABEL,
    fontWeight: '600',
    marginTop: rs(5),
    minHeight: fs(34),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    textAlign: 'center',
  },
  healthSlotInner: {
    position: 'relative',
  },
  healthCardRect: {
    position: 'absolute',
    left: 0,
    borderWidth: 1,
    overflow: 'hidden',
  },
  healthLabel: {
    ...APP_BOLD_LABEL,
    fontWeight: '600',
    marginTop: rs(3),
    minHeight: fs(34),
    fontSize: fs(12.5),
    lineHeight: fs(17),
    textAlign: 'center',
  },
  travelCardBody: {
    position: 'absolute',
    left: 0,
    overflow: 'hidden',
  },
  travelFooter: {
    position: 'absolute',
    left: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D9D9D9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  travelFooterLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
  },
  travelFooterDark: {
    backgroundColor: '#191919',
    borderColor: '#333333',
  },
  travelLabel: {
    ...APP_BOLD_LABEL,
    fontSize: fs(14),
    color: '#222222',
    flexShrink: 1,
  },
  travelArrowCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  absoluteLeftZero: {
    position: 'absolute',
    left: 0,
  },
  absoluteTopZero: {
    position: 'absolute',
    top: 0,
  },
});
