import React, { memo, useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { fs, rs } from '../../../../utils/responsive';

export interface CustomerTestimonialItem {
  id: string;
  productTitle: string;
  quote: string;
  author: string;
  rating: number;
  avatar: ImageSourcePropType;
  avatarOffsetY: number;
  productImage: ImageSourcePropType;
}

const PORTRAIT_MEN = require('../../../../assets/shop-by-style/men.png');
const PORTRAIT_WOMEN = require('../../../../assets/shop-by-style/women.png');
const PORTRAIT_KIDS = require('../../../../assets/shop-by-style/kids.png');

const PRODUCT_ELECTRONICS = require('../../../dashboard/explore/assets/product_electronics.png');
const PRODUCT_FASHION = require('../../../dashboard/explore/assets/product_fashion.png');
const PRODUCT_APPLIANCES = require('../../../dashboard/explore/assets/product_appliances.png');

export const DUMMY_TESTIMONIALS: readonly CustomerTestimonialItem[] = [
  {
    id: 't1',
    productTitle: 'Wireless ANC Headphones',
    quote:
      "Finally found headphones made for workdays. Call clarity feels crisp and deep bass makes every commute effortless.",
    author: 'Aditya Sharma, 28Yrs',
    rating: 5,
    avatar: PORTRAIT_MEN,
    avatarOffsetY: -28,
    productImage: PRODUCT_ELECTRONICS,
  },
  {
    id: 't2',
    productTitle: 'Tailored Classic Blazer',
    quote:
      'Clean stitching and a comfortable breathable fit right out of the box. Delivery was fast and Reward Points saved almost half.',
    author: 'Priya Nair, 31Yrs',
    rating: 5,
    avatar: PORTRAIT_WOMEN,
    avatarOffsetY: -24,
    productImage: PRODUCT_FASHION,
  },
  {
    id: 't3',
    productTitle: 'Smart Home Appliances',
    quote:
      'Quiet cycle performance and thoughtful design for our home. Ordering through Discover Products was quick and seamless.',
    author: 'Rohan & Ananya, 33Yrs',
    rating: 5,
    avatar: PORTRAIT_KIDS,
    avatarOffsetY: -32,
    productImage: PRODUCT_APPLIANCES,
  },
];

const STAR_INDICES = [0, 1, 2, 3, 4] as const;

const StarIcon = memo(({ filled, color }: { filled: boolean; color: string }) => (
  <Svg width={13} height={13} viewBox="0 0 24 24">
    <Path
      d="M12 2.2l2.92 6.26 6.86.82-5.08 4.71 1.35 6.81L12 17.44 5.95 20.8l1.35-6.81-5.08-4.71 6.86-.82L12 2.2z"
      fill={filled ? color : 'transparent'}
      stroke={color}
      strokeWidth={filled ? 0.5 : 1.8}
    />
  </Svg>
));

const QuoteMarkIcon = memo(({ color }: { color: string }) => (
  <Svg width={18} height={13} viewBox="0 0 28 20">
    <Path
      d="M11.2 1.2C5.9 2.6 2.2 6.8 2.2 12.2c0 3.7 2.4 6.4 5.6 6.4 2.8 0 4.9-2 4.9-4.7 0-2.6-1.9-4.5-4.4-4.5-.5 0-1 .1-1.4.2.5-2.5 2.4-4.6 5.2-5.7l-.9-2.7zm14.2 0c-5.3 1.4-9 5.6-9 11 0 3.7 2.4 6.4 5.6 6.4 2.8 0 4.9-2 4.9-4.7 0-2.6-1.9-4.5-4.4-4.5-.5 0-1 .1-1.4.2.5-2.5 2.4-4.6 5.2-5.7l-.9-2.7z"
      fill={color}
    />
  </Svg>
));

const TestimonialCardSlide = memo(function TestimonialCardSlide({
  item,
  index,
  slideWidth,
  isDark,
}: {
  item: CustomerTestimonialItem;
  index: number;
  slideWidth: number;
  isDark: boolean;
}) {
  const cardBg = isDark ? '#18181D' : '#FFFFFF';
  const ink = isDark ? '#F4F4F5' : '#222528';
  const mutedQuote = isDark ? '#52525B' : '#CFD2D6';
  const portraitPlaceholder = isDark ? '#27272F' : '#E5E0D8';

  return (
    <View style={[styles.slidePage, { width: slideWidth }]}>
      <View style={styles.cardStack}>
        <View style={[styles.portraitFrame, { backgroundColor: portraitPlaceholder }]}>
          <Image
            source={item.avatar}
            style={[styles.portraitImage, { marginTop: item.avatarOffsetY }]}
            resizeMode="cover"
            accessibilityLabel={item.author}
          />
        </View>

        <View
          testID={`testimonial-card-${index}`}
          style={[styles.reviewCard, { backgroundColor: cardBg }]}
        >
          <View style={styles.starsRow} accessibilityLabel={`${item.rating} out of 5 stars`}>
            {STAR_INDICES.map((starIdx) => (
              <StarIcon key={starIdx} filled={starIdx < item.rating} color={ink} />
            ))}
          </View>

          <Text style={[styles.productTitle, { color: ink }]} numberOfLines={2}>
            {item.productTitle}
          </Text>

          <View style={styles.bodyRow}>
            <View style={styles.productThumbWrap}>
              <Image
                source={item.productImage}
                style={styles.productThumb}
                resizeMode="contain"
                accessibilityLabel={item.productTitle}
              />
            </View>

            <View style={styles.quoteCol}>
              <View style={styles.quoteIconWrap} pointerEvents="none">
                <QuoteMarkIcon color={mutedQuote} />
              </View>
              <Text style={[styles.quoteText, { color: ink }]}>{item.quote}</Text>
              <Text style={[styles.authorText, { color: ink }]}>{item.author}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});

function CustomerTestimonialsSection() {
  const { width: windowWidth } = useWindowDimensions();
  const { isDark, theme } = useAppTheme();
  const listRef = useRef<FlatList<CustomerTestimonialItem>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const bandBg = isDark ? theme.card : '#F1ECE6';
  const headingColor = isDark ? theme.text : '#222528';
  const activeDotColor = isDark ? '#F4F4F5' : '#222528';
  const inactiveDotColor = isDark ? 'rgba(255, 255, 255, 0.28)' : '#C8C4BD';

  const updateIndexFromOffset = useCallback(
    (offsetX: number) => {
      const next = Math.round(offsetX / Math.max(windowWidth, 1));
      const clamped = Math.max(0, Math.min(DUMMY_TESTIMONIALS.length - 1, next));
      setActiveIndex((prev) => (prev === clamped ? prev : clamped));
    },
    [windowWidth],
  );

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      updateIndexFromOffset(e.nativeEvent.contentOffset.x);
    },
    [updateIndexFromOffset],
  );

  const handleDotPress = useCallback(
    (idx: number) => {
      setActiveIndex(idx);
      listRef.current?.scrollToIndex({ index: idx, animated: true });
    },
    [],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: CustomerTestimonialItem; index: number }) => (
      <TestimonialCardSlide
        item={item}
        index={index}
        slideWidth={windowWidth}
        isDark={isDark}
      />
    ),
    [isDark, windowWidth],
  );

  return (
    <View testID="testimonials-section" style={[styles.sectionBand, { backgroundColor: bandBg }]}>
      <Text style={[styles.sectionHeading, { color: headingColor }]} accessibilityRole="header">
        Read reviews from customers
      </Text>

      <FlatList
        ref={listRef}
        testID="testimonials-list"
        horizontal
        pagingEnabled
        nestedScrollEnabled
        data={DUMMY_TESTIMONIALS}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={windowWidth}
        snapToAlignment="start"
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_data, index) => ({
          length: windowWidth,
          offset: windowWidth * index,
          index,
        })}
      />

      <View style={styles.dotsRow}>
        {DUMMY_TESTIMONIALS.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <TouchableOpacity
              key={item.id}
              testID={`testimonial-dot-${idx}`}
              onPress={() => handleDotPress(idx)}
              accessibilityRole="button"
              accessibilityLabel={`Testimonial ${idx + 1} of ${DUMMY_TESTIMONIALS.length}`}
              hitSlop={styles.dotHitSlop}
            >
              <View
                style={[
                  styles.dotBase,
                  isActive
                    ? [styles.dotActive, { backgroundColor: activeDotColor }]
                    : [styles.dotIdle, { backgroundColor: inactiveDotColor }],
                ]}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBand: {
    width: '100%',
    paddingTop: rs(18),
    paddingBottom: rs(18),
  },
  sectionHeading: {
    paddingHorizontal: rs(18),
    marginBottom: rs(14),
    fontSize: fs(16),
    lineHeight: fs(21),
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  slidePage: {
    paddingHorizontal: rs(28),
    alignItems: 'center',
  },
  cardStack: {
    width: '100%',
    maxWidth: 332,
    alignItems: 'center',
  },
  portraitFrame: {
    width: rs(110),
    height: rs(94),
    borderRadius: rs(14),
    overflow: 'hidden',
    zIndex: 0,
  },
  portraitImage: {
    width: '100%',
    height: rs(180),
  },
  reviewCard: {
    width: '100%',
    marginTop: -rs(14),
    zIndex: 1,
    borderRadius: rs(18),
    paddingTop: rs(12),
    paddingBottom: rs(14),
    paddingHorizontal: rs(15),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3,
  },
  productTitle: {
    marginTop: rs(5),
    textAlign: 'center',
    fontSize: fs(14),
    lineHeight: fs(18),
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  bodyRow: {
    marginTop: rs(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  productThumbWrap: {
    width: rs(66),
    height: rs(74),
    alignItems: 'center',
    justifyContent: 'center',
  },
  productThumb: {
    width: '100%',
    height: '100%',
  },
  quoteCol: {
    flex: 1,
  },
  quoteIconWrap: {
    marginLeft: -rs(4),
    marginBottom: rs(2),
  },
  quoteText: {
    fontSize: fs(12),
    lineHeight: fs(16.5),
    fontWeight: '600',
  },
  authorText: {
    marginTop: rs(4),
    fontSize: fs(12),
    lineHeight: fs(16),
    fontWeight: '700',
  },
  dotsRow: {
    marginTop: rs(12),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  dotHitSlop: {
    top: 8,
    bottom: 8,
    left: 4,
    right: 4,
  },
  dotBase: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 22,
  },
  dotIdle: {
    width: 6,
  },
});

export default memo(CustomerTestimonialsSection);
