import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  useWindowDimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { HomeStackParamList } from '../../navigation/type';
import { useServiceBundles } from '../../hooks/useServiceBundles';
import { useServicesTheme } from '../../utils/useServicesTheme';
import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeBundleItem, SectionOf } from '../../types/ServiceHomeTypes';
import { getBundlePriceDisplay } from '../../utils/servicePriceDisplay';
import HomeSectionHeader, { HOME_GRID_GAP, HOME_PAGE_MARGIN, useHomeAccent } from './HomeSectionHeader';

const fallbackImage = require('../../assete/service/PackBanner.png');

/** Figma pastel pack cards with a matching label colour. */
const BUNDLE_PALETTE = [
  { fill: '#FDEBE4', label: '#C2410C' },
  { fill: '#EFE7FD', label: '#6A2FD4' },
  { fill: '#E2F3FB', label: '#0369A1' },
  { fill: '#E6F6EA', label: '#15803D' },
];
const BUNDLE_PALETTE_DARK = [
  { fill: '#3B2A24', label: '#FDBA74' },
  { fill: '#2E2640', label: '#C4B5FD' },
  { fill: '#1F3340', label: '#7DD3FC' },
  { fill: '#22362A', label: '#86EFAC' },
];
const BUNDLE_FALLBACK_RATIO = 280 / 150;

type BundleSectionProps = { section: SectionOf<'bundle_horizontal_cards'> };

const BundlePackCard = ({
  item,
  index,
  width,
  ratio,
  onOpen,
}: {
  item: HomeBundleItem;
  index: number;
  width: number;
  ratio: number;
  onOpen: (item: HomeBundleItem) => void;
}) => {
  const servicesTheme = useServicesTheme();
  const accent = useHomeAccent();
  const palette = servicesTheme.isDark ? BUNDLE_PALETTE_DARK : BUNDLE_PALETTE;
  const tone = palette[index % palette.length];
  const price = getBundlePriceDisplay(item.pricing);

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => onOpen(item)}
      accessibilityRole="button"
      accessibilityLabel={item.title}
      style={[
        dynamicStyles.card,
        {
          width,
          minHeight: Math.round(width / ratio),
          backgroundColor: (!servicesTheme.isDark && item.background_color) || tone.fill,
        },
      ]}
    >
      <View style={dynamicStyles.copy}>
        {item.label ? (
          <Text style={[dynamicStyles.label, { color: tone.label }]} numberOfLines={1}>
            {item.label.toUpperCase()}
          </Text>
        ) : null}
        <Text style={[dynamicStyles.title, { color: servicesTheme.colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>
      </View>

      <View style={dynamicStyles.footer}>
        <View style={dynamicStyles.priceCol}>
          {price?.kind === 'price' ? (
            <>
              <Text style={[dynamicStyles.price, { color: servicesTheme.colors.text }]} numberOfLines={1}>
                {price.prefix ? <Text style={dynamicStyles.pricePrefix}>{price.prefix}</Text> : null}
                {price.amount}
              </Text>
              {price.basisNote ? (
                <Text style={[dynamicStyles.basis, { color: servicesTheme.colors.muted }]} numberOfLines={1}>
                  {price.basisNote}
                </Text>
              ) : null}
            </>
          ) : price?.kind === 'enquiry' ? (
            <Text style={[dynamicStyles.enquire, { color: accent }]}>{item.cta_label || 'Enquire Now'}</Text>
          ) : null}
        </View>
        <CachedImage
          uri={item.image_url}
          fallbackSource={fallbackImage}
          style={dynamicStyles.art}
          resizeMode="contain"
        />
      </View>
    </TouchableOpacity>
  );
};

/** Figma 05: horizontal pastel pack cards; the next card peeks in. */
function DynamicBundleService({ section }: BundleSectionProps) {
  const { width } = useWindowDimensions();
  const openDestination = useServiceHomeNavigation();
  const cardWidth = Math.round(Math.min(width * 0.7, 300));
  const ratio = section.aspect_ratio ?? BUNDLE_FALLBACK_RATIO;
  const onOpen = (item: HomeBundleItem) => openDestination(item.navigation, item.title);

  return (
    <View style={dynamicStyles.section}>
      <HomeSectionHeader
        title={section.title}
        subtitle={section.subtitle}
        seeAll={section.see_all}
        onSeeAll={(destination, title) => openDestination(destination, title)}
      />
      <FlatList
        horizontal
        data={section.items}
        keyExtractor={(item) => item.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={dynamicStyles.list}
        decelerationRate="fast"
        snapToInterval={cardWidth + HOME_GRID_GAP}
        snapToAlignment="start"
        renderItem={({ item, index }) => (
          <BundlePackCard item={item} index={index} width={cardWidth} ratio={ratio} onOpen={onOpen} />
        )}
      />
    </View>
  );
}

export default function BundleService({ section }: Partial<BundleSectionProps> = {}) {
  return section ? <DynamicBundleService section={section} /> : <LegacyBundleService />;
}

const dynamicStyles = StyleSheet.create({
  section: { marginTop: 28 },
  list: { paddingHorizontal: HOME_PAGE_MARGIN, gap: HOME_GRID_GAP },
  card: { borderRadius: 16, padding: 14, overflow: 'hidden', justifyContent: 'space-between' },
  copy: { paddingRight: 8 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 18, lineHeight: 23, fontWeight: '800', marginTop: 4 },
  footer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 },
  priceCol: { flex: 1, paddingRight: 6 },
  price: { fontSize: 18, fontWeight: '800' },
  pricePrefix: { fontSize: 13, fontWeight: '600' },
  basis: { fontSize: 11, marginTop: 2 },
  enquire: { fontSize: 15, fontWeight: '700' },
  art: { width: 84, height: 72 },
});

const PACK_TYPE_MAP: { [key: number]: 'home' | 'married' | 'job' } = {
  1: 'home',
  2: 'married',
  3: 'job',
};

type NavProp = NativeStackNavigationProp<HomeStackParamList>;

type BundleCardProps = {
  title: string;
  description: string;
  price: string;
  oldPrice: string;
  imageUrl?: string;
  onPress: () => void;
  servicesTheme: ReturnType<typeof useServicesTheme>;
};

const parseBundleServices = (description: string) =>
  String(description || '')
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);

const formatBundlePrice = (value: string | number) => {
  const amount = Number(String(value || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return '';

  return amount.toLocaleString('en-IN', {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  });
};

const getServiceIcon = (label: string) => {
  const normalized = label.toLowerCase();

  if (normalized.includes('rent')) return 'home-work';
  if (normalized.includes('mseb') || normalized.includes('electric')) return 'bolt';
  if (normalized.includes('tax') || normalized.includes('property')) return 'account-balance';
  if (normalized.includes('aadhar') || normalized.includes('aadhaar')) return 'badge';
  if (normalized.includes('pan')) return 'credit-card';
  if (normalized.includes('passport')) return 'travel-explore';
  if (normalized.includes('marriage')) return 'favorite-border';
  if (normalized.includes('insurance')) return 'health-and-safety';

  return 'description';
};

const getShortServiceName = (label: string) => {
  const normalized = label.toLowerCase();

  if (normalized.includes('property tax')) return 'Property Tax';
  if (normalized.includes('mseb')) return 'MSEB';
  if (normalized.includes('name change')) return label.replace(/name change/ig, '').trim() || label;
  if (normalized.includes('aadhar card')) return 'Aadhar';
  if (normalized.includes('aadhaar card')) return 'Aadhaar';
  if (normalized.includes('pan card')) return 'PAN';
  if (normalized.includes('health insurance')) return 'Insurance';

  return label.length > 13 ? `${label.slice(0, 12).trim()}...` : label;
};

function BundleCard({
  title,
  description,
  price,
  oldPrice,
  imageUrl,
  onPress,
  servicesTheme,
}: BundleCardProps) {
  const [imgError, setImgError] = useState(false);
  const services = useMemo(() => parseBundleServices(description), [description]);
  const displayPrice = formatBundlePrice(price);
  const displayOldPrice = formatBundlePrice(oldPrice);

  return (
    <LinearGradient
      colors={servicesTheme.isDark ? ['#18112A', '#27272A'] : ['#F7F0FF', '#EEF4FF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.card}
    >
      <View style={styles.textContainer}>
        <Text style={[styles.cardTitle, { color: servicesTheme.colors.textStrong }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[styles.cardDesc, { color: servicesTheme.colors.muted }]}>
          {services.length || 0} services in one convenient package
        </Text>
      </View>

      {services.length > 0 ? (
        <View style={styles.chipRow}>
          {services.slice(0, 5).map((service) => (
            <View key={service} style={styles.serviceChip}>
              <MaterialIcons name={getServiceIcon(service)} size={11} color="#374151" />
              <Text style={styles.serviceChipText} numberOfLines={1}>
                {getShortServiceName(service)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.priceRow}>
        {!!displayPrice && (
          <Text style={styles.bundlePrice}>
            {'\u20B9'}{displayPrice}
          </Text>
        )}
        {!!displayOldPrice && displayOldPrice !== displayPrice && (
          <Text style={styles.bundleOldPrice}>
            {'\u20B9'}{displayOldPrice}
          </Text>
        )}
      </View>

      <TouchableOpacity activeOpacity={0.84} style={styles.buttonWrapper} onPress={onPress}>
        <LinearGradient
          colors={servicesTheme.gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.cta}
        >
          <Text style={styles.ctaText}>Get Full Pack</Text>
        </LinearGradient>
      </TouchableOpacity>

      <View style={styles.imageContainer}>
        <Image
          source={!imgError && imageUrl ? { uri: imageUrl } : fallbackImage}
          style={styles.bundleImage}
          resizeMode="contain"
          onError={(event) => {
            __DEV__ && console.log('BundleCard image error:', event.nativeEvent.error, 'url:', imageUrl);
            setImgError(true);
          }}
        />
      </View>
    </LinearGradient>
  );
}

function LegacyBundleService() {
  const navigation = useNavigation<NavProp>();
  const servicesTheme = useServicesTheme();
  const { data, isLoading } = useServiceBundles();

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
        <Text style={[styles.mainHeading, { color: servicesTheme.colors.textStrong }]}>Bundle Services</Text>
        <ActivityIndicator size="large" color={servicesTheme.colors.primary} style={styles.loader} />
      </View>
    );
  }

  if (!data || data.length === 0) return null;

  return (
    <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
      <Text style={[styles.mainHeading, { color: servicesTheme.colors.textStrong }]}>Bundle Services</Text>

      {data.map((item) => (
        <BundleCard
          key={item.id}
          title={item.name}
          description={item.description}
          price={item.bundle_price}
          oldPrice={item.original_price}
          imageUrl={item.banner_image || undefined}
          servicesTheme={servicesTheme}
          onPress={() =>
            navigation.navigate('PackScreen', {
              packType: PACK_TYPE_MAP[item.id] ?? 'home',
              bundleId: item.id,
              title: item.name,
            })
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  mainHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#374151',
    marginBottom: 16,
  },
  card: {
    minHeight: 442,
    borderRadius: 14,
    paddingTop: 18,
    marginBottom: 20,
    overflow: 'hidden',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 16,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 18,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 18,
    marginBottom: 28,
  },
  serviceChip: {
    height: 34,
    minWidth: 74,
    maxWidth: 104,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    paddingHorizontal: 8,
  },
  serviceChipText: {
    flexShrink: 1,
    marginLeft: 4,
    fontSize: 10,
    fontWeight: '800',
    color: '#374151',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  bundlePrice: {
    fontSize: 28,
    fontWeight: '900',
    color: '#7440F5',
    marginRight: 14,
  },
  bundleOldPrice: {
    fontSize: 23,
    fontWeight: '800',
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  buttonWrapper: {
    width: '60%',
    minWidth: 230,
    zIndex: 10,
  },
  cta: {
    height: 56,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  imageContainer: {
    marginTop: 18,
    width: '100%',
    flex: 1,
    justifyContent: 'flex-end',
  },
  bundleImage: {
    width: '100%',
    height: 145,
  },
  loader: {
    marginTop: 20,
  },
});
