import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { ServiceKind } from '../assets/cleaningRestorationAssets';
<<<<<<< HEAD
import { lightPalette, radii } from '../theme/cleaningRestorationTokens';
=======
import { bannerYellow, lightPalette, radii } from '../theme/cleaningRestorationTokens';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import ServiceArtwork from './ServiceArtwork';

const COPY: Record<ServiceKind, { title: string }> = {
  cleaning: { title: 'Fresh again.\nLoved for longer.' },
  restoration: { title: 'Restore your\nleather favourites.' },
};

/**
 * The home banner: copy on the left, a composed still life on the right. The
 * copy and the artwork each have their own half, so they never overlap.
 */
function ServiceHeroBanner({ width, kind = 'cleaning' }: { width: number; kind?: ServiceKind }) {
<<<<<<< HEAD
  const height = Math.round(Math.min(168, Math.max(140, width / 2.4)));
=======
  const height = Math.round(Math.min(148, Math.max(120, width / 2.7)));
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  const artWidth = Math.round(width * 0.46);
  // Fit the longest headline line on one line (about 0.44 em per bold character).
  const longestLine = Math.max(...COPY[kind].title.split('\n').map(line => line.length));
  const copyWidth = width - artWidth - 24;
<<<<<<< HEAD
  const titleSize = Math.round(Math.max(18, Math.min(25, width * 0.062, copyWidth / (longestLine * 0.44))));
  return (
    <View style={[styles.banner, { minHeight: height }]} accessibilityRole="summary">
      <LinearGradient
        colors={['#FFF7DA', '#FFEDB0', '#FFE07E']}
=======
  const titleSize = Math.round(Math.max(16, Math.min(19, width * 0.062, copyWidth / (longestLine * 0.44))));
  return (
    <View style={[styles.banner, { minHeight: height }]} accessibilityRole="summary">
      <LinearGradient
        colors={[bannerYellow.light, bannerYellow.main, bannerYellow.edge]}
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.copy, { width: width - artWidth }]}>
        <Text style={[styles.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.18) }]}>{COPY[kind].title}</Text>
        <Text style={styles.subtitle}>Care by United Shine</Text>
      </View>
      <View style={[styles.art, { width: artWidth, height }]}>
        {kind === 'cleaning' ? (
          <>
            <ServiceArtwork artwork="leather-bag" width={artWidth * 0.56} height={height * 0.74} style={[styles.layer, { right: artWidth * 0.03, top: height * 0.07 }]} />
            <ServiceArtwork artwork="sports-shoes" width={artWidth * 0.74} height={height * 0.46} style={[styles.layerLeft, { bottom: height * 0.1 }]} />
            <ServiceArtwork artwork="deep-cleaning" width={artWidth * 0.36} height={height * 0.26} style={[styles.layer, { right: artWidth * 0.02, bottom: height * 0.05 }]} />
            <MaterialCommunityIcons name="star-four-points" size={Math.round(height * 0.15)} color={lightPalette.canvas} style={[styles.layer, { left: artWidth * 0.1, top: height * 0.12 }]} />
            <MaterialCommunityIcons name="star-four-points" size={Math.round(height * 0.09)} color={lightPalette.canvas} style={[styles.layer, { left: artWidth * 0.04, top: height * 0.3 }]} />
          </>
        ) : (
          <>
            <ServiceArtwork artwork="leather-bag" width={artWidth * 0.7} height={height * 0.82} style={[styles.layer, { right: artWidth * 0.04, top: height * 0.08 }]} />
            <ServiceArtwork artwork="leather-shoes" width={artWidth * 0.56} height={height * 0.34} style={[styles.layerLeft, { bottom: height * 0.06 }]} />
            <MaterialCommunityIcons name="star-four-points" size={Math.round(height * 0.13)} color={lightPalette.canvas} style={[styles.layer, { left: artWidth * 0.08, top: height * 0.14 }]} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radii.hero, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' },
  copy: { paddingLeft: 18, paddingRight: 6, paddingVertical: 16 },
<<<<<<< HEAD
  title: { color: lightPalette.ink, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: '#2B2B2B', fontSize: 13.5, lineHeight: 18, marginTop: 8, fontWeight: '500' },
=======
  title: { color: lightPalette.ink, fontWeight: '700', letterSpacing: -0.5 },
  subtitle: { color: '#2B2B2B', fontSize: 13, lineHeight: 18, marginTop: 8, fontWeight: '500' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  // Anchored to the bottom, so a taller banner (large text) keeps the still life grounded.
  art: { position: 'absolute', right: 0, bottom: 0 },
  layer: { position: 'absolute' },
  layerLeft: { position: 'absolute', left: 0 },
});

export default React.memo(ServiceHeroBanner);
