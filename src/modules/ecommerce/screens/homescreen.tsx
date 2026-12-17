import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  InteractionManager,
  RefreshControl,
  StyleSheet,
  View,
  ViewToken,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../navigation/types';
import CategoriesSection from '../components/home/categories_section';
import ShopByStyle from '../components/home/ShopByStyle';
import HomeSectionSkeleton from '../components/home/HomeSectionSkeleton';
import { TAB_BAR_HEIGHT } from '../../../bottombar/BottomTabs';
import { useAuth } from '../../common/auth/context/AuthContext';
import { useAppTheme } from '../../../theme/ThemeContext';
import { useDashboardLayout } from '../../common/cms/useDashboardLayout';
import type { EcommerceDashboardSectionKey } from '../../common/cms/dashboardLayout';
import { useNavbarScroll } from '../../../navbar/NavbarScrollContext';
import { resolvedContentQueryKey } from '../../common/cms/useModuleContent';

// Keep only the immediately visible categories in the cold-open
// bundle. Every lower section is evaluated only when FlatList reaches it.
const LazyBestSeller = React.lazy(() =>
  Promise.resolve({ default: require('../components/Promotion/BestSeller').default }),
);
const LazyTopRated = React.lazy(() =>
  Promise.resolve({ default: require('../components/Promotion/TopRated').default }),
);
const LazyOfferHome = React.lazy(() =>
  Promise.resolve({ default: require('../components/home/OfferHome').default }),
);
const LazyHomeBanner = React.lazy(() =>
  Promise.resolve({ default: require('../components/home/HomeBanner').default }),
);
const LazyNewArrivals = React.lazy(() =>
  Promise.resolve({ default: require('../components/Promotion/NewArrivals').default }),
);
const LazyMostView = React.lazy(() =>
  Promise.resolve({ default: require('../components/Promotion/MostView').default }),
);
const LazyRecommendedProducts = React.lazy(() =>
  Promise.resolve({ default: require('../components/Promotion/RecommendedProducts').default }),
);
const LazyFeaturesProduct = React.lazy(() =>
  Promise.resolve({ default: require('../components/home/featuresProduct').default }),
);
const LazyRecentProduct = React.lazy(() =>
  Promise.resolve({ default: require('../components/Promotion/RecentProduct').default }),
);
const LazyProductCategory = React.lazy(() =>
  Promise.resolve({ default: require('./ProductCategoriesScreen').default }),
);

type SectionKey = EcommerceDashboardSectionKey;

type HomeSection = {
  key: SectionKey;
};

const ECOMMERCE_SECTION_KEYS: readonly SectionKey[] = [
  'homeBanner', 'categories', 'shopByStyle', 'bestSeller', 'topRated', 'offerHome', 'newArrivals',
  'mostView', 'recommended', 'features', 'recent', 'productCategory',
];

const INITIAL_VISIBLE_SECTIONS = ['homeBanner', 'categories'] as const;
const INITIAL_VISIBLE_SECTION_SET = new Set<SectionKey>(INITIAL_VISIBLE_SECTIONS);
const SECTION_RENDER_AHEAD = 1;
// Data is requested further ahead than UI is mounted, so it has usually
// arrived by the time a section scrolls into view.
const SECTION_PREFETCH_AHEAD = 3;

const SECTION_HEIGHTS: Record<SectionKey, number> = {
  categories: 260,
  shopByStyle: 230,
  homeBanner: 180,
  bestSeller: 360,
  topRated: 360,
  offerHome: 430,
  newArrivals: 360,
  mostView: 360,
  recommended: 360,
  features: 620,
  recent: 360,
  productCategory: 720,
};

const SECTION_PREFETCHERS: Partial<Record<SectionKey, () => Promise<unknown>>> = {
  categories: () => {
    const { prefetchCategoriesSection } = require('../components/home/categories_section');
    return prefetchCategoriesSection();
  },
  homeBanner: () => {
    const { prefetchHomeBannerSection } = require('../components/home/HomeBanner');
    return prefetchHomeBannerSection();
  },
  bestSeller: () => {
    const { prefetchBestSellerSection } = require('../components/Promotion/BestSeller');
    return prefetchBestSellerSection();
  },
  topRated: () => {
    const { prefetchTopRatedSection } = require('../components/Promotion/TopRated');
    return prefetchTopRatedSection();
  },
  offerHome: () => {
    const { prefetchOfferHomeSection } = require('../components/home/OfferHome');
    return prefetchOfferHomeSection();
  },
  newArrivals: () => {
    const { prefetchNewArrivalsSection } = require('../components/Promotion/NewArrivals');
    return prefetchNewArrivalsSection();
  },
  mostView: () => {
    const { prefetchMostViewSection } = require('../components/Promotion/MostView');
    return prefetchMostViewSection();
  },
  features: () => {
    const { prefetchFeaturesProductSection } = require('../components/home/featuresProduct');
    return prefetchFeaturesProductSection();
  },
  productCategory: () => {
    const { prefetchProductCategoriesSection } = require('./ProductCategoriesScreen');
    return prefetchProductCategoriesSection();
  },
};

const buildRecommendedPrefetcher = (userId?: number | string) => {
  if (!userId) return undefined;
  return () => {
    const { prefetchRecommendedSection } = require('../components/Promotion/RecommendedProducts');
    return prefetchRecommendedSection(Number(userId));
  };
};

const buildRecentPrefetcher = (userId?: number | string) => {
  if (!userId) return undefined;
  return () => {
    const { prefetchRecentProductSection } = require('../components/Promotion/RecentProduct');
    return prefetchRecentProductSection(Number(userId));
  };
};

const MemoCategoriesSection = React.memo(CategoriesSection);

const placeHomeBannerAboveCategories = (sections: HomeSection[]): HomeSection[] => {
  const withoutBanner = sections.filter((section) => section.key !== 'homeBanner');
  const banner = sections.find((section) => section.key === 'homeBanner') ?? { key: 'homeBanner' as const };
  const categoriesIndex = withoutBanner.findIndex((section) => section.key === 'categories');

  if (categoriesIndex < 0) {
    return [banner, ...withoutBanner];
  }

  const nextSections = [...withoutBanner];
  nextSections.splice(categoriesIndex, 0, banner);
  return nextSections;
};

const SectionSkeleton = React.memo(function SectionSkeleton({
  sectionKey,
}: {
  sectionKey: SectionKey;
}) {
  return <HomeSectionSkeleton height={SECTION_HEIGHTS[sectionKey]} />;
});

const LazySection = React.memo(function LazySection({
  sectionKey,
  children,
}: {
  sectionKey: SectionKey;
  children: React.ReactNode;
}) {
  return (
  <React.Suspense fallback={<SectionSkeleton sectionKey={sectionKey} />}>
    {children}
  </React.Suspense>
  );
});

const HomeSectionLoader = React.memo(function HomeSectionLoader({
  sectionKey,
}: {
  sectionKey: SectionKey;
}) {
  switch (sectionKey) {
    case 'homeBanner':
      return <LazySection sectionKey={sectionKey}><LazyHomeBanner /></LazySection>;
    case 'categories':
      return <MemoCategoriesSection />;
    case 'shopByStyle':
      return <ShopByStyle />;
    case 'bestSeller':
      return <LazySection sectionKey={sectionKey}><LazyBestSeller /></LazySection>;
    case 'topRated':
      return <LazySection sectionKey={sectionKey}><LazyTopRated /></LazySection>;
    case 'offerHome':
      return <LazySection sectionKey={sectionKey}><LazyOfferHome /></LazySection>;
    case 'newArrivals':
      return <LazySection sectionKey={sectionKey}><LazyNewArrivals /></LazySection>;
    case 'mostView':
      return <LazySection sectionKey={sectionKey}><LazyMostView /></LazySection>;
    case 'recommended':
      return <LazySection sectionKey={sectionKey}><LazyRecommendedProducts /></LazySection>;
    case 'features':
      return <LazySection sectionKey={sectionKey}><LazyFeaturesProduct /></LazySection>;
    case 'recent':
      return <LazySection sectionKey={sectionKey}><LazyRecentProduct /></LazySection>;
    case 'productCategory':
      return <LazySection sectionKey={sectionKey}><LazyProductCategory /></LazySection>;
    default:
      return null;
  }
});

const ViewportRenderer = React.memo(function ViewportRenderer({
  sectionKey,
  shouldRender,
}: {
  sectionKey: SectionKey;
  shouldRender: boolean;
}) {
  if (!shouldRender) {
    return <SectionSkeleton sectionKey={sectionKey} />;
  }

  return <HomeSectionLoader sectionKey={sectionKey} />;
});

const SectionContent = React.memo(({
  sectionKey,
  isReady,
}: {
  sectionKey: SectionKey;
  isReady: boolean;
}) => {
  return <ViewportRenderer sectionKey={sectionKey} shouldRender={isReady} />;
});

SectionContent.displayName = 'SectionContent';

const ListFooterSpacer = React.memo(() => <View style={styles.footerSpacer} />);

ListFooterSpacer.displayName = 'HomeListFooterSpacer';

const ThemedHomeSurface = React.memo(function ThemedHomeSurface({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  return <View style={[styles.container, { backgroundColor: theme.background }]}>{children}</View>;
});

function HomeScreen() {
  const previewNavigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const openedOrderPreview = useRef(false);

  // Temporary design preview: open once on home load, without creating an order.
  useEffect(() => {
    if (!__DEV__ || openedOrderPreview.current) return;
    const task = InteractionManager.runAfterInteractions(() => {
      openedOrderPreview.current = true;
      previewNavigation.navigate('OrderConfirm', { preview: true });
    });
    return () => task.cancel();
  }, [previewNavigation]);
  const { isAuthenticated, user } = useAuth();
  const { onScroll } = useNavbarScroll();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refreshContent = useCallback(async () => {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: resolvedContentQueryKey }, { cancelRefetch: false });
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);
  const layout = useDashboardLayout('ecommerce', ECOMMERCE_SECTION_KEYS);
  const homeSections = useMemo<HomeSection[]>(
    () =>
      placeHomeBannerAboveCategories(
        layout.sections.map(({ key }) => ({ key: key as SectionKey })),
      ),
    [layout.sections],
  );
  const homeSectionKeys = useMemo(() => homeSections.map(({ key }) => key), [homeSections]);
  const [readySections, setReadySections] = useState<Set<SectionKey>>(
    () => new Set(INITIAL_VISIBLE_SECTION_SET),
  );
  const pendingReadySections = useRef<Set<SectionKey>>(new Set(INITIAL_VISIBLE_SECTION_SET));
  const prefetchedSections = useRef<Set<SectionKey>>(new Set());

  const markSectionsReady = useCallback((keys: SectionKey[]) => {
    const keysToAdd = keys.filter((key) => !pendingReadySections.current.has(key));
    if (keysToAdd.length === 0) return;

    keysToAdd.forEach((key) => {
      pendingReadySections.current.add(key);
    });

    InteractionManager.runAfterInteractions(() => {
      setReadySections((previous) => {
        const next = new Set(previous);
        keysToAdd.forEach((key) => next.add(key));
        return next;
      });
    });
  }, []);

  const userId = user?.user_id;
  const sectionPrefetchers = useMemo(() => {
    const next = {
      ...SECTION_PREFETCHERS,
    };
    const recommendedPrefetcher = buildRecommendedPrefetcher(userId);
    const recentPrefetcher = buildRecentPrefetcher(userId);

    if (recommendedPrefetcher) next.recommended = recommendedPrefetcher;
    if (recentPrefetcher) next.recent = recentPrefetcher;

    return next;
  }, [userId]);

  // Sections are independent of each other, so their requests run side by side;
  // one slow endpoint must not hold back the sections after it.
  const prefetchSections = useCallback(
    (keys: SectionKey[]) => {
      keys.forEach((key) => {
        const prefetch = sectionPrefetchers[key];
        if (!prefetch || prefetchedSections.current.has(key)) return;

        prefetchedSections.current.add(key);
        Promise.resolve()
          .then(prefetch)
          .catch(() => prefetchedSections.current.delete(key));
      });
    },
    [sectionPrefetchers],
  );

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: Array<ViewToken> }) => {
      const keysToRender = new Set<SectionKey>();
      const keysToPrefetch = new Set<SectionKey>();

      viewableItems.forEach((entry) => {
        const key = (entry.item as HomeSection | undefined)?.key;
        if (!key) return;

        const startIndex = homeSectionKeys.indexOf(key);
        homeSectionKeys.slice(startIndex, startIndex + SECTION_RENDER_AHEAD + 1).forEach((sectionKey) => {
          keysToRender.add(sectionKey);
        });
        homeSectionKeys.slice(startIndex, startIndex + SECTION_PREFETCH_AHEAD + 1).forEach((sectionKey) => {
          keysToPrefetch.add(sectionKey);
        });
      });

      const sectionsToRender = Array.from(keysToRender);
      prefetchSections(Array.from(keysToPrefetch));
      markSectionsReady(sectionsToRender);
    },
    [prefetchSections, homeSectionKeys, markSectionsReady],
  );

  useEffect(() => {
    prefetchSections(['homeBanner', 'categories', 'bestSeller', 'topRated']);
  }, [prefetchSections, isAuthenticated]);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 8,
    minimumViewTime: 80,
  }).current;

  const renderItem = useCallback(
    ({ item }: { item: HomeSection }) => (
      <SectionContent
        sectionKey={item.key}
        isReady={readySections.has(item.key)}
      />
    ),
    [readySections]
  );
  const keyExtractor = useCallback((item: HomeSection) => item.key, []);

  return (
    <ThemedHomeSurface>
      <FlatList
        data={homeSections}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        updateCellsBatchingPeriod={48}
        windowSize={5}
        removeClippedSubviews={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshContent} />}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        ListFooterComponent={ListFooterSpacer}
      />
    </ThemedHomeSurface>
  );
}

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContent: {
    paddingBottom: 0,
  },
  footerSpacer: {
    height: TAB_BAR_HEIGHT + 16,
  },
});
