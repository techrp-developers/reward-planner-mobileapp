import { uniqueProductIds } from '../api/ProductsByIdsAPI';
import type { HomeStackParamList } from '../navigation/types';

/**
 * Shared by CMS banners (Promotional / Offers) and the Dynamic Splash Screen:
 * turns an admin-chosen product-module target into a ProductModule screen.
 *
 *   product, 1 id      -> ProductDescription
 *   product, 2+ ids    -> ProductOffer (fetched by ID, admin order)
 *   category           -> Category listing
 *   subcategory        -> the server-resolved CampaignProducts list (the
 *                         target carries no parent category id)
 *   nothing usable     -> null (tap does nothing)
 */
export type ProductTargetType = 'product' | 'category' | 'subcategory';

export type ProductTargetInput = {
  targetType: string | null | undefined;
  targetId?: unknown;
  targetIds?: unknown;
  title?: string | null;
  contentId?: unknown;
  imageId?: unknown;
};

export type ProductTargetRoute = {
  [K in 'ProductDescription' | 'ProductOffer' | 'Category' | 'CampaignProducts']: {
    screen: K;
    params: HomeStackParamList[K];
  };
}['ProductDescription' | 'ProductOffer' | 'Category' | 'CampaignProducts'];

const positiveId = (value: unknown) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
};

/** target_ids may arrive as an array or a JSON string; falls back to target_id. */
export function readTargetIds(targetIds: unknown, targetId?: unknown): number[] {
  let values = targetIds;
  if (typeof values === 'string') {
    try { values = JSON.parse(values); } catch { values = null; }
  }
  const ids = Array.isArray(values) ? uniqueProductIds(values) : [];
  if (ids.length) return ids;
  const single = positiveId(targetId);
  return single ? [single] : [];
}

export const isProductTargetType = (type: unknown): type is ProductTargetType =>
  type === 'product' || type === 'category' || type === 'subcategory';

export function resolveProductTarget(input: ProductTargetInput): ProductTargetRoute | null {
  const { targetType } = input;
  if (!isProductTargetType(targetType)) return null;
  const ids = readTargetIds(input.targetIds, input.targetId);
  const title = input.title?.trim() || 'Offers';
  const contentId = positiveId(input.contentId);
  const imageId = positiveId(input.imageId);
  const campaignList = (): ProductTargetRoute | null =>
    contentId ? { screen: 'CampaignProducts', params: { contentId, imageId, title } } : null;

  if (targetType === 'product') {
    if (ids.length === 1) return { screen: 'ProductDescription', params: { productId: ids[0] } };
    if (ids.length > 1) return { screen: 'ProductOffer', params: { productIds: ids, title } };
    return campaignList();
  }
  if (targetType === 'category') {
    return ids.length ? { screen: 'Category', params: { categoryId: ids[0], title } } : campaignList();
  }
  return campaignList();
}

// Fast double taps must not push the same screen twice. Keyed per
// destination so tapping a different banner right after still works.
const TAP_LOCK_MS = 800;
const lockedUntil = new Map<string, number>();
export function guardTap(action: () => void, key = 'default'): () => void {
  return () => {
    const now = Date.now();
    if (now < (lockedUntil.get(key) ?? 0)) return;
    lockedUntil.set(key, now + TAP_LOCK_MS);
    action();
  };
}
