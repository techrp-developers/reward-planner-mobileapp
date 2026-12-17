import type { NavigationProp } from '@react-navigation/native';
import {
  getAllServiceCategories,
  getServiceByCategory,
} from '../../services/api/ServiceAPI';
import { prefetchService } from '../../services/utils/serviceCache';
import {
  fetchAllCategories,
  fetchCategoriesScreenAll,
  fetchSearchSuggestions,
} from '../../ecommerce/api/ProductApi';

export interface ServiceCategoryRecord {
  id?: number | string;
  category_id?: number | string;
  name?: string;
  category_name?: string;
  display_type?: string;
}

export interface ProductSubcategoryRecord {
  id?: number | string;
  subcategory_id?: number | string;
  name?: string;
  subcategory_name?: string;
}

export interface ProductCategoryRecord {
  id?: number | string;
  category_id?: number | string;
  name?: string;
  category_name?: string;
  subcategories?: ProductSubcategoryRecord[];
}

export type AppNavigation = NavigationProp<Record<string, any>>;

function getRecordId(record?: {
  id?: number | string;
  category_id?: number | string;
  subcategory_id?: number | string;
}): number | string | undefined {
  const candidate = record?.id ?? record?.category_id ?? record?.subcategory_id;
  if (candidate === undefined || candidate === null || candidate === '') {
    return undefined;
  }
  return candidate;
}

function getRecordName(record?: {
  name?: string;
  category_name?: string;
  subcategory_name?: string;
}): string {
  return String(
    record?.name ?? record?.category_name ?? record?.subcategory_name ?? '',
  ).trim();
}

/**
 * Finds the best match iterating keywords from most specific to broadest so
 * e.g. "home appliances" prefers "Home Appliances" over "Home Decor".
 */
export function matchByKeywords<T>(
  items: readonly T[],
  getLabel: (item: T) => string | undefined,
  keywords: readonly string[],
): T | undefined {
  for (const rawKeyword of keywords) {
    const keyword = rawKeyword.toLowerCase();
    const match = items.find(item =>
      (getLabel(item) || '').toLowerCase().includes(keyword),
    );
    if (match) return match;
  }
  return undefined;
}

export function extractProductCategories(
  payload: unknown,
): ProductCategoryRecord[] {
  if (Array.isArray(payload)) {
    return payload as ProductCategoryRecord[];
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const nestedData =
      obj.data && typeof obj.data === 'object'
        ? (obj.data as Record<string, unknown>)
        : undefined;
    const candidates = [
      obj.data,
      obj.categories,
      obj.items,
      nestedData?.categories,
      nestedData?.items,
    ];
    const found = candidates.find(Array.isArray);
    if (found) return found as ProductCategoryRecord[];
  }
  return [];
}

export function navigateToProductModule(
  navigation: AppNavigation,
  screen: string = 'Home',
  params?: Record<string, unknown>,
) {
  navigation.navigate('Home', {
    screen: 'ProductModule',
    params: { screen, params },
    moduleName: 'Product',
  });
}

export function navigateToServiceModule(
  navigation: AppNavigation,
  screen: string = 'Home',
  params?: Record<string, unknown>,
) {
  navigation.navigate('Home', {
    screen: 'ServicesModule',
    params: { screen, params },
    moduleName: 'Services',
  });
}

export async function openServiceTile(
  navigation: AppNavigation,
  categories: readonly ServiceCategoryRecord[],
  options: {
    label: string;
    keywords: readonly string[];
    routeHint: 'mutual_fund' | 'govt_doc' | 'insurance' | 'tax_filing';
  },
) {
  const { label, keywords, routeHint } = options;

  if (routeHint === 'mutual_fund') {
    navigateToServiceModule(navigation, 'MutualFundCalculators');
    return;
  }

  let availableCategories = categories;
  if (availableCategories.length === 0) {
    try {
      const fetched = await getAllServiceCategories();
      if (Array.isArray(fetched)) {
        availableCategories = fetched as ServiceCategoryRecord[];
      }
    } catch {
      availableCategories = [];
    }
  }

  const matched = matchByKeywords(
    availableCategories,
    c => getRecordName(c),
    keywords,
  );
  const categoryId = Number(getRecordId(matched));

  if (Number.isFinite(categoryId) && categoryId > 0) {
    const title = getRecordName(matched) || label;
    const displayType = String(matched?.display_type || '').toLowerCase();

    if (displayType === 'direct' || displayType === '') {
      try {
        const res = await getServiceByCategory(categoryId);
        const directServiceId = Number(
          (res as any)?.service?.id ?? (res as any)?.service?.service_id ?? 0,
        );
        if (
          res?.type === 'direct' &&
          Number.isFinite(directServiceId) &&
          directServiceId > 0
        ) {
          prefetchService(directServiceId);
          navigateToServiceModule(navigation, 'ServiceDescription', {
            serviceId: directServiceId,
            categoryId,
            title,
          });
          return;
        }
      } catch {
        // Fall back to category listing screen if direct detail check fails
      }
    }

    navigateToServiceModule(navigation, 'Government_Document_Screen', {
      categoryId,
    });
    return;
  }

  if (routeHint === 'insurance') {
    navigateToServiceModule(navigation, 'Health');
    return;
  }

  navigateToServiceModule(navigation, 'Home');
}

export async function openProductTile(
  navigation: AppNavigation,
  categories: readonly ProductCategoryRecord[],
  options: {
    label: string;
    keywords: readonly string[];
  },
) {
  const { label, keywords } = options;

  let availableCategories = categories;
  if (availableCategories.length === 0) {
    try {
      const treeRes = await fetchCategoriesScreenAll();
      availableCategories = extractProductCategories(treeRes);
      if (availableCategories.length === 0) {
        const listRes = await fetchAllCategories();
        availableCategories = extractProductCategories(listRes);
      }
    } catch {
      availableCategories = [];
    }
  }

  // Check each keyword in specificity order: top-level category first, then subcategories
  for (const rawKeyword of keywords) {
    const keyword = rawKeyword.toLowerCase();

    const matchedCat = availableCategories.find(c =>
      getRecordName(c).toLowerCase().includes(keyword),
    );
    const matchedCatId = getRecordId(matchedCat);
    if (matchedCat && matchedCatId !== undefined) {
      navigateToProductModule(navigation, 'Category', {
        categoryId: matchedCatId,
        title: getRecordName(matchedCat) || label,
      });
      return;
    }

    for (const parent of availableCategories) {
      const parentId = getRecordId(parent);
      if (parentId === undefined || !Array.isArray(parent.subcategories)) {
        continue;
      }
      const matchedSub = parent.subcategories.find(sub =>
        getRecordName(sub).toLowerCase().includes(keyword),
      );
      const matchedSubId = getRecordId(matchedSub);
      if (matchedSub && matchedSubId !== undefined) {
        navigateToProductModule(navigation, 'Category', {
          categoryId: parentId,
          title: getRecordName(parent) || label,
          subcategoryId: matchedSubId,
          subcategoryTitle: getRecordName(matchedSub),
        });
        return;
      }
    }
  }

  // 3. Secondary lookup via search suggestions for deep category/subcategory links
  try {
    const suggestionRes = await fetchSearchSuggestions(label);
    const suggestions: any[] = Array.isArray(suggestionRes?.suggestions)
      ? suggestionRes.suggestions
      : Array.isArray(suggestionRes?.data)
        ? suggestionRes.data
        : [];
    const target = suggestions.find(
      s => s?.navigation?.category_id || s?.category_id,
    );
    const sugCatId = target?.navigation?.category_id ?? target?.category_id;
    if (sugCatId !== undefined && sugCatId !== null) {
      const sugSubId =
        target?.navigation?.subcategory_id ?? target?.subcategory_id;
      navigateToProductModule(navigation, 'Category', {
        categoryId: sugCatId,
        title: target?.category_name || target?.title || label,
        ...(sugSubId !== undefined && sugSubId !== null
          ? {
              subcategoryId: sugSubId,
              subcategoryTitle: target?.subcategory_name || target?.title,
            }
          : {}),
      });
      return;
    }
  } catch {
    // Fall back to CategoriesScreen below
  }

  navigateToProductModule(navigation, 'CategoriesScreen');
}
