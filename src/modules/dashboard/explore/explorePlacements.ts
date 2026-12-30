import { DEFAULT_SECTION_ORDER, type ExploreSectionId } from './exploreLayoutPrefs';

const banners = ['promotional_banner', 'offers_banner', 'brand_promotional_banner'] as const;
export type ExploreBanner = typeof banners[number];
const fallback = [
  'promotional_banner', 'discover_services', 'offers_banner', 'discover_products',
  'brand_promotional_banner', 'essentials', 'discover_health', 'travel_play',
];

// Keep each banner with its named section when an employee rearranges their tiles.
export function explorePlacements(input?: readonly string[], savedOrder = DEFAULT_SECTION_ORDER) {
  const order = Array.isArray(input) && input.length === fallback.length &&
    fallback.every(key => input.includes(key)) ? input : fallback;
  const slots: Partial<Record<ExploreSectionId | 'top', ExploreBanner[]>> = {};
  const sections: ExploreSectionId[] = [];
  let anchor: ExploreSectionId | 'top' = 'top';
  for (const key of order) {
    if (DEFAULT_SECTION_ORDER.includes(key as ExploreSectionId)) {
      anchor = key as ExploreSectionId;
      sections.push(anchor);
    } else {
      (slots[anchor] ??= []).push(key as ExploreBanner);
    }
  }
  // Preserve an employee's explicit section layout. Tile-only changes still follow the CMS.
  const personalized = savedOrder.some((id, index) => id !== DEFAULT_SECTION_ORDER[index]);
  return { slots, sectionOrder: personalized ? savedOrder : sections };
}
