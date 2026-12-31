import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';

import Banner from '../constant/Banner';
import ServicesHome from '../home/ServicesHome';
import BannerSliderManual from '../home/BannerSliderManual';
import MostBookedServices from '../home/MostBookedServices';
import QuickServices from '../home/QuickServices';
import BundleService from '../home/BundleService';
import ExclusiveOffers from '../home/ExclusiveOffers';
import ServiceCampaigns from '../home/ServiceCampaigns';
import PromotionalBanner from '../../../ecommerce/components/home/PromotionalBanner';
import OffersBanner from '../../../ecommerce/components/home/OffersBanner';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { useNavbarScroll } from '../../../../navbar/NavbarScrollContext';
import { useModuleContent } from '../../../common/cms/useModuleContent';
import ModuleSkeleton from '../../../common/components/ModuleSkeleton';
import DynamicServiceHome from '../home/DynamicServiceHome';
import { DraggableServiceSectionList } from '../home/DraggableServiceSectionList';
import { HOME_COLORS, HOME_SECTION_GAP } from '../home/HomeSectionHeader';
import { ServiceHomeOrderProvider } from '../../context/ServiceHomeDragContext';
import { useServiceHomeDragController } from '../../hooks/useServiceHomeDragController';
import { TAB_BAR_HEIGHT } from '../../../../bottombar/BottomTabs';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import { SERVICE_HOME_QUERY_KEY, useServiceHomeLayout } from '../../hooks/useServiceHome';
import { isLegacyServiceBannerKey } from '../../utils/serviceHomeLayoutPrefs';

type ServiceSectionKey =
  | 'offersBanner'
  | 'campaigns'
  | 'banner'
  | 'services'
  | 'slider'
  | 'mostBooked'
  | 'quickServices'
  | 'exclusiveOffers'
  | 'bundles';

// Keep offers near the top; the promotional banner is the list header.
// Figma order: main banner, Explore, offers, Quick Picks, Most Booked, then the rest.
const SERVICE_SECTIONS: Array<{ key: ServiceSectionKey }> = [
  { key: 'slider' },
  { key: 'services' },
  { key: 'offersBanner' },
  { key: 'campaigns' },
  { key: 'banner' },

  // Figma order: Quick Picks before Most Booked.
  { key: 'quickServices' },
  { key: 'mostBooked' },
  { key: 'exclusiveOffers' },
  { key: 'bundles' },
];

const ServiceSection = React.memo(({
  sectionKey,
}: {
  sectionKey: ServiceSectionKey;
}) => {
  switch (sectionKey) {
    case 'offersBanner': return <OffersBanner module="service" />;
    case 'campaigns': return <ServiceCampaigns />;
    case 'banner': return <Banner />;
    case 'services': return <ServicesHome />;
    case 'slider': return <BannerSliderManual />;
    case 'mostBooked': return <MostBookedServices />;
    case 'quickServices': return <QuickServices />;
    case 'exclusiveOffers': return <ExclusiveOffers />;
    case 'bundles': return <BundleService />;
    default: return null;
  }
});

ServiceSection.displayName = 'ServiceHomeSection';

const ServicePromotionalBanner = React.memo(() => (
  <>
    <PromotionalBanner module="service" />
    <PromotionalBanner module="service" zone="brand_promotional_banner" />
  </>
));
ServicePromotionalBanner.displayName = 'ServicePromotionalBanner';

/** Figma: one white canvas; colour lives inside tiles, cards and illustrations. */
const useHomeCanvas = () => {
  const { colors, isDark } = useServicesTheme();
  return isDark ? colors.background : HOME_COLORS.canvas;
};

/** The original hard-coded screen, used whenever no valid layout is available. */
function LegacyServiceHome() {
  const canvas = useHomeCanvas();
  const { isDark } = useServicesTheme();
  // Last bundle price and CTA scroll fully clear of the floating tab bar and its RP button.
  const tabsInset = useBottomTabsInset();
  const listContent = useMemo(() => ({ paddingBottom: Math.max(tabsInset, TAB_BAR_HEIGHT) + 24 }), [tabsInset]);
  const { onScroll } = useNavbarScroll();
  const { refetch: refetchModuleContent } = useModuleContent('service');
  useFocusEffect(useCallback(() => {
    refetchModuleContent().catch(() => undefined);
  }, [refetchModuleContent]));

  const {
    orderedItems: orderedSections,
    scrollViewRef,
    orderContextValue,
    scrollViewProps,
    sectionListProps,
  } = useServiceHomeDragController({
    items: SERVICE_SECTIONS,
    getKey: (section) => section.key,
    isPinned: (section) => isLegacyServiceBannerKey(section.key),
    isDark,
    onScroll,
  });

  const slots = useMemo(
    () =>
      orderedSections.map((section) => ({
        key: section.key,
        pinned: isLegacyServiceBannerKey(section.key),
        render: () => <ServiceSection sectionKey={section.key} />,
      })),
    [orderedSections],
  );

  return (
    <ServiceHomeOrderProvider value={orderContextValue}>
      <View style={[styles.root, { backgroundColor: canvas }]}>
        <ScrollView
          ref={scrollViewRef}
          testID="service-home-legacy"
          contentContainerStyle={listContent}
          {...scrollViewProps}
        >
          <ServicePromotionalBanner />
          <DraggableServiceSectionList
            slots={slots}
            sectionGap={HOME_SECTION_GAP}
            topPadding={12}
            {...sectionListProps}
          />
        </ScrollView>
      </View>
    </ServiceHomeOrderProvider>
  );
}

/**
 * Refetches the home payload when it is stale and the screen regains focus or
 * the app returns to the foreground. Only this screen triggers refetches;
 * sections read the shared cache, so each refresh is a single request.
 */
function useServiceHomeAutoRefresh() {
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const refreshIfStale = useCallback(() => {
    // Never cancel-and-restart a request that is already in flight.
    if (queryClient.isFetching({ queryKey: SERVICE_HOME_QUERY_KEY }) > 0) return;
    queryClient.refetchQueries({ queryKey: SERVICE_HOME_QUERY_KEY, stale: true, type: 'active' }).catch(() => undefined);
  }, [queryClient]);

  useFocusEffect(refreshIfStale);

  useEffect(() => {
    if (!isFocused) return;
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener('change', (next) => {
      if (previous.match(/inactive|background/) && next === 'active') refreshIfStale();
      previous = next;
    });
    return () => subscription.remove();
  }, [isFocused, refreshIfStale]);
}

function HomeSkeleton() {
  const { colors } = useServicesTheme();
  return (
    <View testID="service-home-loading" style={[styles.root, styles.skeleton, { backgroundColor: colors.surface }]}>
      <ModuleSkeleton variant="categories" height={160} />
      <ModuleSkeleton variant="services" height={220} />
      <ModuleSkeleton variant="services" height={220} />
    </View>
  );
}

function HomeRetry({ onRetry }: { onRetry: () => void }) {
  const { colors } = useServicesTheme();
  return (
    <View testID="service-home-error" style={[styles.root, styles.retry, { backgroundColor: colors.surface }]}>
      <Text style={[styles.retryText, { color: colors.text }]}>
        We couldn't load services. Check your connection and try again.
      </Text>
      <TouchableOpacity
        style={[styles.retryButton, { backgroundColor: colors.button }]}
        onPress={onRetry}
        accessibilityRole="button"
      >
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Uses the published dynamic layout when the response carries a supported
 * one; otherwise keeps the legacy screen. Cached data stays on screen during
 * background refreshes and after a failed refresh.
 */
function HomeScreen() {
  const canvas = useHomeCanvas();
  const { onScroll } = useNavbarScroll();
  const { data, layout, isLoading, isError, refetch } = useServiceHomeLayout();
  const [pulling, setPulling] = useState(false);
  useServiceHomeAutoRefresh();

  const onRefresh = useCallback(() => {
    setPulling(true);
    refetch().finally(() => setPulling(false));
  }, [refetch]);

  if (layout) {
    return (
      <View style={[styles.root, { backgroundColor: canvas }]}>
        <DynamicServiceHome layout={layout} refreshing={pulling} onRefresh={onRefresh} onScroll={onScroll} />
      </View>
    );
  }
  if (!data && isLoading) return <HomeSkeleton />;
  if (!data && isError) return <HomeRetry onRetry={() => { refetch().catch(() => undefined); }} />;
  return <LegacyServiceHome />;
}

export default React.memo(HomeScreen);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  skeleton: {
    paddingTop: 16,
    gap: 16,
  },
  retry: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  retryText: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
