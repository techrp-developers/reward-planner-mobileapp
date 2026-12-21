import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../../theme/ThemeContext';
import { rs } from '../../../utils/responsive';
import { getAllServiceCategories } from '../../services/api/ServiceAPI';
import {
  fetchAllCategories,
  fetchCategoriesScreenAll,
} from '../../ecommerce/api/ProductApi';
import {
  DISCOVER_HEALTH_TILES,
  DISCOVER_PRODUCTS_TILES,
  DISCOVER_SERVICES_TILES,
  ESSENTIALS_TILES,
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
  type HealthTileId,
  type ProductTileId,
  type ServiceTileId,
  type TileDef,
  type TravelTileId,
} from './ExploreSections';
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
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const [serviceCategories, setServiceCategories] = useState<ServiceCategoryRecord[]>(
    () => (cachedServices && Date.now() - cachedServices.fetchedAt < CACHE_TTL_MS ? cachedServices.data : []),
  );
  const [productCategories, setProductCategories] = useState<ProductCategoryRecord[]>(
    () => (cachedProducts && Date.now() - cachedProducts.fetchedAt < CACHE_TTL_MS ? cachedProducts.data : []),
  );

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

  const handleStartEarning = useCallback(() => {
    navigateToProductModule(navigation);
  }, [navigation]);

  const handleViewAllServices = useCallback(() => {
    navigateToServiceModule(navigation);
  }, [navigation]);

  const handleViewAllProducts = useCallback(() => {
    navigateToProductModule(navigation, 'CategoriesScreen');
  }, [navigation]);

  const handleServicePress = useCallback(
    (tile: TileDef<ServiceTileId>) => {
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

  const handleHealthPress = useCallback(
    (tile: TileDef<HealthTileId>) => {
      if (tile.id === 'labs') {
        navigation.navigate('LabStack', {
          screen: 'LabWidget',
          params: { title: 'Labs' },
        });
        return;
      }
      if (tile.id === 'wellness') {
        navigation.navigate('WellnessStack', { screen: 'WellnessHome' });
      }
    },
    [navigation],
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

  const screenBg = isDark ? '#000000' : '#FFFFFF';
  const dividerColor = isDark ? '#1A1A1F' : '#ECEEF2';
  const bottomPad = Math.max(insets.bottom, rs(12)) + rs(24);

  return (
    <View style={[styles.root, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#29041D"
        translucent
      />

      <ScrollView
        style={[styles.scrollView, { backgroundColor: screenBg }]}
        contentContainerStyle={{ paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <ExploreHeroBanner
          width={screenWidth}
          topInset={insets.top}
          onBack={handleBack}
          onStartEarning={handleStartEarning}
        />

        {/* Discover Services */}
        <View style={styles.sectionServices}>
          <SectionHeader
            title="Discover Services"
            isDark={isDark}
            onViewAll={handleViewAllServices}
          />
          <ServiceCardRow
            tiles={DISCOVER_SERVICES_TILES}
            cardWidth={fourColCardWidth}
            aspectRatio={95 / 64}
            isDark={isDark}
            onPressTile={handleServicePress}
          />
        </View>

        {/* Essentials */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Essentials"
            isDark={isDark}
            showStaticViewAll
          />
          <ServiceCardRow
            tiles={ESSENTIALS_TILES}
            cardWidth={fourColCardWidth}
            aspectRatio={92 / 102}
            isDark={isDark}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: dividerColor }]} />

        {/* Discover Products */}
        <View style={styles.sectionProducts}>
          <SectionHeader
            title="Discover Products"
            isDark={isDark}
            onViewAll={isDark ? handleViewAllProducts : undefined}
          />
          <ProductCircleRow
            tiles={DISCOVER_PRODUCTS_TILES}
            colWidth={fourColCardWidth}
            circleSize={productCircleSize}
            isDark={isDark}
            onPressTile={handleProductPress}
          />
        </View>

        {/* Discover Health */}
        <View style={styles.sectionHealth}>
          <SectionHeader title="Discover Health" isDark={isDark} />
          <HealthCardRow
            tiles={DISCOVER_HEALTH_TILES}
            cardWidth={fourColCardWidth}
            isDark={isDark}
            navigableIds={['labs', 'wellness']}
            onPressTile={handleHealthPress}
          />
        </View>

        {/* Travel & Play */}
        <View style={styles.sectionTravel}>
          <SectionHeader title="Travel & Play" isDark={isDark} />
          <TravelPlayRow
            tiles={TRAVEL_PLAY_TILES}
            cardWidth={twoColCardWidth}
            isDark={isDark}
            navigableIds={['bus_booking']}
            onPressTile={handleTravelPress}
          />
        </View>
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
  sectionServices: {
    marginTop: rs(18),
  },
  sectionBlock: {
    marginTop: rs(20),
  },
  divider: {
    height: 1,
    width: '100%',
    marginTop: rs(18),
    marginBottom: rs(16),
  },
  sectionProducts: {
    marginTop: 0,
  },
  sectionHealth: {
    marginTop: rs(20),
  },
  sectionTravel: {
    marginTop: rs(22),
  },
});

export default ExploreModule;
