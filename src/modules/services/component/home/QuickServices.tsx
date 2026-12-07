import { useTranslation } from 'react-i18next';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useServiceHome } from '../../hooks/useServiceHome';
import type { ServiceItem } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';
import ServiceGridCard from '../constant/ServiceGridCard';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { RpPriceTag } from '../common/ServicePriceDisplay';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeServiceItem, SectionOf } from '../../types/ServiceHomeTypes';
import HomeSectionHeader, { HOME_SECTION_GAP } from './HomeSectionHeader';
import { useCategoryTheme } from '../../theme/serviceTheme';

const HORIZONTAL_PADDING = 16;
const GRID_COLUMNS = 3;
const GRID_GAP = 10;

const fallbackImg = require('../../assete/gov_documet/domacile_certificate.png');

/** Figma circular pastel backgrounds, cycled when no colour is configured. */
const QUICK_PALETTE = ['#FDE6DC', '#FDE1EA', '#DCEAFB', '#ECE3FB', '#DCE5F6', '#FCEFD9'];
const QUICK_PALETTE_DARK = ['#3D2E28', '#3A2A31', '#26323F', '#30283F', '#252E3B', '#3A3326'];

type QuickProps = { section: SectionOf<'quick_picks_grid'> };

/** Compact shortcuts sized to the section's configured column count. */
export function QuickPicksGrid({ items, columns = GRID_COLUMNS }: { items: HomeServiceItem[]; columns?: number }) {
  const { width } = useWindowDimensions();
  const servicesTheme = useServicesTheme();
  const openDestination = useServiceHomeNavigation();
  const cellWidth = Math.floor((width - HORIZONTAL_PADDING * 2 - GRID_GAP * (columns - 1)) / columns);
  const circle = Math.round(Math.min(cellWidth * 0.44, 52));
  const palette = servicesTheme.isDark ? QUICK_PALETTE_DARK : QUICK_PALETTE;
  // The backend picks the items; a repeated key would only be an accidental duplicate.
  const unique = useMemo(() => {
    const seen = new Set<string>();
    return items.filter(item => (seen.has(item.key) ? false : (seen.add(item.key), true)));
  }, [items]);

  return (
    <View style={dynamicStyles.grid}>
      {unique.map((item, index) => {
        const display = getServicePriceDisplay(item.pricing);
        const price = display?.kind === 'price' ? display : null;

        return (
          <ServiceCardPressable
            key={item.key}
            onPress={() => openDestination(item.navigation, item.title, { displayed: item })}
            style={[dynamicStyles.cell, { width: cellWidth }]}
            accessibilityLabel={price ? `${item.title}, ${price.payable}${price.rp ? `, RP Price ${price.rp.amount} with eligible RP coins` : ''}` : item.title}
          >
            <View
              style={[
                dynamicStyles.circle,
                servicesTheme.isDark && dynamicStyles.circleDark,
                {
                  width: circle,
                  height: circle,
                  borderRadius: circle / 2,
                  backgroundColor: (!servicesTheme.isDark && item.background_color) || palette[index % palette.length],
                },
              ]}
            >
              <CachedImage
                uri={item.image_url}
                fallbackSource={fallbackImg}
                style={{ width: circle * 0.58, height: circle * 0.58 }}
                resizeMode="contain"
              />
            </View>
            <Text style={[dynamicStyles.label, { color: servicesTheme.colors.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            {price ? (
              <Text style={[dynamicStyles.price, { color: servicesTheme.colors.text }]} numberOfLines={1}>
                {price.payable}
              </Text>
            ) : null}
            {price?.rp ? <RpPriceTag rp={price.rp} /> : null}
          </ServiceCardPressable>
        );
      })}
    </View>
  );
}

function DynamicQuickServices({ section }: QuickProps) {
  const openDestination = useServiceHomeNavigation();
  return (
    <View style={dynamicStyles.section}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <QuickPicksGrid items={section.items} columns={section.columns ?? GRID_COLUMNS} />
    </View>
  );
}

export default function QuickServices({ section }: Partial<QuickProps> = {}) {
  return section ? <DynamicQuickServices section={section} /> : <LegacyQuickServices />;
}

const dynamicStyles = StyleSheet.create({
  section: { marginTop: HOME_SECTION_GAP },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HORIZONTAL_PADDING,
    columnGap: GRID_GAP,
    rowGap: 6,
  },
  cell: { alignItems: 'center', borderRadius: 14, paddingHorizontal: 2, paddingVertical: 4 },
  // Flat pastel circle with a thin white ring (no drop shadow).
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  circleDark: { borderColor: 'rgba(255,255,255,0.08)' },
  label: { marginTop: 4, minHeight: 32, fontSize: 12.5, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
  price: { marginTop: 1, fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
});

function LegacyQuickServices() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<any>();
  const servicesTheme = useServicesTheme();
  const theme = useCategoryTheme();
  const { data: homeData, isLoading, error } = useServiceHome();
  const { width } = useWindowDimensions();

  const quickServicesSection = useMemo(() => {
    if (!homeData?.data || !Array.isArray(homeData.data)) return null;
    return homeData.data.find(
      section => section.section_key === 'quick_services',
    );
  }, [homeData]);

  const visibleItems = (quickServicesSection?.items as ServiceItem[]) || [];
  const cardWidth = Math.floor(
    (width - HORIZONTAL_PADDING * 2 - GRID_GAP * (GRID_COLUMNS - 1)) /
    GRID_COLUMNS,
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={[styles.heading, { color: servicesTheme.colors.textStrong }]}>
          Quick Picks
        </Text>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={servicesTheme.colors.primary} />
        </View>
      </View>
    );
  }

  if (error) {
    console.error('QuickServices Error:', error);
    return null;
  }

  if (visibleItems.length === 0) {
    return null;
  }

  const getImageSource = (item: ServiceItem): ImageSourcePropType => {
    const imageUrl = item.variant_image || item.service_image || item.image;
    return imageUrl ? { uri: imageUrl } : fallbackImg;
  };

  const openService = (item: ServiceItem) => {
    navigation.navigate('ServiceDescription', {
      serviceId: item.service_id,
      variantId: item.variant_id || undefined,
      title: item.name,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: servicesTheme.colors.textStrong }]}>
          {quickServicesSection?.title || 'Quick Picks'}
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigation.navigate('ServiceSearch')}
          hitSlop={{ top: 12, right: 12, bottom: 12, left: 12 }}
          style={[styles.viewAllPill, { backgroundColor: theme.badgeBg }]}
          accessibilityRole="button"
        >
          <Text style={[styles.viewAll, { color: theme.badgeText }]}>{translateUi('common:viewAll')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.grid}>
        {visibleItems.map((item) => (
          <ServiceGridCard
            key={`${item.service_id}-${item.variant_id}`}
            item={item}
            image={getImageSource(item)}
            cardWidth={cardWidth}
            onPress={openService}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: HOME_SECTION_GAP,
    paddingHorizontal: HORIZONTAL_PADDING,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heading: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: '#111827',
  },
  viewAllPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  viewAll: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  loadingContainer: {
    paddingVertical: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: GRID_GAP,
    columnGap: GRID_GAP,
  },
});
