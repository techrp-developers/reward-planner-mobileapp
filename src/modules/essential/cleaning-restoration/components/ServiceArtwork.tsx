import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  ARTWORK,
  categoryArtworkKey,
  serviceKindOf,
  type ArtworkKey,
  type ServiceKind,
} from '../assets/cleaningRestorationAssets';
import type { CatalogueItem } from '../api/cleaningRestorationAPI';

type CategoryLike = Pick<CatalogueItem, 'code' | 'name'> & Partial<Pick<CatalogueItem, 'iconKey' | 'imageKey' | 'icon_key'>>;

/**
 * One piece of module artwork, scaled to fit its box without cropping or
 * stretching. Pass an artwork key, or a category (resolved by its icon key,
 * code or name). With no matching artwork it shows `fallbackIcon`, or nothing.
 */
function ServiceArtwork({
  artwork,
  category,
  serviceType,
  width,
  height,
  fallbackIcon,
  fallbackColor = '#68707C',
  style,
}: {
  artwork?: ArtworkKey;
  category?: CategoryLike;
  serviceType?: ServiceKind | { code?: string | null; name?: string | null } | string | null;
  width: number;
  height: number;
  fallbackIcon?: string;
  fallbackColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const kind = typeof serviceType === 'string' && (serviceType === 'cleaning' || serviceType === 'restoration')
    ? serviceType
    : serviceKindOf(serviceType);
  const key = artwork || (category ? categoryArtworkKey(category, kind) : undefined);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.box, { width, height }, style]}
    >
      {key ? (
        <Image source={ARTWORK[key]} style={styles.image} resizeMode="contain" fadeDuration={0} />
      ) : fallbackIcon ? (
        <MaterialCommunityIcons name={fallbackIcon} size={Math.round(Math.min(width, height) * 0.55)} color={fallbackColor} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
});

export default React.memo(ServiceArtwork);
