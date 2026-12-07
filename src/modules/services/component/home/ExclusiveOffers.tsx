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
import HomeSectionHeader from './HomeSectionHeader';

const exclusiveOffer = require('../../assete/ServiceData/exclusive.png');
const CARD_AREA_PADDING = 16;
const GRID_COLUMNS = 3;
const GRID_GAP = 12;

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
        colors={['#7B8FFF', '#B8C9FF', '#E8F0FF']}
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
        colors={['#EEF2FF', '#C7D2FE', '#818CF8']}
        style={[styles.container, styles.loadingBox]}
      >
        <ActivityIndicator size="large" color="#FFFFFF" />
      </LinearGradient>
    );
  }

  if (error || services.length === 0) return null;

  return (
    <LinearGradient
      colors={['#7B8FFF', '#B8C9FF', '#E8F0FF']}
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
    marginTop: 20,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  loadingBox: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  banner: {
    width: 130,
    height: 210,
    marginLeft: 12,
    marginRight: 8,
    flexShrink: 0,
  },
  listContent: {
    paddingRight: 12,
  },
  cardGap: {
    width: GRID_GAP,
  },
  dynamicSection: {
    marginTop: 28,
  },
  dynamicGradient: {
    paddingVertical: 16,
    overflow: 'hidden',
  },
});
