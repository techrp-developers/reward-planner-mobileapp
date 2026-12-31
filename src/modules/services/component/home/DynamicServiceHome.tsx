import FestivalHome from '../../../common/cms/FestivalHome';
import EmployeeAds from '../../../ads/EmployeeAds';
import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useNavbarScroll } from '../../../../navbar/NavbarScrollContext';
import { TAB_BAR_HEIGHT } from '../../../../bottombar/BottomTabs';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import PromotionalBanner from '../../../ecommerce/components/home/PromotionalBanner';
import OffersBanner from '../../../ecommerce/components/home/OffersBanner';
import type { HomeRenderer, HomeSection, SectionOf, ServiceHomeLayout } from '../../types/ServiceHomeTypes';
import { useServicesTheme } from '../../utils/useServicesTheme';
import BannerSliderManual from './BannerSliderManual';
import BundleService from './BundleService';
import ExclusiveOffers from './ExclusiveOffers';
import { HOME_SECTION_GAP } from './HomeSectionHeader';
import MostBookedServices from './MostBookedServices';
import QuickServices from './QuickServices';
import ServicesHome from './ServicesHome';
import StickyCategoryBar from './StickyCategoryBar';

const PromotionalPlacement = ({ section }: { section: SectionOf<'promotional_banner'> }) => (
  <View style={styles.cmsPlacement}>
    <PromotionalBanner module="service" zone="promotional_banner" content={section.content} peek />
  </View>
);

const BrandPromotionalPlacement = ({ section }: { section: SectionOf<'brand_promotional_banner'> }) => (
  <View style={styles.cmsPlacement}>
    <PromotionalBanner module="service" zone="brand_promotional_banner" content={section.content} />
  </View>
);

const OffersPlacement = ({ section }: { section: SectionOf<'offers_banner'> }) => (
  <View style={styles.cmsPlacement}>
    <OffersBanner module="service" moduleContent={{ offers_banner: section.content }} />
  </View>
);

/**
 * Backend renderer → existing component. CMS placements receive the content
 * already resolved in the layout, so nothing is fetched twice.
 */
export const SECTION_RENDERERS: { [R in HomeRenderer]: React.ComponentType<{ section: SectionOf<R> }> } = {
  banner_carousel: BannerSliderManual,
  category_grid: ServicesHome,
  quick_picks_grid: QuickServices,
  service_offer_cards: MostBookedServices,
  service_carousel: ExclusiveOffers,
  bundle_horizontal_cards: BundleService,
  promotional_banner: PromotionalPlacement,
  brand_promotional_banner: BrandPromotionalPlacement,
  offers_banner: OffersPlacement,
};

type BoundaryProps = { sectionKey: string; section: HomeSection; children: React.ReactNode };
type BoundaryState = { failed: boolean; section: HomeSection };

/**
 * Keeps one broken section from taking down the rest of the screen. The
 * failure is tied to the section data that caused it: when a refresh delivers
 * new data for the section, it gets another chance to render.
 */
class SectionBoundary extends React.Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { failed: false, section: props.section };
  }

  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState): Partial<BoundaryState> | null {
    return props.section !== state.section ? { failed: false, section: props.section } : null;
  }

  static getDerivedStateFromError(): Partial<BoundaryState> {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    __DEV__ && console.warn(`[ServiceHome] section "${this.props.sectionKey}" failed to render`, error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const HomeSectionView = memo(function HomeSectionView({ section, showCleaning = false }: { section: HomeSection; showCleaning?: boolean }) {
  const Renderer = SECTION_RENDERERS[section.renderer] as React.ComponentType<{ section: HomeSection }> | undefined;
  if (!Renderer) return null;
  return (
    <SectionBoundary sectionKey={section.section_key} section={section}>
      {section.renderer === 'category_grid'
        ? <ServicesHome section={section} showCleaning={showCleaning} />
        : <Renderer section={section} />}
    </SectionBoundary>
  );
});

type Props = {
  layout: ServiceHomeLayout;
  refreshing: boolean;
  onRefresh: () => void;
};

/** Renders the published sections in exactly the order the server returned. */
function DynamicServiceHome({ layout, refreshing, onRefresh }: Props) {
  const { colors } = useServicesTheme();
  // The floating tab bar (with its RP button) plus the device's bottom inset, measured once.
  const tabsInset = useBottomTabsInset();
  const contentStyle = useMemo(() => ({ paddingBottom: Math.max(tabsInset, TAB_BAR_HEIGHT) + 24 }), [tabsInset]);
  const firstGrid = layout.sections.find(section => section.renderer === 'category_grid');
  const { scrollY, onScroll, headerHeight } = useNavbarScroll();
  const [gridBottom, setGridBottom] = useState(0);
  // Each section reports its height; the grid's bottom edge is the sum of
  // every section up to and including it (row onLayout y is row-relative).
  const gridIndex = firstGrid ? layout.sections.indexOf(firstGrid) : -1;
  const heights = useRef<Record<string, number>>({});
  const onSectionLayout = useCallback((key: string, height: number) => {
    heights.current[key] = height;
    if (gridIndex < 0) return;
    let total = 0;
    for (let i = 0; i <= gridIndex; i += 1) {
      const h = heights.current[layout.sections[i].section_key];
      if (h === undefined) return;
      total += h;
    }
    setGridBottom(total);
  }, [gridIndex, layout.sections]);
  const stickyItems = useMemo(
    () => (firstGrid && firstGrid.renderer === 'category_grid' ? firstGrid.items : []),
    [firstGrid],
  );

  const renderItem = useCallback(({ item }: { item: HomeSection }) => (
    <View onLayout={(e) => onSectionLayout(item.section_key, e.nativeEvent.layout.height)}>
      {item === layout.sections[0] && <FestivalHome module="service" />}
      <HomeSectionView section={item} />
    </View>
  ), [firstGrid, onSectionLayout, layout.sections]);

  return (
    <View style={styles.root}>
    <Animated.FlatList
      testID="service-home-dynamic"
      style={styles.list}
      data={layout.sections}
      renderItem={renderItem}
      keyExtractor={(section) => section.section_key}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[contentStyle, { paddingTop: headerHeight }]}
      initialNumToRender={3}
      maxToRenderPerBatch={2}
      windowSize={7}
      removeClippedSubviews={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl progressViewOffset={headerHeight} refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
      ListFooterComponent={
        <EmployeeAds
          placement="services"
          topInset={headerHeight}
          bottomInset={TAB_BAR_HEIGHT}
          shownElsewhere={new Set(layout.sections.flatMap(section =>
            'content' in section && section.content
              ? [(section.renderer === 'offers_banner' ? 'offer:' : 'banner:') + section.content.content_id]
              : [],
          ))}
        />
      }
      ListEmptyComponent={
        <Text style={[styles.empty, { color: colors.muted }]}>No services to show right now. Pull down to refresh.</Text>
      }
    />
    {gridBottom > 0 ? (
      <StickyCategoryBar items={stickyItems} scrollY={scrollY} showAt={headerHeight + gridBottom - 60} />
    ) : null}
    </View>
  );
}

export default memo(DynamicServiceHome);

const styles = StyleSheet.create({
  // Transparent: the screen supplies the white canvas.
  root: { flex: 1 },
  list: { backgroundColor: 'transparent' },
  cmsPlacement: { marginTop: HOME_SECTION_GAP },
  empty: { textAlign: 'center', marginTop: 64, paddingHorizontal: 32, fontSize: 14 },
});
