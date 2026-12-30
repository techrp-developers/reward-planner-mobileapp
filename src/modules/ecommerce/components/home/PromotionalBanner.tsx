import React from 'react';
import {
  AppState, Animated, ImageLoadEvent, ScrollView, StyleSheet,
  TouchableOpacity, View, useWindowDimensions, type StyleProp, type ViewStyle,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import CmsBannerCopy from '../../../common/cms/CmsBannerCopy';
import { CMS_IMAGE_ASPECT_RATIOS } from '../../../common/cms/cmsImageLayout';
import type { CmsModuleKey, CmsOfferImage, CmsZoneEntry } from '../../../common/cms/cmsContentApi';
import { useModuleContent, moduleContentQueryOptions } from '../../../common/cms/useModuleContent';
import { queryClient } from '../../../../query/queryClient';
import { getCmsPromotionPress, type CmsPromotionNavigation } from '../../utils/cmsBannerNavigation';

const AUTOPLAY_MS = 3500;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
type Slide = { id: string; url: string; image?: CmsOfferImage };
type Props = {
  module?: CmsModuleKey;
  zone?: 'promotional_banner' | 'brand_promotional_banner' | 'offers_banner';
  /**
   * Already-resolved entry for this zone (Service Home layout). When passed,
   * even as null, the component renders it and skips its own CMS fetch.
   */
  content?: CmsZoneEntry | null;
  /**
   * Carousel only: show one rounded slide with the next one peeking in from
   * the right (Service home). Default is the full-bleed one-per-page slider.
   */
  peek?: boolean;
};

const PEEK_GAP = 12;
const PEEK_EDGE = 16;

function PromotionalBanner({ module = 'product', zone = 'promotional_banner', content, peek = false }: Props) {
  const controlled = content !== undefined;
  const { moduleContent } = useModuleContent(module, { enabled: !controlled });
  const banner = controlled ? content : moduleContent?.[zone] ?? null;
  const isFocused = useIsFocused();
  const navigation = useNavigation<CmsPromotionNavigation>();
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = React.useState(windowWidth);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [appActive, setAppActive] = React.useState(AppState.currentState === 'active');
  const [ratios, setRatios] = React.useState<Record<string, number>>({});
  const [failedImages, setFailedImages] = React.useState<Record<string, true>>({});
  const scrollRef = React.useRef<ScrollView>(null);

  const images = React.useMemo<Slide[]>(() => {
    if (banner?.content_type !== 'image') return [];
    if (!Array.isArray(banner.images) || !banner.images.length) {
      const url = banner.image_url;
      return url ? [{ id: String(banner.content_id), url }] : [];
    }
    return banner.images.filter(image => Number(image.is_active) === 1)
      .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
      .map(image => ({
        id: String(image.image_id ?? `${banner.content_id}_${image.sort_order}`),
        url: image.image_url,
        image,
      }))
      .filter(slide => Boolean(slide.url));
  }, [banner]);
  const slides = React.useMemo(() => {
    const available = images.filter(image => !failedImages[image.url]);
    return banner?.display_mode === 'single' ? available.slice(0, 1) : available;
  }, [banner?.display_mode, images, failedImages]);
  const mode = banner?.display_mode;
  const columns = mode === 'grid_2' || mode === 'carousel_2' ? 2
    : mode === 'grid_3' || mode === 'carousel_3' ? 3 : 1;
  const slidingGrid = mode === 'carousel_2' || mode === 'carousel_3';
  const positions = Math.max(1, slides.length - columns + 1);
  const isCarousel = (columns === 1 || slidingGrid) && positions > 1;
  const peeking = peek && isCarousel && columns === 1;
  // Peek: card + gap per step; about 14% of the screen shows the next slide.
  const dashboardGrid = module === 'mobile_dashboard' && columns > 1;
  const gridGap = dashboardGrid ? 8 : 0;
  const slideWidth = peeking ? Math.round(width - PEEK_EDGE - PEEK_GAP - width * 0.14) : (width - gridGap * (columns - 1)) / columns;
  const step = slidingGrid ? slideWidth + gridGap : peeking ? slideWidth + PEEK_GAP : width;
  const galleryKey = JSON.stringify(images.map(({ id, url }) => [id, url]));
  const slidesKey = JSON.stringify(slides.map(({ id, url }) => [id, url]));

  React.useEffect(() => {
    setFailedImages({});
    setRatios({});
  }, [galleryKey]);

  React.useEffect(() => {
    setActiveIndex(0);
    setDragging(false);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [slidesKey, width, mode]);

  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setAppActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  React.useEffect(() => {
    if (!isCarousel || !isFocused || !appActive || dragging) return;
    const timer = setInterval(() => {
      const next = (activeIndex + 1) % positions;
      scrollRef.current?.scrollTo({ x: next * step, animated: true });
      setActiveIndex(next);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [activeIndex, isCarousel, positions, step, isFocused, appActive, dragging]);

  const handleImageLoad = (url: string, event: ImageLoadEvent) => {
    const source = event.nativeEvent.source;
    if (source.width && source.height) {
      setRatios(current => ({ ...current, [url]: clamp(source.width / source.height, 0.45, 5) }));
    }
  };

  if (!banner) return null;
  const showColor = banner.content_type === 'color';
  if (!slides.length && !showColor) return null;
  // The first slide sets the natural height, keeping the carousel stable as it rotates.
  const fallbackRatio = zone === 'brand_promotional_banner'
    ? CMS_IMAGE_ASPECT_RATIOS.brandPromotionalBanner
    : zone === 'offers_banner'
      ? CMS_IMAGE_ASPECT_RATIOS.offersBanner
      : module === 'mobile_dashboard' ? 1513 / 1039 : CMS_IMAGE_ASPECT_RATIOS.promotionalBanner;
  // Width always fills the card; height follows the uploaded image's own
  // ratio so the full artwork shows (never cropped at the sides).
  const aspectRatio = module === 'mobile_dashboard' ? fallbackRatio : slides[0] ? ratios[slides[0].url] ?? fallbackRatio : fallbackRatio;
  const label = banner.title || 'Promotional banner';

  const renderSlide = (
    key: string,
    style: StyleProp<ViewStyle>,
    children?: React.ReactNode,
    image?: CmsOfferImage,
  ) => {
    const action = getCmsPromotionPress(navigation, module, banner, image);
    const copy = <CmsBannerCopy banner={banner} clickable={Boolean(action)} />;
    return action ? (
      <TouchableOpacity key={key} style={style} activeOpacity={0.9} onPress={action}
        accessibilityRole="button" accessibilityLabel={label}>
        {children}
        {copy}
      </TouchableOpacity>
    ) : <View key={key} style={style}>{children}{copy}</View>;
  };
  const renderImage = (slide: Slide, index = 0) => renderSlide(slide.id, peeking
    ? [styles.peekSlide, { width: slideWidth, aspectRatio, marginRight: index === slides.length - 1 ? PEEK_EDGE : PEEK_GAP }]
    : [{ width: slideWidth, aspectRatio }, dashboardGrid && styles.gridCard], (
    <Animated.Image
      accessibilityLabel={label}
      source={{ uri: slide.url }}
      style={[
        dashboardGrid ? { width: slideWidth, height: slideWidth / aspectRatio } : StyleSheet.absoluteFill,
        !ratios[slide.url] ? styles.imageLoading : null,
      ]}
      resizeMode={module === "mobile_dashboard" ? "contain" : "cover"}
      onLoad={event => handleImageLoad(slide.url, event)}
      onError={() => setFailedImages(current => ({ ...current, [slide.url]: true }))}
    />
  ), slide.image);

  return (
    <View style={styles.wrapper}>
      <View
        onLayout={event => {
          if (event.nativeEvent.layout.width > 0) setWidth(event.nativeEvent.layout.width);
        }}
        style={[
          styles.bannerBox,
          slidingGrid && isCarousel ? { height: slideWidth / aspectRatio, backgroundColor: 'transparent' }
            : columns > 1 && !showColor ? styles.grid : peeking ? styles.peekBox : { aspectRatio },
          dashboardGrid && !isCarousel && !showColor && { justifyContent: 'flex-start', gap: gridGap, backgroundColor: 'transparent' },
        ]}
      >
        {showColor ? (
          renderSlide('color', StyleSheet.absoluteFill)
        ) : !isCarousel ? slides.map(renderImage) : (
          <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false}
            pagingEnabled={!peeking && !slidingGrid}
            snapToInterval={peeking || slidingGrid ? step : undefined}
            snapToAlignment="start"
            decelerationRate={peeking || slidingGrid ? 'fast' : 'normal'}
            disableIntervalMomentum={peeking || slidingGrid}
            contentContainerStyle={slidingGrid ? { gap: gridGap } : peeking ? styles.peekRow : undefined}
            onScrollBeginDrag={() => setDragging(true)}
            onScrollEndDrag={() => setDragging(false)}
            onMomentumScrollEnd={event => {
              setDragging(false);
              setActiveIndex(clamp(Math.round(event.nativeEvent.contentOffset.x / step), 0, positions - 1));
            }}>
            {slides.map(renderImage)}
          </ScrollView>
        )}
        {isCarousel ? (
          <View style={[styles.dots, peeking && styles.peekDots]} pointerEvents="none">
            {slides.slice(0, positions).map((image, index) => (
              <View key={image.id} style={[styles.dot, peeking && styles.peekDot, index === activeIndex ? [styles.activeDot, peeking && styles.peekActiveDot] : null]} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default React.memo(PromotionalBanner);

export const prefetchPromotionalBanner = (module: CmsModuleKey = 'product') =>
  queryClient.prefetchQuery(moduleContentQueryOptions(module));

const styles = StyleSheet.create({
  // Full-bleed: edge to edge, flush under the navbar, no card chrome.
  wrapper: { paddingBottom: 8 },
  bannerBox: { width: '100%', overflow: 'hidden', backgroundColor: '#F1F1F4' },
  peekBox: { backgroundColor: 'transparent', paddingBottom: 18 },
  peekRow: { paddingLeft: PEEK_EDGE },
  peekSlide: { borderRadius: 16, overflow: 'hidden', backgroundColor: '#F1F1F4' },
  peekDots: { bottom: 4 },
  peekDot: { backgroundColor: '#D0D5DD' },
  peekActiveDot: { backgroundColor: '#344054' },
  imageLoading: { opacity: 0.85 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  gridCard: { borderRadius: 12, overflow: 'hidden' },
  dots: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  activeDot: { width: 16, backgroundColor: '#fff' },
});
