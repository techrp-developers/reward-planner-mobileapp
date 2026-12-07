import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { prefetchService } from '../../utils/serviceCache';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { HomeStackParamList } from '../../navigation/type';
import { getServiceImageUrl } from '../../utils/serviceImage';
import { useServicesTheme } from '../../utils/useServicesTheme';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import ServicePriceDisplay from '../common/ServicePriceDisplay';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';

type VerticalServiceCardProps = {
  serviceId: number;
  title: string;
  description: string;
  image: string | React.ComponentType<{ width?: number; height?: number }>;
  /** customer_pricing of the representative variant (preferred). */
  pricing?: ServicePricing | null;
  /** Backend is_starting_price: prefix "From". */
  fromPrice?: boolean;
  /** Variant the shown price belongs to; details opens on it. */
  variantId?: number | null;
  /** No purchasable variant (purchasable_variant_count 0): Enquire Now, no price. */
  enquiryOnly?: boolean;
  /** Legacy pre-formatted price, used only when pricing is absent (older servers). */
  priceText?: string;
  days?: string;
  rating?: number;
  reviewCount?: number;
};

const STAR_COLOR = '#F5A524';
const IMAGE_WIDTH = 112;
const IMAGE_HEIGHT = 108;

/** 1234 → "1.2K", 18900 → "18.9K", 1500000 → "1.5M". */
export const formatReviewCount = (count: number) => {
  if (!Number.isFinite(count) || count <= 0) return '';
  if (count < 1000) return String(Math.floor(count));
  const [value, unit] = count < 1_000_000 ? [count / 1000, 'K'] : [count / 1_000_000, 'M'];
  return `${value >= 100 ? Math.floor(value) : Math.floor(value * 10) / 10}${unit}`;
};

/** Five stars filled to the nearest half. */
function StarRow({ rating }: { rating: number }) {
  const halves = Math.round(Math.min(Math.max(rating, 0), 5) * 2);
  return (
    <View style={styles.stars} accessibilityLabel={`Rated ${rating.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const filled = halves - i * 2;
        const name = filled >= 2 ? 'star' : filled === 1 ? 'star-half' : 'star-border';
        return <MaterialIcons key={i} name={name} size={15} color={STAR_COLOR} />;
      })}
    </View>
  );
}

function CategoryCard({
  serviceId,
  title,
  description,
  image,
  pricing,
  enquiryOnly = false,
  fromPrice = false,
  variantId,
  priceText,
  days,
  rating,
  reviewCount,
}: VerticalServiceCardProps) {
  const navigation = useNavigation<NavigationProp<HomeStackParamList>>();
  const servicesTheme = useServicesTheme();
  const isUrlImage = typeof image === 'string';
  const [imageLoading, setImageLoading] = useState(isUrlImage);

  const imageUri = useMemo(
    () => (isUrlImage ? getServiceImageUrl(String(image || ''), 'small') : ''),
    [isUrlImage, image],
  );

  useEffect(() => {
    setImageLoading(isUrlImage);
  }, [isUrlImage, image]);

  const handlePress = useCallback(() => {
    // Warm the cache immediately; ServiceDescription will read from it on mount.
    prefetchService(serviceId);
    navigation.navigate('ServiceDescription', { serviceId, title, variantId: variantId ?? undefined });
  }, [navigation, serviceId, title, variantId]);

  const handleLoadStart = useCallback(() => setImageLoading(true), []);
  const handleLoadEnd = useCallback(() => setImageLoading(false), []);

  const display = pricing ? getServicePriceDisplay(pricing) : null;
  const isEnquiry = enquiryOnly || display?.kind === 'enquiry';
  const ctaText = isEnquiry ? 'Enquire Now' : 'Get Started';
  // Older servers without customer_pricing keep the plain formatted price.
  const fallbackPrice = !pricing && !enquiryOnly && priceText ? priceText : null;
  const a11yPrice = display?.kind === 'price' ? `${fromPrice ? 'from ' : ''}${display.payable}` : fallbackPrice;
  // A service with no reviews shows no stars rather than an alarming "0.0".
  const reviews = formatReviewCount(Number(reviewCount));
  const ratingValue = Number(rating);
  const showRating = Boolean(reviews) && Number.isFinite(ratingValue) && ratingValue > 0;

  return (
    <ServiceCardPressable
      style={[
        styles.card,
        { backgroundColor: servicesTheme.colors.surface },
        servicesTheme.isDark && styles.cardDark,
      ]}
      onPress={handlePress}
      accessibilityLabel={`${title}${a11yPrice ? `, ${a11yPrice}` : ''}${!isEnquiry && display?.kind === 'price' && display.rp ? `, RP Price ${display.rp.amount} with eligible RP coins` : ''}`}
    >
      <View style={[styles.imageBox, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
        {isUrlImage ? (
          <>
            {imageLoading && <View style={[styles.imageSkeleton, { backgroundColor: servicesTheme.colors.skeleton }]} />}
            <Image
              source={{ uri: imageUri }}
              style={[styles.image, imageLoading && styles.imageHidden]}
              resizeMode="cover"
              onLoadStart={handleLoadStart}
              onLoadEnd={handleLoadEnd}
              onError={handleLoadEnd}
            />
          </>
        ) : (
          React.createElement(image, { width: IMAGE_WIDTH, height: IMAGE_HEIGHT })
        )}
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: servicesTheme.colors.text }]} numberOfLines={2}>
          {title}
        </Text>
        {description ? (
          <Text style={[styles.desc, { color: servicesTheme.colors.muted }]} numberOfLines={2}>
            {description}
          </Text>
        ) : null}

        {showRating || days ? (
          <View style={styles.metaRow}>
            {showRating ? (
              <>
                <StarRow rating={ratingValue} />
                <Text style={[styles.metaText, { color: servicesTheme.colors.muted }]}>({reviews})</Text>
              </>
            ) : null}
            {showRating && days ? <View style={[styles.metaDot, { backgroundColor: servicesTheme.colors.subtle }]} /> : null}
            {days ? (
              <View style={styles.days}>
                <MaterialIcons name="schedule" size={13} color={servicesTheme.colors.muted} />
                <Text style={[styles.metaText, { color: servicesTheme.colors.muted }]}>{days}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {!enquiryOnly && display?.kind === 'price' ? (
          <ServicePriceDisplay pricing={pricing} mode="card" fromPrefix={fromPrice} />
        ) : fallbackPrice ? (
          <Text style={[styles.fallbackPrice, { color: servicesTheme.colors.text }]}>{fallbackPrice}</Text>
        ) : null}

        <LinearGradient
          colors={servicesTheme.gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.ctaButton}
        >
          <MaterialIcons name="arrow-forward" size={15} color="#FFFFFF" />
          <Text style={styles.ctaText} numberOfLines={1}>
            {ctaText}
          </Text>
        </LinearGradient>
      </View>
    </ServiceCardPressable>
  );
}

export default memo(CategoryCard);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    padding: 12,
    marginBottom: 14,
    shadowColor: '#6A2FD4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  cardDark: { shadowOpacity: 0, elevation: 0 },
  imageBox: {
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    borderRadius: 14,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  imageHidden: { position: 'absolute', opacity: 0 },
  imageSkeleton: { width: '100%', height: '100%' },
  content: { flex: 1, marginLeft: 14 },
  title: { fontSize: 15.5, lineHeight: 20, fontWeight: '700', letterSpacing: -0.2 },
  desc: { fontSize: 12.5, lineHeight: 17, marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' },
  stars: { flexDirection: 'row', marginRight: 4 },
  metaText: { fontSize: 12, fontWeight: '500' },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, marginHorizontal: 8 },
  days: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ctaButton: {
    marginTop: 10,
    borderRadius: 10,
    minHeight: 36,
    flexDirection: 'row-reverse',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
  },
  ctaText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '600' },
  fallbackPrice: { fontSize: 16, fontWeight: '800', marginTop: 8 },
});
