import type { ImageSourcePropType } from 'react-native';

/**
 * Artwork for the Cleaning & Restoration module.
 *
 * The SVGs in this folder are the source artwork. The app loads the WebP
 * files in rendered/ (@1x, @2x, @3x), which
 * scripts/render-cleaning-restoration-artwork.cjs makes from them. Each
 * SVG is an auto-traced illustration with hundreds of paths, too many native
 * nodes to draw in a scrolling grid on low-end Android.
 *
 * Every require below is static so Metro can bundle the files.
 */
export const ARTWORK = {
  'sports-shoes': require('./rendered/sports-shoes.webp'),
  'leather-shoes': require('./rendered/leather-shoes.webp'),
  'bags-backpacks': require('./rendered/bags-backpacks.webp'),
  jackets: require('./rendered/jackets.webp'),
  sofas: require('./rendered/sofas.webp'),
  helmets: require('./rendered/helmets.webp'),
  'trolley-bags': require('./rendered/trolley-bags.webp'),
  'soft-toys': require('./rendered/soft-toys.webp'),
  'leather-bag': require('./rendered/leather-bag.webp'),
  'leather-accessories': require('./rendered/leather-accessories.webp'),
  'leather-jacket': require('./rendered/leather-jacket.webp'),
  'leather-sofa': require('./rendered/leather-sofa.webp'),
  cleaning: require('./rendered/cleaning.webp'),
  restoration: require('./rendered/restoration.webp'),
  'deep-cleaning': require('./rendered/deep-cleaning.webp'),
  'stain-removal': require('./rendered/stain-removal.webp'),
  'odour-removal': require('./rendered/odour-removal.webp'),
} satisfies Record<string, ImageSourcePropType>;

export type ArtworkKey = keyof typeof ARTWORK;
export type CategoryArtworkKey = Exclude<ArtworkKey, 'cleaning' | 'restoration' | 'deep-cleaning' | 'stain-removal' | 'odour-removal'>;
export type ServiceKind = 'cleaning' | 'restoration';

/**
 * How each category's artwork sits in its card: the share of the card's
 * width and height it may use. Wide items (shoes, sofas) get a wider box,
 * tall ones (bags, jackets, luggage, toys) a taller, narrower one.
 */
export const CATEGORY_ART: Record<CategoryArtworkKey, { background: string; width: number; height: number }> = {
  'sports-shoes': { background: '#FFF7CD', width: 0.5, height: 0.78 },
  'leather-shoes': { background: '#FCEBDD', width: 0.5, height: 0.78 },
  'bags-backpacks': { background: '#FFF6E6', width: 0.4, height: 0.86 },
  jackets: { background: '#E4F2FC', width: 0.42, height: 0.86 },
  sofas: { background: '#E8F5E6', width: 0.5, height: 0.76 },
  helmets: { background: '#EAEDF3', width: 0.44, height: 0.82 },
  'trolley-bags': { background: '#F0E9FC', width: 0.36, height: 0.9 },
  'soft-toys': { background: '#FDE8EC', width: 0.42, height: 0.88 },
  'leather-bag': { background: '#FFF2DD', width: 0.42, height: 0.86 },
  'leather-accessories': { background: '#F2EAFB', width: 0.42, height: 0.78 },
  'leather-jacket': { background: '#E4F2FC', width: 0.42, height: 0.88 },
  'leather-sofa': { background: '#F9E8DC', width: 0.5, height: 0.76 },
};
export const NEUTRAL_ART_BACKGROUND = '#FFF8E4';

/** Treatment option codes from the category form, mapped to their artwork. */
const TREATMENT_ART: Record<string, ArtworkKey> = {
  DEEP_CLEANING: 'deep-cleaning',
  STAIN_REMOVAL: 'stain-removal',
  ODOUR_REMOVAL: 'odour-removal',
  ODOR_REMOVAL: 'odour-removal',
};
export const treatmentArtwork = (code: string): ArtworkKey | undefined => TREATMENT_ART[code.trim().toUpperCase()];

const isArtworkKey = (value: string): value is CategoryArtworkKey => value in CATEGORY_ART;

/** Cleaning or Restoration, from a service type's code or name. */
export function serviceKindOf(type?: { code?: string | null; name?: string | null } | string | null): ServiceKind | undefined {
  const text = (typeof type === 'string' ? type : `${type?.code || ''} ${type?.name || ''}`).toLowerCase();
  if (text.includes('restor')) return 'restoration';
  if (text.includes('clean')) return 'cleaning';
  return undefined;
}

/**
 * The artwork for a category. It uses, in order: an icon or image key from
 * the service that names an artwork, the category code, then its name (an
 * enquiry only keeps the category name). The service type decides between a
 * plain and a leather variant when the category alone does not say.
 */
export function categoryArtworkKey(
  category: { code?: string | null; name?: string | null; iconKey?: string | null; imageKey?: string | null; icon_key?: string | null },
  serviceKind?: ServiceKind,
): CategoryArtworkKey | undefined {
  for (const key of [category.iconKey, category.icon_key, category.imageKey]) {
    const normalized = key?.trim().toLowerCase().replace(/[\s_]+/g, '-');
    if (normalized && isArtworkKey(normalized)) return normalized;
  }
  const text = `${category.code || ''} ${category.name || ''} ${category.iconKey || category.icon_key || ''}`.toLowerCase().replace(/[_-]+/g, ' ');
  if (!text.trim()) return undefined;
  const leather = text.includes('leather') || serviceKind === 'restoration';
  if (text.includes('sport') || text.includes('sneaker')) return 'sports-shoes';
  if (text.includes('shoe') || text.includes('footwear')) return 'leather-shoes';
  if (text.includes('accessor') || text.includes('wallet') || text.includes('belt')) return 'leather-accessories';
  if (text.includes('jacket')) return leather ? 'leather-jacket' : 'jackets';
  if (text.includes('sofa') || text.includes('couch')) return leather ? 'leather-sofa' : 'sofas';
  if (text.includes('helmet')) return 'helmets';
  if (text.includes('trolley') || text.includes('luggage') || text.includes('suitcase')) return 'trolley-bags';
  if (text.includes('toy') || text.includes('teddy') || text.includes('plush')) return 'soft-toys';
  if (text.includes('backpack')) return 'bags-backpacks';
  if (text.includes('bag')) return leather ? 'leather-bag' : 'bags-backpacks';
  return undefined;
}
