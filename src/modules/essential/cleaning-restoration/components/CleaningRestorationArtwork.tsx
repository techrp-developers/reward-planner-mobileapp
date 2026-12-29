import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { normalizeLocalCmsImageUrl } from '../../../../config/apiConfig';
import type { CatalogueItem } from '../api/cleaningRestorationAPI';
import {
  CATEGORY_ART,
  NEUTRAL_ART_BACKGROUND,
  categoryArtworkKey,
  type ServiceKind,
} from '../assets/cleaningRestorationAssets';
import ServiceArtwork from './ServiceArtwork';

const ICONS: Record<string, string> = {
  'sports-shoe': 'shoe-sneaker',
  'leather-shoe': 'shoe-formal',
  bag: 'bag-personal-outline',
  jacket: 'tshirt-crew-outline',
  sofa: 'sofa-outline',
  helmet: 'racing-helmet',
  trolley: 'bag-suitcase-outline',
  toy: 'toy-brick-outline',
  accessory: 'watch-variant',
};

export function iconKeyFor(item: Pick<CatalogueItem, 'code' | 'iconKey'>): string {
  const serverKey = item.iconKey?.trim().toLowerCase();
  if (serverKey && ICONS[serverKey]) return serverKey;

  const code = item.code.toLowerCase();
  if (code.includes('sport') && code.includes('shoe')) return 'sports-shoe';
  if (code.includes('shoe')) return 'leather-shoe';
  if (code.includes('sofa')) return 'sofa';
  if (code.includes('helmet')) return 'helmet';
  if (code.includes('trolley')) return 'trolley';
  if (code.includes('toy')) return 'toy';
  if (code.includes('jacket')) return 'jacket';
  if (code.includes('accessor')) return 'accessory';
  if (code.includes('bag') || code.includes('backpack')) return 'bag';
  return '';
}

export function iconNameFor(item: Pick<CatalogueItem, 'code' | 'iconKey'>): string {
  const key = iconKeyFor(item);
  return key ? ICONS[key] : 'shimmer';
}

/** The pastel background that goes with a category's artwork. */
export function artworkBackgroundFor(
  item: Pick<CatalogueItem, 'code' | 'name'> & Partial<Pick<CatalogueItem, 'iconKey' | 'imageKey'>>,
  serviceKind?: ServiceKind,
) {
  const key = categoryArtworkKey(item, serviceKind);
  return key ? CATEGORY_ART[key].background : NEUTRAL_ART_BACKGROUND;
}

/**
 * A category's artwork on its pastel tile. A CMS image from the service wins;
 * otherwise the bundled artwork; otherwise a matching icon.
 */
export default function CleaningRestorationArtwork({
  item,
  size = 56,
  backgroundColor,
  serviceKind,
}: {
  item: Pick<CatalogueItem, 'code' | 'name'> & Partial<Pick<CatalogueItem, 'iconKey' | 'imageKey' | 'imageUrl' | 'image_url'>>;
  size?: number;
  color?: string;
  backgroundColor?: string;
  serviceKind?: ServiceKind;
}) {
  const tileSize = Math.max(size, 44);
  const radius = Math.round(tileSize * 0.26);
  const imageUri = normalizeLocalCmsImageUrl(item.imageUrl || item.image_url);
  const inset = Math.round(tileSize * 0.12);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, { width: tileSize, height: tileSize, borderRadius: radius, backgroundColor: backgroundColor ?? artworkBackgroundFor(item, serviceKind) }]}
    >
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={{ width: tileSize, height: tileSize, borderRadius: radius }} resizeMode="cover" />
      ) : (
        <ServiceArtwork
          category={item}
          serviceType={serviceKind}
          width={tileSize - inset * 2}
          height={tileSize - inset * 2}
          fallbackIcon={iconNameFor({ code: item.code || '', iconKey: item.iconKey })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
