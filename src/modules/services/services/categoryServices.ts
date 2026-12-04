import { getServiceByCategory } from '../api/ServiceAPI';
import { parseCustomerPricing } from '../utils/customerPricing';
import type { ServicePricing } from '../types/ServiceHomeTypes';

const CATEGORY_CACHE_TTL_MS = 5 * 60 * 1000;

export type CategoryServiceItem = {
  id: number;
  name: string;
  description: string;
  price: string;
  estimated_days: number;
  service_image: string;
  rating: number;
  review_count: number;
  /** customer_pricing of the starting (representative) variant; null on older servers. */
  pricing: ServicePricing | null;
  /** Variants differ in price: show "From" (backend is_starting_price). */
  isStartingPrice: boolean;
  /** The variant the shown price belongs to, so details opens on the same price. */
  startingVariantId: number | null;
  /** purchasable_variant_count === 0: nothing can be booked, show Enquire Now. */
  enquiryOnly: boolean;
};

const variantIdOf = (value: unknown) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

export type CategoryServicesResult =
  | {
      kind: 'direct';
      serviceId: number;
      title?: string;
      categoryId: number;
    }
  | {
      kind: 'list';
      services: CategoryServiceItem[];
      categoryId: number;
    };

type CachedCategoryResponse = {
  timestamp: number;
  result: CategoryServicesResult;
};

const categoryCache = new Map<number, CachedCategoryResponse>();

function normalizeListPayload(response: any, categoryId: number): CategoryServicesResult {
  const servicesFromList = Array.isArray(response?.services) ? response.services : [];

  if (servicesFromList.length > 0) {
    const services: CategoryServiceItem[] = servicesFromList.map((s: any) => ({
      id: Number(s?.id) || 0,
      name: s?.name || 'Service',
      description: s?.description || '',
      price: String(s?.price || '0'),
      estimated_days: Number(s?.estimated_days || 0),
      service_image: s?.service_image || response?.category?.icon || '',
      rating: Number(s?.rating || 0),
      review_count: Number(s?.review_count || 0),
      pricing: parseCustomerPricing(s?.customer_pricing),
      isStartingPrice: s?.is_starting_price === true,
      startingVariantId: variantIdOf(
        s?.starting_variant_id ?? s?.representative_variant?.variant_id ?? s?.customer_pricing?.variant_id,
      ),
      enquiryOnly: s?.purchasable_variant_count === 0,
    }));

    return {
      kind: 'list',
      services,
      categoryId,
    };
  }

  const variants = Array.isArray(response?.variants) ? response.variants : [];
  const services: CategoryServiceItem[] = variants.map((v: any) => ({
    id: Number(v?.id) || 0,
    name: v?.title || v?.variant_name || response?.service?.name || 'Service',
    description: v?.short_description || response?.service?.description || '',
    price: String(v?.price || '0'),
    estimated_days: Number(v?.estimated_days || 0),
    service_image: response?.service?.service_image || response?.category?.icon || '',
    rating: Number(response?.service?.rating || 0),
    review_count: Number(response?.service?.review_count || 0),
    pricing: parseCustomerPricing(v?.customer_pricing),
    isStartingPrice: false,
    startingVariantId: variantIdOf(v?.id),
    enquiryOnly: false,
  }));

  return {
    kind: 'list',
    services,
    categoryId,
  };
}

export function getCachedCategoryServices(categoryId: number): CategoryServicesResult | null {
  const cached = categoryCache.get(categoryId);
  if (!cached) return null;

  if (Date.now() - cached.timestamp > CATEGORY_CACHE_TTL_MS) {
    categoryCache.delete(categoryId);
    return null;
  }

  return cached.result;
}

export async function getCategoryServices(categoryId: number): Promise<CategoryServicesResult> {
  if (!Number.isFinite(categoryId) || categoryId <= 0) {
    return {
      kind: 'list',
      services: [],
      categoryId,
    };
  }

  const cached = getCachedCategoryServices(categoryId);
  if (cached) return cached;

  const response = await getServiceByCategory(categoryId);

  let result: CategoryServicesResult;

  if (response?.success && response?.type === 'direct') {
    const serviceId = Number(response?.service?.id || 0);
    result = {
      kind: 'direct',
      serviceId,
      title: response?.category?.name,
      categoryId,
    };
  } else {
    result = normalizeListPayload(response, categoryId);
  }

  categoryCache.set(categoryId, {
    timestamp: Date.now(),
    result,
  });

  return result;
}

export function invalidateCategoryServices(categoryId: number): void {
  categoryCache.delete(categoryId);
}
