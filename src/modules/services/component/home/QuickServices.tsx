import React, { useCallback, useMemo } from 'react';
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
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { SectionOf } from '../../types/ServiceHomeTypes';
import { legacyServiceToCardItem, type HomeCardItem } from '../../utils/legacyHomeItems';
import HomeSectionHeader, { HOME_COLORS, HOME_SECTION_GAP } from './HomeSectionHeader';
import { useServiceHomeOrder } from '../../context/ServiceHomeDragContext';
import { moveServiceArrayItem, orderSectionItemsByKey } from '../../utils/serviceHomeLayoutPrefs';
import {
  DraggableServiceItemGrid,
  type ServiceGridDragTriggerProps,
} from './DraggableServiceItemGrid';

const TILE_PRESS_RETENTION = { top: 22, bottom: 22, left: 22, right: 22 };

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
export function QuickPicksGrid({
  items,
  columns = GRID_COLUMNS,
  sectionKey = 'quick_picks',
}: {
  items: HomeCardItem[];
  columns?: number;
  sectionKey?: string;
}) {
  const { width } = useWindowDimensions();
  const servicesTheme = useServicesTheme();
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
  const cellWidth = Math.floor((width - HORIZONTAL_PADDING * 2 - GRID_GAP * (columns - 1)) / columns);
  // Rounded image well inside a white card (ecommerce style).
  const circle = Math.round(Math.min(Math.max(cellWidth * 0.56, 54), 64));
  const palette = servicesTheme.isDark ? QUICK_PALETTE_DARK : QUICK_PALETTE;
  // The backend picks the items; a repeated key would only be an accidental duplicate.
  const unique = useMemo(() => {
    const seen = new Set<string>();
    return items.filter(item => (seen.has(item.key) ? false : (seen.add(item.key), true)));
  }, [items]);

  const ordered = useMemo(
    () => orderSectionItemsByKey(unique, (item) => item.key, itemOrderBySection[sectionKey]),
    [unique, itemOrderBySection, sectionKey],
  );

  const onReorderItem = useCallback((fromIndex: number, toIndex: number) => {
    const next = moveServiceArrayItem(ordered, fromIndex, toIndex);
    onReorderSectionItems(sectionKey, next.map((item) => item.key));
  }, [ordered, onReorderSectionItems, sectionKey]);

  const renderTile = (item: HomeCardItem, index: number, dragTriggerProps?: ServiceGridDragTriggerProps) => {
    const display = item.pricing ? getServicePriceDisplay(item.pricing) : null;
    const price = display?.kind === 'price' ? display : null;

    return (
      <ServiceCardPressable
        key={dragTriggerProps ? undefined : item.key}
        onPress={() => openDestination(item.navigation, item.title, { displayed: item })}
        onLongPress={dragTriggerProps?.onLongPress}
        onPressOut={dragTriggerProps?.onPressOut}
        delayLongPress={dragTriggerProps?.delayLongPress}
        pressRetentionOffset={TILE_PRESS_RETENTION}
        style={[
          dynamicStyles.cell,
          { width: cellWidth, backgroundColor: servicesTheme.colors.surface },
          servicesTheme.isDark ? { borderColor: servicesTheme.colors.borderSoft } : dynamicStyles.cellLightBorder,
        ]}
        accessibilityLabel={price ? `${item.title}, ${price.payable}` : item.title}
      >
        <View
          style={[
            dynamicStyles.circle,
            {
              width: circle,
              height: circle,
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
        {/* A shortcut, not a product card: one compact price line at most (full pricing is on Details). */}
        {price ? (
          <Text style={[dynamicStyles.price, { color: servicesTheme.isDark ? servicesTheme.colors.muted : HOME_COLORS.muted }]} numberOfLines={1}>
            {price.payable}
          </Text>
        ) : null}

      </ServiceCardPressable>
    );
  };

  if (insideDragHost) {
    return (
      <DraggableServiceItemGrid
        items={ordered}
        getKey={(item) => item.key}
        columns={columns}
        itemWidth={cellWidth}
        columnGap={GRID_GAP}
        rowGap={12}
        gridStyle={dynamicStyles.grid}
        isDark={servicesTheme.isDark}
        onReorderItem={onReorderItem}
        onDragActiveChange={onItemDragActiveChange}
        getScrollY={enableItemAutoScroll ? getScrollY : undefined}
        getViewportHeight={enableItemAutoScroll ? getViewportHeight : undefined}
        getViewportTop={enableItemAutoScroll ? getViewportTop : undefined}
        onRequestScrollBy={enableItemAutoScroll ? onRequestScrollBy : undefined}
        renderItem={renderTile}
      />
    );
  }

  return (
    <View style={dynamicStyles.grid}>
      {ordered.map((item, index) => renderTile(item, index))}
    </View>
  );
}

function DynamicQuickServices({ section }: QuickProps) {
  const openDestination = useServiceHomeNavigation();
  const { insideDragHost } = useServiceHomeOrder();
  return (
    <View style={!insideDragHost ? dynamicStyles.section : undefined}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <QuickPicksGrid items={section.items} columns={section.columns ?? GRID_COLUMNS} sectionKey={section.section_key} />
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
  cellLightBorder: { borderColor: 'transparent' },
  // Soft grey rounded image well.
  circle: { borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  label: { marginTop: 9, minHeight: 32, fontSize: 12.5, lineHeight: 16, fontFamily: 'Manrope', fontWeight: '600', textAlign: 'center' },
  price: { marginTop: 3, fontSize: 12, fontFamily: 'Manrope', fontWeight: '700', fontVariant: ['tabular-nums'] },
});

/** No published layout: the legacy rows drawn as the same circular shortcuts. */
function LegacyQuickServices() {
  const navigation = useNavigation<any>();
  const servicesTheme = useServicesTheme();
  const { insideDragHost } = useServiceHomeOrder();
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
      <View style={!insideDragHost ? styles.container : undefined}>
        <HomeSectionHeader title={title} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={servicesTheme.colors.primary} />
        </View>
      </View>
    );
  }

  if (error || items.length === 0) return null;

  return (
    <View style={!insideDragHost ? styles.container : undefined}>
      <HomeSectionHeader
        title={title}
        seeAll={{ enabled: true, total_items: items.length, destination: { type: 'section', section_key: 'quick_services' } }}
        // No section endpoint without a layout: See All lists every quick service from the home payload.
        onSeeAll={() => navigation.navigate('ServiceHomeSection', { legacySectionKey: 'quick_services', title })}
      />
      <QuickPicksGrid items={items.slice(0, LEGACY_HOME_QUICK_LIMIT)} columns={GRID_COLUMNS} sectionKey="quick_services" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: HOME_SECTION_GAP },
  loadingContainer: { paddingVertical: 24, justifyContent: 'center', alignItems: 'center' },
});
