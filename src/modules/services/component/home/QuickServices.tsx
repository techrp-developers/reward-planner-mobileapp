import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useServiceHome } from '../../hooks/useServiceHome';
import type { ServiceItem } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { MrpExclGstLabel } from '../common/ServicePriceDisplay';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { SectionOf } from '../../types/ServiceHomeTypes';
import { legacyServiceToCardItem, type HomeCardItem } from '../../utils/legacyHomeItems';
import HomeSectionHeader, { HOME_COLORS, HOME_SECTION_GAP } from './HomeSectionHeader';

const HORIZONTAL_PADDING = 16;
const GRID_COLUMNS = 3;
const GRID_GAP = 10;
/** Legacy home shows two rows; See All shows the rest. */
const LEGACY_HOME_QUICK_LIMIT = GRID_COLUMNS * 2;

const fallbackImg = require('../../assete/gov_documet/domacile_certificate.png');

/** Figma circular pastel backgrounds, cycled when no colour is configured. */
const QUICK_PALETTE = ['#F3F4F6'];
const QUICK_PALETTE_DARK = ['#2A2A2E'];

type QuickProps = { section: SectionOf<'quick_picks_grid'> };

/** Compact shortcuts sized to the section's configured column count. */
export function QuickPicksGrid({ items, columns = GRID_COLUMNS }: { items: HomeCardItem[]; columns?: number }) {
  const { width } = useWindowDimensions();
  const servicesTheme = useServicesTheme();
  const openDestination = useServiceHomeNavigation();
  const cellWidth = Math.floor((width - HORIZONTAL_PADDING * 2 - GRID_GAP * (columns - 1)) / columns);
  // Rounded image well inside a white card (ecommerce style).
  const circle = Math.round(Math.min(Math.max(cellWidth * 0.56, 54), 64));
  const palette = servicesTheme.isDark ? QUICK_PALETTE_DARK : QUICK_PALETTE;
  // The backend picks the items; a repeated key would only be an accidental duplicate.
  const unique = useMemo(() => {
    const seen = new Set<string>();
    return items.filter(item => (seen.has(item.key) ? false : (seen.add(item.key), true)));
  }, [items]);

  return (
    <View style={dynamicStyles.grid}>
      {unique.map((item, index) => {
        const display = item.pricing ? getServicePriceDisplay(item.pricing) : null;
        const price = display?.kind === 'price' ? display : null;
        const enquiry = display?.kind === 'enquiry' || (!display && item.cta_label === 'Enquire Now');

        return (
          <ServiceCardPressable
            key={item.key}
            onPress={() => openDestination(item.navigation, item.title, { displayed: item })}
            style={[dynamicStyles.cell, { width: cellWidth, backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.isDark ? servicesTheme.colors.borderSoft : 'transparent' }]}
            accessibilityLabel={price ? `${item.title}, ${price.payable}` : item.title}
          >
            <View
              style={[
                dynamicStyles.circle,
                {

                  width: circle,
                  height: circle,
                  borderRadius: 18,
                  backgroundColor: palette[index % palette.length],
                },
              ]}
            >
              <CachedImage
                uri={item.image_url}
                fallbackSource={fallbackImg}
                style={{ width: Math.round(circle * 0.62), height: Math.round(circle * 0.62) }}
                resizeMode="contain"
              />
            </View>
            <Text style={[dynamicStyles.label, { color: servicesTheme.isDark ? servicesTheme.colors.text : HOME_COLORS.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            {/* Fixed price slot so every card is the same height, priced or not. */}
            <View style={dynamicStyles.priceSlot}>
              {price ? (
                <>
                  <MrpExclGstLabel align="center" color={servicesTheme.isDark ? servicesTheme.colors.muted : HOME_COLORS.muted} />
                  <Text style={[dynamicStyles.price, { color: servicesTheme.isDark ? servicesTheme.colors.text : HOME_COLORS.text }]} numberOfLines={1}>
                    {price.payable}
                  </Text>
                </>
              ) : enquiry ? (
                <Text style={[dynamicStyles.enquiry, { color: servicesTheme.isDark ? servicesTheme.colors.text : HOME_COLORS.text }]} numberOfLines={2}>
                  Price on enquiry
                </Text>
              ) : null}
            </View>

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
    rowGap: 12,
  },
  cell: {
    alignItems: 'center', borderRadius: 18, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 12,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  // Soft grey rounded image well.
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  // Title always reserves two lines; with the fixed price slot every card matches.
  label: { marginTop: 9, fontSize: 12.5, lineHeight: 16, minHeight: 32, fontFamily: 'Manrope', fontWeight: '600', textAlign: 'center' },
  enquiry: { fontSize: 11.5, lineHeight: 14, fontFamily: 'Manrope', fontWeight: '700', textAlign: 'center' },
  priceSlot: { marginTop: 4, minHeight: 30, alignItems: 'center', justifyContent: 'flex-start' },
  price: { fontSize: 12, fontFamily: 'Manrope', fontWeight: '700', fontVariant: ['tabular-nums'] },
});

/** No published layout: the legacy rows drawn as the same circular shortcuts. */
function LegacyQuickServices() {
  const navigation = useNavigation<any>();
  const servicesTheme = useServicesTheme();
  const { data: homeData, isLoading, error } = useServiceHome();

  const quickServicesSection = useMemo(() => {
    if (!homeData?.data || !Array.isArray(homeData.data)) return null;
    return homeData.data.find(section => section.section_key === 'quick_services') ?? null;
  }, [homeData]);
  const items = useMemo(
    () => ((quickServicesSection?.items as ServiceItem[] | undefined) ?? []).map(legacyServiceToCardItem),
    [quickServicesSection],
  );
  const title = quickServicesSection?.title || 'Quick Picks';

  if (isLoading) {
    return (
      <View style={styles.container}>
        <HomeSectionHeader title={title} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={servicesTheme.colors.primary} />
        </View>
      </View>
    );
  }

  if (error || items.length === 0) return null;

  return (
    <View style={styles.container}>
      <HomeSectionHeader
        title={title}
        seeAll={{ enabled: true, total_items: items.length, destination: { type: 'section', section_key: 'quick_services' } }}
        // No section endpoint without a layout: See All lists every quick service from the home payload.
        onSeeAll={() => navigation.navigate('ServiceHomeSection', { legacySectionKey: 'quick_services', title })}
      />
      <QuickPicksGrid items={items.slice(0, LEGACY_HOME_QUICK_LIMIT)} columns={GRID_COLUMNS} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: HOME_SECTION_GAP },
  loadingContainer: { paddingVertical: 24, justifyContent: 'center', alignItems: 'center' },
});
