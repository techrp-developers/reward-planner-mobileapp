import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Video, { ViewType } from 'react-native-video';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../theme/ThemeContext';
import { fs, rs } from '../../utils/responsive';

export const AD_COLORS = { primary: '#4B0082', secondary: '#6A00FF', highlight: '#FFC83D' };
const MEDIA_RATIO = 2;

export function AdMedia({ src, isVideo, playing }: { src: string; isVideo: boolean; playing: boolean }) {
  const { isDark } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Fill the frame when the artwork nearly fits it; otherwise never crop the message.
  const [fill, setFill] = useState(true);
  if (!src || failed) return null;

  return (
    <View style={[styles.media, { backgroundColor: isDark ? '#1F1F23' : '#F3F0F9' }]}>
      {isVideo ? (
        playing ? <Video
          source={{ uri: src }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
          viewType={ViewType.TEXTURE}
          muted
          controls
          repeat
          disableFocus
          paused={!playing}
          playInBackground={false}
          playWhenInactive={false}
          onError={() => setFailed(true)}
        /> : null
      ) : (
        <Image
          source={{ uri: src }}
          style={[StyleSheet.absoluteFill, !loaded && styles.loading]}
          resizeMode={fill ? 'cover' : 'contain'}
          accessibilityIgnoresInvertColors
          onLoad={event => {
            const { width, height } = event.nativeEvent.source ?? {};
            if (width && height) setFill(Math.abs(width / height / MEDIA_RATIO - 1) < 0.2);
            setLoaded(true);
          }}
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}

export function AdLabels({ sponsored, brand, festival }: { sponsored: boolean; brand: string; festival: string }) {
  const { t } = useTranslation('ads');
  const { isDark } = useAppTheme();
  if (!sponsored && !brand && !festival) return null;
  return (
    <View style={styles.labels}>
      {sponsored ? <Text style={styles.sponsored}>{t('sponsored')}</Text> : null}
      {brand ? (
        <Text style={[styles.brand, { color: isDark ? '#C4B5FD' : AD_COLORS.primary }]} numberOfLines={1}>{brand}</Text>
      ) : null}
      {festival ? <Text style={styles.festival} numberOfLines={1}>{festival}</Text> : null}
    </View>
  );
}

export type AdCardProps = {
  width: number;
  src: string;
  isVideo: boolean;
  playing: boolean;
  sponsored: boolean;
  brand: string;
  festival: string;
  title: string;
  description: string;
  cta: string;
  /** Omitted when the campaign has no destination this app can open. */
  onPress?: () => void;
};

export default function AdCard({ width, src, isVideo, playing, sponsored, brand, festival, title, description, cta, onPress }: AdCardProps) {
  const { isDark, theme } = useAppTheme();
  const { t } = useTranslation('ads');
  return (
    <TouchableOpacity
      activeOpacity={0.88}
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[sponsored ? t('sponsored') : '', brand, title, onPress ? cta : ''].filter(Boolean).join(', ')}
      style={[styles.card, { width, backgroundColor: isDark ? '#141416' : '#FFFFFF', borderColor: isDark ? '#2A2A2E' : '#E9E3F5' }]}
    >
      <AdMedia key={src} src={src} isVideo={isVideo} playing={playing} />
      <View style={styles.copy}>
        <AdLabels sponsored={sponsored} brand={brand} festival={festival} />
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>{title}</Text>
        {description ? (
          <Text style={[styles.description, { color: isDark ? '#A1A1AA' : '#5B6070' }]} numberOfLines={2}>{description}</Text>
        ) : null}
        {onPress ? (
          <View style={styles.cta}><Text style={styles.ctaText} numberOfLines={1}>{cta}</Text></View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: rs(16), borderWidth: 1, overflow: 'hidden' },
  media: { width: '100%', aspectRatio: MEDIA_RATIO, overflow: 'hidden' },
  loading: { opacity: 0 },
  copy: { padding: rs(14), gap: rs(6), alignItems: 'flex-start', flexGrow: 1 },
  labels: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(6) },
  sponsored: {
    fontSize: fs(10), fontWeight: '800', color: '#3B2600', backgroundColor: AD_COLORS.highlight,
    paddingHorizontal: rs(7), paddingVertical: rs(2), borderRadius: rs(6), overflow: 'hidden',
  },
  brand: { fontSize: fs(12), fontWeight: '700', flexShrink: 1 },
  festival: { fontSize: fs(11), fontWeight: '700', color: '#B45309', flexShrink: 1 },
  title: { fontSize: fs(15), fontWeight: '800', letterSpacing: -0.2 },
  description: { fontSize: fs(12.5), lineHeight: fs(18) },
  cta: { marginTop: rs(4), backgroundColor: AD_COLORS.primary, borderRadius: rs(10), paddingHorizontal: rs(14), paddingVertical: rs(8) },
  ctaText: { color: '#FFFFFF', fontSize: fs(12.5), fontWeight: '700' },
});
