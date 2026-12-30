import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useModuleContent } from '../../common/cms/useModuleContent';
import { explorePlacements } from './explorePlacements';
import { useAppTheme } from '../../../theme/ThemeContext';
import { useActiveAuthUserId } from '../../common/auth/utils/activeUserId';
import { rs } from '../../../utils/responsive';
import { getAllServiceCategories } from '../../services/api/ServiceAPI';
import {
  fetchAllCategories,
  fetchCategoriesScreenAll,
} from '../../ecommerce/api/ProductApi';
import {
  DraggableSectionList,
  type SectionDragTriggerProps,
} from './DraggableSectionList';
import {
  DISCOVER_HEALTH_TILES,
  DISCOVER_PRODUCTS_TILES,
  DISCOVER_SERVICES_TILES,
  ESSENTIALS_TILES,
  ExploreCampaignBanner,
  ExploreHeroBanner,
  FOUR_COL_GAP,
  HORIZONTAL_PADDING,
  HealthCardRow,
  ProductCircleRow,
  SectionHeader,
  ServiceCardRow,
  TRAVEL_PLAY_TILES,
  TWO_COL_GAP,
  TravelPlayRow,
  type ExploreRowDragConfig,
  type HealthTileId,
  type ProductTileId,
  type ServiceTileId,
  type TileDef,
  type TravelTileId,
} from './ExploreSections';
import {
  createDefaultExploreLayout,
  loadExploreLayout,
  moveArrayItem,
  orderTilesById,
  saveExploreLayout,
  type ExploreLayoutConfig,
  type ExploreSectionId,
} from './exploreLayoutPrefs';
import {
  extractProductCategories,
  navigateToProductModule,
  navigateToServiceModule,
  openProductTile,
  openServiceTile,
  type AppNavigation,
  type ProductCategoryRecord,
  type ServiceCategoryRecord,
} from './exploreNavigation';

const CACHE_TTL_MS = 10 * 60 * 1000;
const SECTION_GAP = rs(24);

let cachedServices: { data: ServiceCategoryRecord[]; fetchedAt: number } | null = null;
let cachedProducts: { data: ProductCategoryRecord[]; fetchedAt: number } | null = null;

type DiscoverServiceId = 'mutual_fund' | 'govt_doc' | 'insurance' | 'tax_filing';

const SERVICE_KEYWORDS: Record<
  DiscoverServiceId,
  {
    keywords: readonly string[];
    routeHint: DiscoverServiceId;
  }
> = {
  mutual_fund: {
    keywords: ['mutual fund', 'mutual', 'sip'],
    routeHint: 'mutual_fund',
  },
  govt_doc: {
    keywords: ['govt doc', 'govt document', 'government document', 'government', 'govt', 'document', 'doc'],
    routeHint: 'govt_doc',
  },
  insurance: {
    keywords: ['insurance', 'policy', 'insure'],
    routeHint: 'insurance',
  },
  tax_filing: {
    keywords: ['tax filing', 'itr filing', 'income tax', 'tax', 'itr', 'gst'],
    routeHint: 'tax_filing',
  },
};

const PRODUCT_KEYWORDS: Record<ProductTileId, readonly string[]> = {
  beauty: ['beauty', 'cosmetic', 'makeup', 'skincare', 'personal care'],
  electronics: ['electronics', 'electronic', 'audio', 'headphone', 'gadget', 'tech'],
  fashion: ['fashion', 'apparel', 'clothing', 'wear'],
  home_appliances: ['home appliances', 'home appliance', 'appliances', 'appliance', 'kitchen', 'home'],
};

const ExploreModule = () => {
  const navigation = useNavigation<AppNavigation>();
  const { isDark } = useAppTheme();
  const userId = useActiveAuthUserId();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const scrollViewRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const contentHeightRef = useRef(0);

  const [layoutConfig, setLayoutConfig] = useState<ExploreLayoutConfig>(() =>
    createDefaultExploreLayout(),
  );
  const [isDraggingAny, setIsDraggingAny] = useState(false);

  const [serviceCategories, setServiceCategories] = useState<ServiceCategoryRecord[]>(
    () => (cachedServices && Date.now() - cachedServices.fetchedAt < CACHE_TTL_MS ? cachedServices.data : []),
  );
  const [productCategories, setProductCategories] = useState<ProductCategoryRecord[]>(
    () => (cachedProducts && Date.now() - cachedProducts.fetchedAt < CACHE_TTL_MS ? cachedProducts.data : []),
  );

  useEffect(() => {
    let active = true;
    loadExploreLayout(userId).then((loaded) => {
      if (active) setLayoutConfig(loaded);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    let active = true;
    const now = Date.now();

    if (!cachedServices || now - cachedServices.fetchedAt >= CACHE_TTL_MS) {
      Promise.resolve(getAllServiceCategories())
        .then(data => {
          if (Array.isArray(data)) {
            cachedServices = { data, fetchedAt: Date.now() };
            if (active) setServiceCategories(data);
          }
        })
        .catch(() => {});
    }

    if (!cachedProducts || now - cachedProducts.fetchedAt >= CACHE_TTL_MS) {
      Promise.resolve(fetchCategoriesScreenAll())
        .then(async payload => {
          let list = extractProductCategories(payload);
          if (list.length === 0) {
            const fallbackPayload = await fetchAllCategories();
            list = extractProductCategories(fallbackPayload);
          }
          if (list.length > 0) {
            cachedProducts = { data: list, fetchedAt: Date.now() };
            if (active) setProductCategories(list);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, []);

  const fourColCardWidth = useMemo(
    () => (screenWidth - HORIZONTAL_PADDING * 2 - FOUR_COL_GAP * 3) / 4,
    [screenWidth],
  );

  const twoColCardWidth = useMemo(
    () => (screenWidth - HORIZONTAL_PADDING * 2 - TWO_COL_GAP) / 2,
    [screenWidth],
  );

  const productCircleSize = useMemo(
    () => Math.min(rs(64), Math.round(fourColCardWidth * 0.82)),
    [fourColCardWidth],
  );

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('Dashboard');
  }, [navigation]);

  const handleViewAllProducts = useCallback(() => {
    navigateToProductModule(navigation);
  }, [navigation]);

  const handleViewAllServices = useCallback(() => {
    navigateToServiceModule(navigation);
  }, [navigation]);

  const handleHealthPress = useCallback(
    (tile: TileDef<HealthTileId>) => {
      const nav = navigation as any;
      if (tile.id === 'labs') nav.navigate('LabStack', { screen: 'LabWidget', params: { title: 'Labs' } });
      else if (tile.id === 'wellness') nav.navigate('WellnessStack', { screen: 'WellnessHome' });
    },
    [navigation],
  );

  const handleServicePress = useCallback(
    (tile: TileDef<ServiceTileId>) => {
      if (tile.id === 'cleaning_restoration') {
        navigation.navigate('CleaningRestorationStack');
        return;
      }
      if (!(tile.id in SERVICE_KEYWORDS)) return;
      const config = SERVICE_KEYWORDS[tile.id as DiscoverServiceId];
      openServiceTile(navigation, serviceCategories, {
        label: tile.searchLabel,
        keywords: config.keywords,
        routeHint: config.routeHint,
      }).catch(() => {
        navigateToServiceModule(navigation, 'Home');
      });
    },
    [navigation, serviceCategories],
  );

  const handleProductPress = useCallback(
    (tile: TileDef<ProductTileId>) => {
      openProductTile(navigation, productCategories, {
        label: tile.searchLabel,
        keywords: PRODUCT_KEYWORDS[tile.id],
      }).catch(() => {
        navigateToProductModule(navigation, 'CategoriesScreen');
      });
    },
    [navigation, productCategories],
  );

  const handleTravelPress = useCallback(
    (tile: TileDef<TravelTileId>) => {
      if (tile.id === 'bus_booking') {
        navigation.navigate('Home', {
          screen: 'DineOutModule',
          params: { moduleName: 'DineOut' },
          moduleName: 'DineOut',
        });
      }
    },
    [navigation],
  );

  const handleDragActiveChange = useCallback((dragging: boolean) => {
    scrollViewRef.current?.setNativeProps?.({ scrollEnabled: !dragging });
    setIsDraggingAny(dragging);
  }, []);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const handleScrollLayout = useCallback((e: LayoutChangeEvent) => {
    viewportHeightRef.current = e.nativeEvent.layout.height;
  }, []);

  const handleContentSizeChange = useCallback((_w: number, h: number) => {
    contentHeightRef.current = h;
  }, []);

  const getScrollY = useCallback(() => scrollYRef.current, []);
  const getViewportHeight = useCallback(() => viewportHeightRef.current, []);

  const handleScrollByDelta = useCallback((deltaY: number): number => {
    const maxScroll = Math.max(0, contentHeightRef.current - viewportHeightRef.current);
    const prev = scrollYRef.current;
    const next = Math.max(0, Math.min(maxScroll, prev + deltaY));
    const applied = next - prev;
    if (applied !== 0) {
      scrollYRef.current = next;
      scrollViewRef.current?.scrollTo({ y: next, animated: false });
    }
    return applied;
  }, []);

  const commitLayoutUpdate = useCallback(
    (updater: (prev: ExploreLayoutConfig) => ExploreLayoutConfig) => {
      setLayoutConfig((prev) => {
        const next = updater(prev);
        saveExploreLayout(next, userId);
        return next;
      });
    },
    [userId],
  );

  const { moduleContent } = useModuleContent('mobile_dashboard', { refresh: true });
  const { slots: placements, sectionOrder } = useMemo(
    () => explorePlacements(moduleContent?.exploreOrder, layoutConfig.sectionOrder),
    [moduleContent?.exploreOrder, layoutConfig.sectionOrder],
  );

  const handleReorderSection = useCallback(
    (fromIndex: number, toIndex: number) => {
      commitLayoutUpdate((prev) => ({
        ...prev,
        sectionOrder: moveArrayItem(sectionOrder, fromIndex, toIndex),
      }));
    },
    [commitLayoutUpdate, sectionOrder],
  );

  const handleMoveTile = useCallback(
    (sectionId: ExploreSectionId, fromIndex: number, toIndex: number) => {
      commitLayoutUpdate((prev) => ({
        ...prev,
        tileOrder: {
          ...prev.tileOrder,
          [sectionId]: moveArrayItem(
            prev.tileOrder[sectionId],
            fromIndex,
            toIndex,
          ),
        },
      }));
    },
    [commitLayoutUpdate],
  );

  const orderedDiscoverServices = useMemo(
    () =>
      orderTilesById<ServiceTileId, TileDef<ServiceTileId>>(
        DISCOVER_SERVICES_TILES,
        layoutConfig.tileOrder.discover_services,
      ),
    [layoutConfig.tileOrder.discover_services],
  );

  const orderedDiscoverProducts = useMemo(
    () =>
      orderTilesById<ProductTileId, TileDef<ProductTileId>>(
        DISCOVER_PRODUCTS_TILES,
        layoutConfig.tileOrder.discover_products,
      ),
    [layoutConfig.tileOrder.discover_products],
  );

  const orderedEssentials = useMemo(
    () =>
      orderTilesById<ServiceTileId, TileDef<ServiceTileId>>(
        ESSENTIALS_TILES,
        layoutConfig.tileOrder.essentials,
      ),
    [layoutConfig.tileOrder.essentials],
  );

  const orderedHealth = useMemo(
    () =>
      orderTilesById<HealthTileId, TileDef<HealthTileId>>(
        DISCOVER_HEALTH_TILES,
        layoutConfig.tileOrder.discover_health,
      ),
    [layoutConfig.tileOrder.discover_health],
  );

  const orderedTravel = useMemo(
    () =>
      orderTilesById<TravelTileId, TileDef<TravelTileId>>(
        TRAVEL_PLAY_TILES,
        layoutConfig.tileOrder.travel_play,
      ),
    [layoutConfig.tileOrder.travel_play],
  );

  const buildDragConfig = useCallback(
    (sectionId: ExploreSectionId): ExploreRowDragConfig => ({
      sectionId,
      onMoveTile: handleMoveTile,
      onDragActiveChange: handleDragActiveChange,
    }),
    [handleDragActiveChange, handleMoveTile],
  );

  const top = placements.top ?? [];
  const renderTiles = useCallback(
    (
      sectionId: ExploreSectionId,
      _idx: number,
      dragTriggerProps: SectionDragTriggerProps,
    ) => {
      switch (sectionId) {
        case 'discover_services':
          return (
            <View>
              <SectionHeader
                title="Discover Services"
                isDark={isDark}
                onViewAll={handleViewAllServices}
                dragTriggerProps={dragTriggerProps}
              />
              <ServiceCardRow
                tiles={orderedDiscoverServices}
                cardWidth={fourColCardWidth}
                aspectRatio={95 / 64}
                isDark={isDark}
                onPressTile={handleServicePress}
                dragConfig={buildDragConfig('discover_services')}
              />
            </View>
          );

        case 'discover_products':
          return (
            <View>
              <SectionHeader
                title="Discover Products"
                isDark={isDark}
                onViewAll={handleViewAllProducts}
                dragTriggerProps={dragTriggerProps}
              />
              <ProductCircleRow
                tiles={orderedDiscoverProducts}
                colWidth={fourColCardWidth}
                circleSize={productCircleSize}
                isDark={isDark}
                onPressTile={handleProductPress}
                dragConfig={buildDragConfig('discover_products')}
              />
            </View>
          );

        case 'essentials':
          return (
            <View>
              <SectionHeader
                title="Essentials"
                isDark={isDark}
                dragTriggerProps={dragTriggerProps}
              />
              <ServiceCardRow
                tiles={orderedEssentials}
                navigableIds={['cleaning_restoration']}
                onPressTile={handleServicePress}
                cardWidth={fourColCardWidth}
                aspectRatio={92 / 102}
                isDark={isDark}
                dragConfig={buildDragConfig('essentials')}
              />
            </View>
          );

        case 'discover_health':
          return (
            <View>
              <SectionHeader
                title="Discover Health"
                isDark={isDark}
                dragTriggerProps={dragTriggerProps}
              />
              <HealthCardRow
                tiles={orderedHealth}
                cardWidth={fourColCardWidth}
                isDark={isDark}
                navigableIds={['labs', 'wellness']}
                onPressTile={handleHealthPress}
                dragConfig={buildDragConfig('discover_health')}
              />
            </View>
          );

        case 'travel_play':
          return (
            <View>
              <SectionHeader
                title="Travel & Play"
                isDark={isDark}
                dragTriggerProps={dragTriggerProps}
              />
              <TravelPlayRow
                tiles={orderedTravel}
                cardWidth={twoColCardWidth}
                isDark={isDark}
                navigableIds={['bus_booking']}
                onPressTile={handleTravelPress}
                dragConfig={buildDragConfig('travel_play')}
              />
            </View>
          );
      }
    },
    [
      buildDragConfig,
      fourColCardWidth,
      handleHealthPress,
      handleProductPress,
      handleServicePress,
      handleTravelPress,
      handleViewAllProducts,
      handleViewAllServices,
      isDark,
      orderedDiscoverProducts,
      orderedDiscoverServices,
      orderedEssentials,
      orderedHealth,
      orderedTravel,
      productCircleSize,
      twoColCardWidth,
    ],
  );

  const screenBg = isDark ? '#000000' : '#FFFFFF';
  const bottomPad = Math.max(insets.bottom, rs(12)) + rs(24);

  return (
    <View style={[styles.root, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#29041D"
        translucent
      />

      <ScrollView
        ref={scrollViewRef}
        style={[styles.scrollView, { backgroundColor: screenBg }]}
        contentContainerStyle={{ paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDraggingAny}
        onScroll={handleScroll}
        onLayout={handleScrollLayout}
        onContentSizeChange={handleContentSizeChange}
        scrollEventThrottle={16}
        bounces
      >
        <ExploreHeroBanner
          zone={top[0]}
          content={top[0] ? moduleContent?.[top[0]] : null}
          width={screenWidth}
          topInset={insets.top}
          onBack={handleBack}
          onStartEarning={handleViewAllProducts}
        />

        {top.slice(1).map(zone => <ExploreCampaignBanner key={zone} zone={zone} content={moduleContent?.[zone]} />)}

        <DraggableSectionList
          sectionOrder={sectionOrder}
          isDark={isDark}
          sectionGap={SECTION_GAP}
          getScrollY={getScrollY}
          getViewportHeight={getViewportHeight}
          onRequestScrollBy={handleScrollByDelta}
          onReorderSection={handleReorderSection}
          onDragActiveChange={handleDragActiveChange}
          renderSection={(id, index, trigger) => (
            <View>
              {renderTiles(id, index, trigger)}
              {placements[id]?.map(zone => <ExploreCampaignBanner key={zone} zone={zone} content={moduleContent?.[zone]} />)}
            </View>
          )}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
});

export default ExploreModule;
