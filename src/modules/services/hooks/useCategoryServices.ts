import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getCategoryServices,
  getCachedCategoryServices,
  type CategoryMeta,
  type CategoryServiceItem,
  type CategoryServicesResult,
} from '../services/categoryServices';

type UseCategoryServicesState = {
  loading: boolean;
  error: string | null;
  services: CategoryServiceItem[];
  directServiceId: number | null;
  directTitle?: string;
  /** Name, icon, description and theme fields of the category (when the API sends them). */
  category: CategoryMeta | null;
};

const fromResult = (result: CategoryServicesResult): UseCategoryServicesState =>
  result.kind === 'direct'
    ? {
        loading: false,
        error: null,
        services: [],
        directServiceId: result.serviceId,
        directTitle: result.title,
        category: result.category ?? null,
      }
    : {
        loading: false,
        error: null,
        services: result.services,
        directServiceId: null,
        category: result.category ?? null,
      };

export function useCategoryServices(categoryId: number): UseCategoryServicesState & { refresh: () => Promise<void> } {
  const [state, setState] = useState<UseCategoryServicesState>(() => {
    const cached =
      Number.isFinite(categoryId) && categoryId > 0
        ? getCachedCategoryServices(categoryId)
        : null;

    if (cached) return fromResult(cached);

    return {
      loading: true,
      error: null,
      services: [],
      directServiceId: null,
      category: null,
    };
  });

  useEffect(() => {
    let cancelled = false;

    if (!Number.isFinite(categoryId) || categoryId <= 0) {
      setState({
        loading: false,
        error: 'Invalid category.',
        services: [],
        directServiceId: null,
        category: null,
      });
      return;
    }

    const cached = getCachedCategoryServices(categoryId);
    if (cached) {
      setState(fromResult(cached));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    getCategoryServices(categoryId)
      .then(result => {
        if (cancelled) return;
        setState(fromResult(result));
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          loading: false,
          error: 'Failed to load services. Please try again.',
          services: [],
          directServiceId: null,
          category: null,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  const latestId = useRef(categoryId);
  latestId.current = categoryId;
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  /**
   * Re-read the published listing without a loader: renamed or reordered
   * services, prices and removed (unpublished) services. A failed refresh keeps
   * the current list. A listing never turns into a direct jump while open.
   */
  const refresh = useCallback(async () => {
    const id = categoryId;
    if (!Number.isFinite(id) || id <= 0) return;
    const result = await getCategoryServices(id, true).catch(() => null);
    if (!result || !mounted.current || latestId.current !== id) return;
    setState(prev => {
      if (prev.directServiceId || result.kind === 'direct') return prev;
      const next = fromResult(result);
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
  }, [categoryId]);

  return { ...state, refresh };
}
