/**
 * Module-level in-memory service cache.
 *
 * Stores normalised ServiceData keyed by serviceId with a 5-minute TTL.
 * Because this module is a singleton, any component that calls
 * `prefetchService(id)` before navigating will warm the cache so that
 * `useServiceDetails(id)` inside the destination screen returns
 * immediately — no loader required.
 */

import { getServiceDetails } from '../api/ServiceAPI';
import { normalizeServiceData } from './normalizeServiceData';
import type { NormalizedServiceData } from '../types/ServiceTypes';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

type CacheEntry = {
  data: NormalizedServiceData;
  timestamp: number;
};

const cache = new Map<number, CacheEntry>();
const inFlight = new Map<number, Promise<NormalizedServiceData | null>>();

/** Read a valid (non-expired) entry or return null. */
export function getCachedService(serviceId: number): NormalizedServiceData | null {
  const entry = cache.get(serviceId);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(serviceId);
    return null;
  }
  return entry.data;
}

/** Write an entry into the cache. */
export function setCachedService(serviceId: number, data: NormalizedServiceData): void {
  cache.set(serviceId, { data, timestamp: Date.now() });
}

/** Remove a specific entry (force-refresh on next access). */
export function invalidateCachedService(serviceId: number): void {
  cache.delete(serviceId);
}

/**
 * Prefetch and return normalised service details.
 * - Returns cached data when available.
 * - Deduplicates concurrent requests by serviceId.
 */
export async function prefetchServiceDetails(
  serviceId: number,
): Promise<NormalizedServiceData | null> {
  if (!Number.isFinite(serviceId) || serviceId <= 0) {
    return null;
  }

  const cached = getCachedService(serviceId);
  if (cached) {
    return cached;
  }

  const running = inFlight.get(serviceId);
  if (running) {
    return running;
  }

  const request = getServiceDetails(serviceId)
    .then((res) => {
      const normalized = normalizeServiceData(res);
      setCachedService(serviceId, normalized);
      return normalized;
    })
    .catch(() => {
      return null;
    })
    .finally(() => {
      inFlight.delete(serviceId);
    });

  inFlight.set(serviceId, request);
  return request;
}

export type ServiceRevalidation =
  | { status: 'ok'; data: NormalizedServiceData }
  | { status: 'unavailable' }
  | { status: 'error' };

const freshInFlight = new Map<number, Promise<ServiceRevalidation>>();

/**
 * Fetch the latest published details, ignoring the TTL (screen refresh). The
 * cache is updated so other screens read the new data. A 404/410 means the
 * service was unpublished or removed; any other failure keeps the cached data.
 * Concurrent calls for one service share a single request.
 */
export function revalidateServiceDetails(serviceId: number): Promise<ServiceRevalidation> {
  const running = freshInFlight.get(serviceId);
  if (running) return running;
  const request = getServiceDetails(serviceId)
    .then((res): ServiceRevalidation => {
      const normalized = normalizeServiceData(res);
      if (!normalized) return { status: 'error' };
      setCachedService(serviceId, normalized);
      return { status: 'ok', data: normalized };
    })
    .catch((error: any): ServiceRevalidation => {
      const code = Number(error?.response?.status ?? error?.status ?? 0);
      if (code === 404 || code === 410) {
        invalidateCachedService(serviceId);
        return { status: 'unavailable' };
      }
      return { status: 'error' };
    })
    .finally(() => { freshInFlight.delete(serviceId); });
  freshInFlight.set(serviceId, request);
  return request;
}

/**
 * Fire-and-forget prefetch.
 * Call this BEFORE navigating so CartScreen finds data in the cache.
 * Safe to call multiple times — repeated calls are no-ops if cache is warm.
 */
export async function prefetchService(serviceId: number): Promise<void> {
  await prefetchServiceDetails(serviceId);
}
