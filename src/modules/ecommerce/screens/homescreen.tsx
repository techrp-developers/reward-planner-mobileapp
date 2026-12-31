import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  InteractionManager,
  RefreshControl,
  StyleSheet,
  View,
  ViewToken,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import CategoriesSection from '../components/home/categories_section';
import FestivalHome from '../../common/cms/FestivalHome';
import ShopByStyle from '../components/home/ShopByStyle';
import HomeSectionSkeleton from '../components/home/HomeSectionSkeleton';
import { TAB_BAR_HEIGHT } from '../../../bottombar/BottomTabs';
import { useAuth } from '../../common/auth/context/AuthContext';
import { useAppTheme } from '../../../theme/ThemeContext';
import { useDashboardLayout } from '../../common/cms/useDashboardLayout';
import type { EcommerceDashboardSectionKey } from '../../common/cms/dashboardLayout';
import { resolvedContentQueryKey } from '../../common/cms/useModuleContent';
import ShoppingAds from '../../ads/ShoppingAds';
import { EMPLOYEE_OFFERS_QUERY_ROOT } from '../../ads/queryKeys';
import { useNavbarScroll } from '../../../navbar/NavbarScrollContext';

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

// Employee ads size themselves and render nothing when there are none, so they
// stay outside the CMS layout, skeleton and prefetch bookkeeping.
type HomeSection = {
  key: SectionKey | 'employeeAds';
};

const ECOMMERCE_SECTION_KEYS: readonly SectionKey[] = [
  'homeBanner', 'categories', 'shopByStyle', 'bestSeller', 'topRated', 'offerHome', 'newArrivals',
  'mostView', 'recommended', 'features', 'recent', 'productCategory',
];

const INITIAL_VISIBLE_SECTIONS = ['homeBanner', 'categories', 'shopByStyle', 'bestSeller'] as const;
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
      return <><LazySection sectionKey={sectionKey}><LazyHomeBanner /></LazySection><FestivalHome module="product" /></>;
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
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refreshContent = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: resolvedContentQueryKey }, { cancelRefetch: false }),
        queryClient.invalidateQueries({ queryKey: EMPLOYEE_OFFERS_QUERY_ROOT }, { cancelRefetch: false }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);
  const layout = useDashboardLayout('ecommerce', ECOMMERCE_SECTION_KEYS);
  const homeSections = useMemo<HomeSection[]>(() => {
    const sections: HomeSection[] = [{ key: 'homeBanner' }];
    for (const key of ['categories', 'shopByStyle', 'bestSeller'] as const) {
      if (layout.sections.some(section => section.key === key)) sections.push({ key });
    }
    sections.push({ key: 'employeeAds' });
    return sections.concat(
      layout.sections
        .filter(({ key }) => !['categories', 'homeBanner', 'shopByStyle', 'bestSeller'].includes(key))
        .map(({ key }) => ({ key: key as SectionKey })),
    );
  }, [layout.sections]);
  const { onScroll, headerHeight } = useNavbarScroll();
  // Categories stays pinned under the module tabs while the rest scrolls.
  const stickyHeaderIndices = useMemo(() => {
    const index = homeSections.findIndex(({ key }) => key === 'categories');
    return index >= 0 ? [index] : undefined;
  }, [homeSections]);
  const homeSectionKeys = useMemo(
    () => homeSections.flatMap(({ key }) => (key === 'employeeAds' ? [] : [key])),
    [homeSections],
  );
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
        if (!key || key === 'employeeAds') return;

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
    ({ item }: { item: HomeSection }) => (item.key === 'employeeAds' ? <ShoppingAds /> : (
      <SectionContent
        sectionKey={item.key}
        isReady={readySections.has(item.key)}
      />
    )),
    [readySections]
  );
  const keyExtractor = useCallback((item: HomeSection) => item.key, []);

  return (
    <ThemedHomeSurface>
      <Animated.FlatList
        style={styles.feed}
        data={homeSections}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        stickyHeaderIndices={stickyHeaderIndices}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingTop: headerHeight }]}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        updateCellsBatchingPeriod={48}
        windowSize={5}
        removeClippedSubviews={false}
        refreshControl={<RefreshControl progressViewOffset={headerHeight} refreshing={refreshing} onRefresh={refreshContent} />}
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
  feed: { flex: 1 },
  listContent: {
    paddingBottom: 0,
  },
  footerSpacer: {
    height: TAB_BAR_HEIGHT + 16,
  },
});
