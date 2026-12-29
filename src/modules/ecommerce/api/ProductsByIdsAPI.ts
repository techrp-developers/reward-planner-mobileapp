import api from '../../common/auth/api/axios';

export const PRODUCTS_BY_IDS_BATCH = 50;

/** Positive integer IDs, duplicates removed, first occurrence's order kept. */
export function uniqueProductIds(ids: readonly unknown[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const raw of ids) {
    const id = Number(raw);
    if (Number.isSafeInteger(id) && id > 0 && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * GET /v1/product/by-ids in batches of 50 (run side by side). The server
 * silently drops unlisted / unsellable products; the result is returned in
 * the admin's order (the order of `ids`), each product once.
 */
export async function fetchProductsByIds(ids: readonly unknown[]): Promise<any[]> {
  const ordered = uniqueProductIds(ids);
  if (!ordered.length) return [];

  const batches: number[][] = [];
  for (let i = 0; i < ordered.length; i += PRODUCTS_BY_IDS_BATCH) {
    batches.push(ordered.slice(i, i + PRODUCTS_BY_IDS_BATCH));
  }

  const responses = await Promise.all(
    batches.map(batch => api.get('/v1/product/by-ids', { params: { ids: batch.join(',') } })),
  );

  const byId = new Map<number, any>();
  for (const response of responses) {
    const payload = response.data;
    if (!payload?.success || !Array.isArray(payload.data)) {
      throw new Error(payload?.message || 'Failed to load products');
    }
    for (const product of payload.data) {
      const id = Number(product?.product_id ?? product?.id);
      if (id > 0 && !byId.has(id)) byId.set(id, product);
    }
  }

  return ordered.map(id => byId.get(id)).filter(Boolean);
}
