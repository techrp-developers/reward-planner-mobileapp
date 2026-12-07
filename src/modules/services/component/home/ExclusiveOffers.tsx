import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';

import { HomeStackParamList, type ServiceItem } from '../../navigation/type';
import { useServiceHome } from '../../hooks/useServiceHome';
import ServiceGridCard from '../constant/ServiceGridCard';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeServiceItem, SectionOf } from '../../types/ServiceHomeTypes';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import HomeSectionHeader, { HOME_SECTION_GAP } from './HomeSectionHeader';
import { useCategoryTheme, useThemeFor } from '../../theme/serviceTheme';

const exclusiveOffer = require('../../assete/ServiceData/exclusive.png');
const CARD_AREA_PADDING = 16;
const GRID_COLUMNS = 3;
const GRID_GAP = 10;

/** Soft offer band: the Service Home lavender running into the bundles violet. */
const useOfferGradient = () => {
  const home = useCategoryTheme();
  const bundles = useThemeFor({ key: 'bundles' });
  return [bundles.headerGradient[0], home.headerGradient[0], home.background];
};

const CardSeparator = () => <View style={styles.cardGap} />;

type DynamicProps = { section: SectionOf<'service_carousel'> };

/** Adapts a layout item to the card's legacy shape; prices travel separately, preformatted. */
const toGridItem = (item: HomeServiceItem): ServiceItem => ({
  service_id: item.service_id,
  variant_id: item.variant_id ?? 0,
  name: item.title,
  title: item.title,
  rating: item.rating ?? 0,
  price: 0,
  image: item.image_url,
});

const toPriceOverride = (item: HomeServiceItem) => {
  const display = getServicePriceDisplay(item.pricing);
  if (display?.kind === 'price') {
    return {
      price: display.payable,
      oldPrice: display.regular,
      discount: display.discountLabel,
      emptyLabel: '',
      rpPrice: display.rp?.amount ?? null,
    };
  }
  return { price: null, oldPrice: null, discount: null, emptyLabel: item.cta_label || 'Enquire Now' };
};

/** Same gradient carousel as before, fed by the published layout. */
function DynamicExclusiveOffers({ section }: DynamicProps) {
  const { width } = useWindowDimensions();
  const openDestination = useServiceHomeNavigation();
  const gradient = useOfferGradient();
  const cardWidth = Math.floor((width - CARD_AREA_PADDING * 2 - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS);
  const rows = useMemo(
    () => section.items.map((item) => ({ item, grid: toGridItem(item), price: toPriceOverride(item) })),
    [section.items],
  );

  return (
    <View style={styles.dynamicSection}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.dynamicGradient}
      >
        <View style={styles.row}>
          <Image source={exclusiveOffer} style={styles.banner} resizeMode="contain" />
          <FlatList
            horizontal
            data={rows}
            keyExtractor={(row) => row.item.key}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={CardSeparator}
            nestedScrollEnabled
            renderItem={({ item: row }) => (
              <ServiceGridCard
                item={row.grid}
                image={row.item.image_url ? { uri: row.item.image_url } : null}
                cardWidth={cardWidth}
                priceOverride={row.price}
                onPress={() => openDestination(row.item.navigation, row.item.title, { displayed: row.item })}
              />
            )}
          />
        </View>
      </LinearGradient>
    </View>
  );
}

export default function ExclusiveOffers({ section }: Partial<DynamicProps> = {}) {
  return section ? <DynamicExclusiveOffers section={section} /> : <LegacyExclusiveOffers />;
}

function LegacyExclusiveOffers() {
  const navigation = useNavigation<NavigationProp<HomeStackParamList>>();
  const { data, isLoading, error } = useServiceHome();
  const { width } = useWindowDimensions();
  const gradient = useOfferGradient();
  const cardWidth = Math.floor(
    (width - CARD_AREA_PADDING * 2 - GRID_GAP * (GRID_COLUMNS - 1)) /
    GRID_COLUMNS,
  );

  const services = useMemo((): ServiceItem[] => {
    if (!data?.data) return [];
    const section = data.data.find(s => s.section_key === 'exclusive_offers');
    return (section?.items as ServiceItem[]) ?? [];
  }, [data]);

  if (isLoading) {
    return (
      <LinearGradient
        colors={gradient}
        style={[styles.container, styles.loadingBox]}
      >
        <ActivityIndicator size="small" color="#7045DB" />
      </LinearGradient>
    );
  }

  if (error || services.length === 0) return null;

  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.row}>
        <Image
          source={exclusiveOffer}
          style={styles.banner}
          resizeMode="contain"
        />

        <FlatList
          horizontal
          data={services}
          keyExtractor={item => `${item.service_id}-${item.variant_id}`}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={CardSeparator}
          nestedScrollEnabled
          renderItem={({ item }) => {
            const imageUri = item.variant_image || item.service_image || item.image;
            const imageSource = imageUri ? { uri: imageUri } : null;

            return (
              <ServiceGridCard
                item={item}
                image={imageSource}
                cardWidth={cardWidth}
                onPress={() =>
                  navigation.navigate('ServiceDescription', {
                    serviceId: item.service_id,
                    variantId: item.variant_id || undefined,
                    title: item.name,
                  })
                }
              />
            );
          }}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: HOME_SECTION_GAP,
    paddingVertical: 12,
    overflow: 'hidden',
  },
  loadingBox: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Offer artwork beside the cards: kept at its proportions, about 25% smaller than before.
  banner: {
    width: 100,
    height: 160,
    marginLeft: 10,
    marginRight: 6,
    flexShrink: 0,
  },
  listContent: {
    paddingRight: 12,
  },
  cardGap: {
    width: GRID_GAP,
  },
  dynamicSection: {
    marginTop: HOME_SECTION_GAP,
  },
  dynamicGradient: {
    paddingVertical: 12,
    overflow: 'hidden',
  },
});
