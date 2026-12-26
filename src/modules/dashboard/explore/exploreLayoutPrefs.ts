import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  HealthTileId,
  ProductTileId,
  ServiceTileId,
  TileDef,
  TravelTileId,
} from './ExploreSections';

export type ExploreSectionId =
  | 'discover_services'
  | 'discover_products'
  | 'essentials'
  | 'discover_health'
  | 'travel_play';

export type DiscoverServiceTileId =
  | 'mutual_fund'
  | 'govt_doc'
  | 'insurance'
  | 'tax_filing';

export type EssentialTileId =
  | 'cleaning_restoration'
  | 'laundry'
  | 'saloon'
  | 'house_cleaning';

export interface ExploreTileOrderMap {
  discover_services: DiscoverServiceTileId[];
  discover_products: ProductTileId[];
  essentials: EssentialTileId[];
  discover_health: HealthTileId[];
  travel_play: TravelTileId[];
}

export interface ExploreLayoutConfig {
  sectionOrder: ExploreSectionId[];
  tileOrder: ExploreTileOrderMap;
}

export const DEFAULT_SECTION_ORDER: readonly ExploreSectionId[] = [
  'discover_services',
  'discover_products',
  'essentials',
  'discover_health',
  'travel_play',
];

export const DEFAULT_TILE_ORDER: {
  readonly [K in ExploreSectionId]: readonly ExploreTileOrderMap[K][number][];
} = {
  discover_services: ['mutual_fund', 'govt_doc', 'insurance', 'tax_filing'],
  discover_products: ['beauty', 'electronics', 'fashion', 'home_appliances'],
  essentials: ['cleaning_restoration', 'laundry', 'saloon', 'house_cleaning'],
  discover_health: ['labs', 'wellness', 'gym', 'consultancy'],
  travel_play: ['bus_booking', 'turf_booking'],
};

const LAYOUT_STORAGE_PREFIX = '@rewardsplanners_explore_layout_v1';

export function getExploreLayoutStorageKey(
  userId?: number | string | null,
): string {
  const normalized =
    userId !== null && userId !== undefined && String(userId).trim() !== ''
      ? String(userId).trim()
      : 'guest';
  return `${LAYOUT_STORAGE_PREFIX}:${normalized}`;
}

export function createDefaultExploreLayout(): ExploreLayoutConfig {
  return {
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    tileOrder: {
      discover_services: [...DEFAULT_TILE_ORDER.discover_services],
      discover_products: [...DEFAULT_TILE_ORDER.discover_products],
      essentials: [...DEFAULT_TILE_ORDER.essentials],
      discover_health: [...DEFAULT_TILE_ORDER.discover_health],
      travel_play: [...DEFAULT_TILE_ORDER.travel_play],
    },
  };
}

function normalizeIdOrder<T extends string>(
  candidate: unknown,
  defaults: readonly T[],
): T[] {
  const validSet = new Set<string>(defaults);
  const seen = new Set<T>();
  const result: T[] = [];

  if (Array.isArray(candidate)) {
    for (const entry of candidate) {
      if (typeof entry === 'string' && validSet.has(entry)) {
        const typed = entry as T;
        if (!seen.has(typed)) {
          seen.add(typed);
          result.push(typed);
        }
      }
    }
  }

  for (const id of defaults) {
    if (!seen.has(id)) {
      result.push(id);
    }
  }

  return result;
}

/**
 * Ensures any persisted Explore layout remains valid even as sections or tiles
 * are added, removed, or partially corrupted in storage.
 */
export function normalizeExploreLayout(raw: unknown): ExploreLayoutConfig {
  const obj =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawTileMap =
    obj.tileOrder && typeof obj.tileOrder === 'object'
      ? (obj.tileOrder as Record<string, unknown>)
      : {};

  return {
    sectionOrder: normalizeIdOrder(obj.sectionOrder, DEFAULT_SECTION_ORDER),
    tileOrder: {
      discover_services: normalizeIdOrder(
        rawTileMap.discover_services,
        DEFAULT_TILE_ORDER.discover_services,
      ),
      discover_products: normalizeIdOrder(
        rawTileMap.discover_products,
        DEFAULT_TILE_ORDER.discover_products,
      ),
      essentials: normalizeIdOrder(
        rawTileMap.essentials,
        DEFAULT_TILE_ORDER.essentials,
      ),
      discover_health: normalizeIdOrder(
        rawTileMap.discover_health,
        DEFAULT_TILE_ORDER.discover_health,
      ),
      travel_play: normalizeIdOrder(
        rawTileMap.travel_play,
        DEFAULT_TILE_ORDER.travel_play,
      ),
    },
  };
}

/** Moves an item to `toIndex`, shifting neighbors continuously like home-screen icons. */
export function moveArrayItem<T>(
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

/** Swaps two indices inside an array cleanly. */
export function swapArrayItems<T>(
  list: readonly T[],
  indexA: number,
  indexB: number,
): T[] {
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= list.length ||
    indexB >= list.length
  ) {
    return [...list];
  }
  const next = [...list];
  const temp = next[indexA];
  next[indexA] = next[indexB];
  next[indexB] = temp;
  return next;
}

/** Orders `tiles` according to `orderedIds`, appending any unreferenced items safely. */
export function orderTilesById<T extends string, K extends TileDef<T>>(
  tiles: readonly K[],
  orderedIds: readonly string[],
): K[] {
  const byId = new Map<string, K>();
  for (const tile of tiles) {
    byId.set(tile.id, tile);
  }
  const ordered: K[] = [];
  const used = new Set<string>();
  for (const id of orderedIds) {
    const match = byId.get(id);
    if (match && !used.has(id)) {
      used.add(id);
      ordered.push(match);
    }
  }
  for (const tile of tiles) {
    if (!used.has(tile.id)) {
      ordered.push(tile);
    }
  }
  return ordered;
}

export type GenericServiceTiles = readonly TileDef<ServiceTileId>[];

export async function loadExploreLayout(
  userId?: number | string | null,
): Promise<ExploreLayoutConfig> {
  try {
    const raw = await AsyncStorage.getItem(getExploreLayoutStorageKey(userId));
    if (!raw) return createDefaultExploreLayout();
    return normalizeExploreLayout(JSON.parse(raw));
  } catch {
    return createDefaultExploreLayout();
  }
}

export async function saveExploreLayout(
  layout: ExploreLayoutConfig,
  userId?: number | string | null,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      getExploreLayoutStorageKey(userId),
      JSON.stringify(layout),
    );
  } catch {
    // Non-fatal: layout remains active in current session.
  }
}

export async function resetExploreLayout(
  userId?: number | string | null,
): Promise<ExploreLayoutConfig> {
  try {
    await AsyncStorage.removeItem(getExploreLayoutStorageKey(userId));
  } catch {
    // Non-fatal storage cleanup error.
  }
  return createDefaultExploreLayout();
}
