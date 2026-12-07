import { queryClient } from '../../../../query/queryClient';
import ModuleSkeleton from '../../../common/components/ModuleSkeleton';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeCategoryItem, HomeDestination, SectionOf } from '../../types/ServiceHomeTypes';
import HomeSectionHeader, { HOME_GRID_GAP, HOME_PAGE_MARGIN, HOME_SECTION_GAP } from './HomeSectionHeader';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import type { HomeStackParamList } from '../../navigation/type';

import {
  getAllServiceCategories,
  getServiceByCategory,
} from '../../api/ServiceAPI';
import { prefetchService } from '../../utils/serviceCache';
import { getServiceImageUrl } from '../../utils/serviceImage';
import { useServicesTheme } from '../../utils/useServicesTheme';

/** Figma pastel tiles, cycled when the manager sets no background colour. */
const EXPLORE_PALETTE = ['#FDE3F0', '#DCEBFB', '#CDBAF8', '#FDE4CF', '#EADCFB', '#DDF3E8'];
const EXPLORE_PALETTE_DARK = ['#3A2A35', '#26323F', '#33294A', '#3D3126', '#30283F', '#243630'];

type ExploreProps = { section: SectionOf<'category_grid'> };

function CategoryTile({ title, subtitle, image, tint, width, onPress }: {
  title: string;
  subtitle?: string | null;
  image: string | null;
  tint: string;
  width: number;
  onPress: () => void;
}) {
  const { colors } = useServicesTheme();
  return (
    <ServiceCardPressable
      onPress={onPress}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={[dynamicStyles.tile, { width, backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={[dynamicStyles.icon, { backgroundColor: tint }]}>
        <CachedImage uri={image} style={dynamicStyles.art} resizeMode="contain" />
      </View>
      <Text style={[dynamicStyles.label, { color: colors.text }]} numberOfLines={2}>{title}</Text>
      {subtitle ? <Text style={[dynamicStyles.sublabel, { color: colors.muted }]} numberOfLines={1}>{subtitle}</Text> : null}
    </ServiceCardPressable>
  );
}

function DynamicExploreServices({ section }: ExploreProps) {
  const { width } = useWindowDimensions();
  const servicesTheme = useServicesTheme();
  const openDestination = useServiceHomeNavigation();
  const columns = section.columns ?? 3;
  const tileWidth = Math.floor((width - HOME_PAGE_MARGIN * 2 - HOME_GRID_GAP * (columns - 1)) / columns);
  const palette = servicesTheme.isDark ? EXPLORE_PALETTE_DARK : EXPLORE_PALETTE;

  const onPress = (item: HomeCategoryItem) => openDestination(item.navigation, item.title);
  const onSeeAll = (destination: HomeDestination, title: string) => openDestination(destination, title);

  return (
    <View style={dynamicStyles.section}>
      <HomeSectionHeader title={section.title} subtitle={section.subtitle} seeAll={section.see_all} onSeeAll={onSeeAll} />
      <View style={dynamicStyles.grid}>
        {section.items.map((item, index) => (
          <CategoryTile
            key={item.key}
            title={item.title}
            subtitle={item.subtitle}
            image={item.icon_url}
            tint={(!servicesTheme.isDark && item.background_color) || palette[index % palette.length]}
            width={tileWidth}
            onPress={() => onPress(item)}
          />
        ))}
      </View>
    </View>
  );
}

export default function ServicesHome({ section }: Partial<ExploreProps> = {}) {
  return section ? <DynamicExploreServices section={section} /> : <LegacyServicesHome />;
}

const dynamicStyles = StyleSheet.create({
  section: { marginTop: HOME_SECTION_GAP },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HOME_PAGE_MARGIN,
    columnGap: HOME_GRID_GAP,
    rowGap: 8,
  },
  tile: { flexGrow: 1, minHeight: 82, paddingHorizontal: 4, paddingVertical: 7, gap: 4, borderRadius: 12, alignItems: 'center' },
  icon: { width: 36, height: 36, maxWidth: '100%', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  art: { width: '78%', height: '78%' },
  label: { fontSize: 12.5, lineHeight: 16, fontWeight: '700', textAlign: 'center' },
  sublabel: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
});

const SERVICE_CATEGORIES_QUERY_KEY = ['services', 'categories'] as const;
const SERVICE_CATEGORIES_STALE_TIME = 10 * 60 * 1000;

export const prefetchServiceCategories = () => queryClient.prefetchQuery({
  queryKey: SERVICE_CATEGORIES_QUERY_KEY,
  queryFn: async () => { const data = await getAllServiceCategories(); return Array.isArray(data) ? data : []; },
  staleTime: SERVICE_CATEGORIES_STALE_TIME,
});

function LegacyServicesHome() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { width } = useWindowDimensions();
  const { isDark } = useServicesTheme();
  const tileWidth = Math.floor((width - HOME_PAGE_MARGIN * 2 - HOME_GRID_GAP * 2) / 3);
  const palette = isDark ? EXPLORE_PALETTE_DARK : EXPLORE_PALETTE;
  const { data: categories = [], isLoading: loading } = useQuery({
    queryKey: SERVICE_CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const data = await getAllServiceCategories();
      return Array.isArray(data) ? data : [];
    },
    staleTime: SERVICE_CATEGORIES_STALE_TIME,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const handleCategoryPress = async (category: any) => {
    const categoryId = Number(category?.id);
    if (!Number.isFinite(categoryId) || categoryId <= 0) {
      return;
    }

    // Mutual Fund category → open calculator grid directly
    const categoryName = String(category?.name || '').toLowerCase();
    if (
      categoryName.includes('mutual fund') ||
      categoryName.includes('mf calculator') ||
      categoryName.includes('mutual fund calculator')
    ) {
      navigation.navigate('MutualFundCalculators');
      return;
    }

    const displayType = String(category?.display_type || 'list').toLowerCase();
    const title = String(category?.name || 'Service');

    const navigateToDirect = (serviceId: number) => {
      // Warm ServiceDescription data before/while transition happens.
      prefetchService(serviceId);
      try {
        navigation.navigate('ServiceDescription', {
          serviceId,
          categoryId,
          title,
        });
      } catch {
        const parentNav = (navigation as any).getParent?.();
        parentNav?.navigate?.('ServiceStack', {
          screen: 'ServiceDescription',
          params: { serviceId, categoryId, title },
        });
      }
    };

    // Prefer local ServiceHomeStack route; fallback to parent AppStack route.
    try {
      if (displayType === 'direct') {
        const directRes = await getServiceByCategory(categoryId);
        const serviceId = Number((directRes as any)?.service?.id || 0);
        if (Number.isFinite(serviceId) && serviceId > 0) {
          navigateToDirect(serviceId);
          return;
        }

        // Last resort for malformed direct response
        navigation.navigate('Government_Document_Screen', { categoryId });
        return;
      }

      navigation.navigate('Government_Document_Screen', { categoryId });
      return;
    } catch {
      const parentNav = (navigation as any).getParent?.();
      parentNav?.navigate?.('ServiceStack', {
        screen: 'Government_Document_Screen',
        params: { categoryId },
      });
    }
  };

  return (
    <View style={dynamicStyles.section}>
      {loading ? (
        <ModuleSkeleton variant="services" height={104} />
      ) : (
        <View style={dynamicStyles.grid}>
          {categories.map((item, index) => (
            <CategoryTile
              key={item.id}
              title={item.name}
              image={getServiceImageUrl(item.icon, 'small')}
              tint={palette[index % palette.length]}
              width={tileWidth}
              onPress={() => { void handleCategoryPress(item); }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

