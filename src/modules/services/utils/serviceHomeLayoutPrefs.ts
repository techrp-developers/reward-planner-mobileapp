import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HomeRenderer } from '../types/ServiceHomeTypes';

export interface ServiceHomeLayoutConfig {
  /** Saved relative order of non-banner sections. */
  movableSectionOrder: string[];
  /** Saved relative item key order per section key. */
  itemOrderBySection: Record<string, string[]>;
}

const STORAGE_PREFIX = '@rewardsplanners_service_home_layout_v1';

const BANNER_RENDERER_SET = new Set<string>([
  'banner_carousel',
  'promotional_banner',
  'brand_promotional_banner',
  'offers_banner',
]);

const LEGACY_BANNER_KEY_SET = new Set<string>([
  'slider',
  'offersBanner',
  'campaigns',
  'banner',
]);

export function isServiceBannerRenderer(renderer: HomeRenderer | string): boolean {
  return BANNER_RENDERER_SET.has(renderer);
}

export function isLegacyServiceBannerKey(sectionKey: string): boolean {
  return LEGACY_BANNER_KEY_SET.has(sectionKey);
}

export function getServiceHomeLayoutStorageKey(
  userId?: number | string | null,
): string {
  const normalized =
    userId !== null && userId !== undefined && String(userId).trim() !== ''
      ? String(userId).trim()
      : 'guest';
  return `${STORAGE_PREFIX}:${normalized}`;
}

export function createEmptyServiceHomeLayout(): ServiceHomeLayoutConfig {
  return {
    movableSectionOrder: [],
    itemOrderBySection: {},
  };
}

export function moveServiceArrayItem<T>(
  list: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return [...list];
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Keeps saved keys that are still present in `currentKeys` in their saved
 * relative order, and appends any newly published keys in backend order.
 */
export function mergeOrderWithCandidates(
  savedOrder: readonly string[] | undefined,
  currentKeys: readonly string[],
): string[] {
  if (!savedOrder || savedOrder.length === 0) {
    return [...currentKeys];
  }
  const validSet = new Set(currentKeys);
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const key of savedOrder) {
    if (validSet.has(key) && !seen.has(key)) {
      seen.add(key);
      merged.push(key);
    }
  }
  for (const key of currentKeys) {
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(key);
    }
  }
  return merged;
}

/**
 * Preserves every pinned item (banners/ads) at its exact slot index while
 * interleaving the user's reordered movable sections into the remaining slots.
 */
export function buildPinnedInterleavedOrder<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  isPinned: (item: T) => boolean,
  savedMovableOrder: readonly string[] | undefined,
): T[] {
  const movableItems = items.filter((item) => !isPinned(item));
  const movableByKey = new Map<string, T>();
  const movableKeys: string[] = [];
  for (const item of movableItems) {
    const key = getKey(item);
    if (!movableByKey.has(key)) {
      movableByKey.set(key, item);
      movableKeys.push(key);
    }
  }

  const orderedMovableKeys = mergeOrderWithCandidates(
    savedMovableOrder,
    movableKeys,
  );
  let movableCursor = 0;

  return items.map((item) => {
    if (isPinned(item)) return item;
    const key = orderedMovableKeys[movableCursor];
    movableCursor += 1;
    return (key ? movableByKey.get(key) : undefined) ?? item;
  });
}

/**
 * Reorders only movable entries while locking every pinned entry in place.
 */
export function reorderWithPinnedSlots<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  isPinned: (item: T) => boolean,
  fromMovableIndex: number,
  toMovableIndex: number,
): { nextItems: T[]; nextMovableOrder: string[] } {
  const movableKeys = items.filter((it) => !isPinned(it)).map(getKey);
  const nextMovableOrder = moveServiceArrayItem(
    movableKeys,
    fromMovableIndex,
    toMovableIndex,
  );
  const nextItems = buildPinnedInterleavedOrder(
    items,
    getKey,
    isPinned,
    nextMovableOrder,
  );
  return { nextItems, nextMovableOrder };
}

/** Reorders a section's service options while preserving new server additions. */
export function orderSectionItemsByKey<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  savedItemOrder: readonly string[] | undefined,
): T[] {
  if (!savedItemOrder || savedItemOrder.length === 0 || items.length <= 1) {
    return [...items];
  }
  const byKey = new Map<string, T>();
  const currentKeys: string[] = [];
  for (const item of items) {
    const key = getKey(item);
    if (!byKey.has(key)) {
      byKey.set(key, item);
      currentKeys.push(key);
    }
  }
  const mergedKeys = mergeOrderWithCandidates(savedItemOrder, currentKeys);
  return mergedKeys
    .map((key) => byKey.get(key))
    .filter((entry): entry is T => entry !== undefined);
}

export function normalizeServiceHomeLayout(
  raw: unknown,
): ServiceHomeLayoutConfig {
  const obj =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const movableSectionOrder = Array.isArray(obj.movableSectionOrder)
    ? Array.from(
        new Set(
          obj.movableSectionOrder.filter(
            (k): k is string => typeof k === 'string' && k.trim().length > 0,
          ),
        ),
      )
    : [];

  const itemOrderBySection: Record<string, string[]> = {};
  if (obj.itemOrderBySection && typeof obj.itemOrderBySection === 'object') {
    for (const [sectionKey, rawList] of Object.entries(
      obj.itemOrderBySection as Record<string, unknown>,
    )) {
      if (Array.isArray(rawList)) {
        itemOrderBySection[sectionKey] = Array.from(
          new Set(
            rawList.filter(
              (k): k is string => typeof k === 'string' && k.trim().length > 0,
            ),
          ),
        );
      }
    }
  }

  return { movableSectionOrder, itemOrderBySection };
}

export async function loadServiceHomeLayout(
  userId?: number | string | null,
): Promise<ServiceHomeLayoutConfig> {
  try {
    const raw = await AsyncStorage.getItem(
      getServiceHomeLayoutStorageKey(userId),
    );
    if (!raw) return createEmptyServiceHomeLayout();
    return normalizeServiceHomeLayout(JSON.parse(raw));
  } catch {
    return createEmptyServiceHomeLayout();
  }
}

type ServiceHomeLayoutListener = (
  storageKey: string,
  config: ServiceHomeLayoutConfig,
) => void;

const layoutListeners = new Set<ServiceHomeLayoutListener>();

export function subscribeServiceHomeLayoutChange(
  listener: ServiceHomeLayoutListener,
): () => void {
  layoutListeners.add(listener);
  return () => {
    layoutListeners.delete(listener);
  };
}

function notifyServiceHomeLayoutChange(
  storageKey: string,
  config: ServiceHomeLayoutConfig,
): void {
  layoutListeners.forEach((listener) => listener(storageKey, config));
}

export async function saveServiceHomeLayout(
  config: ServiceHomeLayoutConfig,
  userId?: number | string | null,
): Promise<void> {
  const storageKey = getServiceHomeLayoutStorageKey(userId);
  const normalized = normalizeServiceHomeLayout(config);
  notifyServiceHomeLayoutChange(storageKey, normalized);
  try {
    await AsyncStorage.setItem(storageKey, JSON.stringify(normalized));
  } catch {
    // Non-blocking UI preference write.
  }
}

export async function resetServiceHomeLayout(
  userId?: number | string | null,
): Promise<ServiceHomeLayoutConfig> {
  const storageKey = getServiceHomeLayoutStorageKey(userId);
  const empty = createEmptyServiceHomeLayout();
  notifyServiceHomeLayoutChange(storageKey, empty);
  try {
    await AsyncStorage.removeItem(storageKey);
  } catch {
    // Ignore storage removal failure.
  }
  return empty;
}
