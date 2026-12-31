import React, { memo, useMemo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { TAB_BAR_HEIGHT } from '../../../../bottombar/BottomTabs';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import PromotionalBanner from '../../../ecommerce/components/home/PromotionalBanner';
import OffersBanner from '../../../ecommerce/components/home/OffersBanner';
import { ServiceHomeOrderProvider, useServiceHomeOrder } from '../../context/ServiceHomeDragContext';
import { useServiceHomeDragController } from '../../hooks/useServiceHomeDragController';
import type { HomeRenderer, HomeSection, SectionOf, ServiceHomeLayout } from '../../types/ServiceHomeTypes';
import { isServiceBannerRenderer } from '../../utils/serviceHomeLayoutPrefs';
import { useServicesTheme } from '../../utils/useServicesTheme';
import BannerSliderManual from './BannerSliderManual';
import BundleService from './BundleService';
import { DraggableServiceSectionList } from './DraggableServiceSectionList';
import ExclusiveOffers from './ExclusiveOffers';
import { HOME_SECTION_GAP } from './HomeSectionHeader';
import MostBookedServices from './MostBookedServices';
import QuickServices from './QuickServices';
import ServicesHome from './ServicesHome';

const PromotionalPlacement = ({ section }: { section: SectionOf<'promotional_banner'> }) => {
  const { insideDragHost } = useServiceHomeOrder();
  return (
    <View style={!insideDragHost ? styles.cmsPlacement : undefined}>
      <PromotionalBanner module="service" zone="promotional_banner" content={section.content} />
    </View>
  );
};

const BrandPromotionalPlacement = ({ section }: { section: SectionOf<'brand_promotional_banner'> }) => {
  const { insideDragHost } = useServiceHomeOrder();
  return (
    <View style={!insideDragHost ? styles.cmsPlacement : undefined}>
      <PromotionalBanner module="service" zone="brand_promotional_banner" content={section.content} />
    </View>
  );
};

const OffersPlacement = ({ section }: { section: SectionOf<'offers_banner'> }) => {
  const { insideDragHost } = useServiceHomeOrder();
  return (
    <View style={!insideDragHost ? styles.cmsPlacement : undefined}>
      <OffersBanner module="service" moduleContent={{ offers_banner: section.content }} />
    </View>
  );
};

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

export const HomeSectionView = memo(function HomeSectionView({ section }: { section: HomeSection }) {
  const Renderer = SECTION_RENDERERS[section.renderer] as React.ComponentType<{ section: HomeSection }> | undefined;
  if (!Renderer) return null;
  return (
    <SectionBoundary sectionKey={section.section_key} section={section}>
      <Renderer section={section} />
    </SectionBoundary>
  );
});

type Props = {
  layout: ServiceHomeLayout;
  refreshing: boolean;
  onRefresh: () => void;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/**
 * Renders the published sections with long-press drag-and-drop on movable
 * sections and service items while keeping all banner placements pinned.
 */
function DynamicServiceHome({ layout, refreshing, onRefresh, onScroll }: Props) {
  const { colors, isDark } = useServicesTheme();
  // The floating tab bar (with its RP button) plus the device's bottom inset, measured once.
  const tabsInset = useBottomTabsInset();
  const contentStyle = useMemo(() => ({ paddingBottom: Math.max(tabsInset, TAB_BAR_HEIGHT) + 24 }), [tabsInset]);

  const {
    orderedItems: orderedSections,
    scrollViewRef,
    orderContextValue,
    scrollViewProps,
    sectionListProps,
  } = useServiceHomeDragController({
    items: layout.sections,
    getKey: (section) => section.section_key,
    isPinned: (section) => isServiceBannerRenderer(section.renderer),
    isDark,
    onScroll,
  });

  const slots = useMemo(
    () =>
      orderedSections.map((section) => ({
        key: section.section_key,
        pinned: isServiceBannerRenderer(section.renderer),
        render: () => <HomeSectionView section={section} />,
      })),
    [orderedSections],
  );

  return (
    <ServiceHomeOrderProvider value={orderContextValue}>
      <ScrollView
        ref={scrollViewRef}
        testID="service-home-dynamic"
        style={styles.list}
        contentContainerStyle={contentStyle}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
        {...scrollViewProps}
      >
        {slots.length === 0 ? (
          <Text style={[styles.empty, { color: colors.muted }]}>No services to show right now. Pull down to refresh.</Text>
        ) : (
          <DraggableServiceSectionList
            slots={slots}
            sectionGap={HOME_SECTION_GAP}
            topPadding={12}
            {...sectionListProps}
          />
        )}
      </ScrollView>
    </ServiceHomeOrderProvider>
  );
}

export default memo(DynamicServiceHome);

const styles = StyleSheet.create({
  // Transparent: the screen supplies the white canvas.
  list: { backgroundColor: 'transparent' },
  cmsPlacement: { marginTop: HOME_SECTION_GAP },
  empty: { textAlign: 'center', marginTop: 64, paddingHorizontal: 32, fontSize: 14 },
});
