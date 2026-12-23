import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { prefetchService } from '../../utils/serviceCache';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { HomeStackParamList } from '../../navigation/type';
import { getServiceImageUrl } from '../../utils/serviceImage';
import { useServicesTheme } from '../../utils/useServicesTheme';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import ServicePriceDisplay, { rpPriceText } from '../common/ServicePriceDisplay';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { getServicePriceDisplay } from '../../utils/servicePriceDisplay';
import { useCategoryTheme } from '../../theme/serviceTheme';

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
const IMAGE_WIDTH = 64;
const IMAGE_HEIGHT = 64;

/** 1234 → "1.2K", 18900 → "18.9K", 1500000 → "1.5M". */
export const formatReviewCount = (count: number) => {
  if (!Number.isFinite(count) || count <= 0) return '';
  if (count < 1000) return String(Math.floor(count));
  const [value, unit] = count < 1_000_000 ? [count / 1000, 'K'] : [count / 1_000_000, 'M'];
  return `${value >= 100 ? Math.floor(value) : Math.floor(value * 10) / 10}${unit}`;
};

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
  const theme = useCategoryTheme();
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
  const ctaText = isEnquiry ? 'Enquire' : 'Get Started';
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
        {
          backgroundColor: servicesTheme.colors.surface,
          borderColor: servicesTheme.colors.borderSoft,
        },
      ]}
      onPress={handlePress}
      accessibilityLabel={`${title}${isEnquiry ? ', price on enquiry' : a11yPrice ? `, ${a11yPrice}` : ''}${!isEnquiry && display?.kind === 'price' && display.rp ? `, RP Price ${rpPriceText(display.rp)}` : ''}`}
    >
      <View style={styles.topRow}>
        <View style={[styles.imageBox, { backgroundColor: theme.iconBg }]}>
          {isUrlImage ? (
            <>
              {imageLoading && <View style={[styles.imageSkeleton, { backgroundColor: servicesTheme.colors.skeleton }]} />}
              <Image
                source={{ uri: imageUri }}
                style={[styles.image, imageLoading && styles.imageHidden]}
                resizeMode="contain"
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
                  <MaterialIcons name="star" size={15} color={STAR_COLOR} />
                  <Text style={[styles.metaText, { color: servicesTheme.colors.muted }]}> {ratingValue.toFixed(1)} ({reviews})</Text>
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
        </View>
      </View>

      {/* Pricing on the left, the action on the right; wraps on narrow screens. */}
      <View style={[styles.priceActionRow, { borderTopColor: servicesTheme.colors.borderSoft }]}>
        <View style={styles.priceBlock}>
          {isEnquiry ? (
            <>
              <Text style={[styles.enquiryText, { color: servicesTheme.colors.text }]}>Price on enquiry</Text>
              {display?.feeNotice ? (
                <Text style={[styles.feeText, { color: servicesTheme.colors.muted }]} numberOfLines={2}>{display.feeNotice}</Text>
              ) : null}
            </>
          ) : display?.kind === 'price' ? (
            <ServicePriceDisplay pricing={pricing} mode="card" fromPrefix={fromPrice} />
          ) : fallbackPrice ? (
            <Text style={[styles.fallbackPrice, { color: servicesTheme.colors.text }]}>{fallbackPrice}</Text>
          ) : null}
        </View>

        <View style={[styles.ctaButton, { backgroundColor: theme.button }]}>
          <Text style={[styles.ctaText, { color: theme.buttonText }]} numberOfLines={1}>
            {ctaText}
          </Text>
          <MaterialIcons name="arrow-forward" size={14} color={theme.buttonText} />
        </View>
      </View>
    </ServiceCardPressable>
  );
}

export default memo(CategoryCard);

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  imageBox: {
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '86%', height: '86%' },
  imageHidden: { position: 'absolute', opacity: 0 },
  imageSkeleton: { width: '100%', height: '100%' },
  content: { flex: 1 },
  title: { fontSize: 15, lineHeight: 19, fontWeight: '700' },
  desc: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' },
  metaText: { fontSize: 12, fontWeight: '500' },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, marginHorizontal: 8 },
  days: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  priceActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  priceBlock: { flexGrow: 1, flexShrink: 1, minWidth: 120 },
  ctaButton: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    borderRadius: 999,
    paddingHorizontal: 11,
    marginLeft: 'auto',
  },
  ctaText: { fontSize: 13, fontWeight: '700' },
  enquiryText: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  feeText: { fontSize: 11.5, lineHeight: 15, marginTop: 2 },
  fallbackPrice: { fontSize: 18, fontWeight: '700', marginTop: 4, color: '#171B27' },
});
