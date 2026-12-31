import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
} from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { useActiveAuthUserId } from '../../common/auth/utils/activeUserId';
import type { ServiceHomeOrderContextValue } from '../context/ServiceHomeDragContext';
import {
  buildPinnedInterleavedOrder,
  createEmptyServiceHomeLayout,
  getServiceHomeLayoutStorageKey,
  loadServiceHomeLayout,
  reorderWithPinnedSlots,
  saveServiceHomeLayout,
  subscribeServiceHomeLayoutChange,
  type ServiceHomeLayoutConfig,
} from '../utils/serviceHomeLayoutPrefs';

type NavigationWithFocus = {
  addListener?: (event: string, listener: () => void) => (() => void) | undefined;
};

const FallbackNavigationContext = React.createContext<NavigationWithFocus | undefined>(
  undefined,
);
const SafeNavigationContext =
  (NavigationContext as React.Context<NavigationWithFocus | undefined> | undefined) ??
  FallbackNavigationContext;

function configsEqual(a: ServiceHomeLayoutConfig, b: ServiceHomeLayoutConfig): boolean {
  if (a === b) return true;
  if (a.movableSectionOrder.length !== b.movableSectionOrder.length) return false;
  for (let i = 0; i < a.movableSectionOrder.length; i += 1) {
    if (a.movableSectionOrder[i] !== b.movableSectionOrder[i]) return false;
  }
  const aKeys = Object.keys(a.itemOrderBySection);
  const bKeys = Object.keys(b.itemOrderBySection);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    const aList = a.itemOrderBySection[key];
    const bList = b.itemOrderBySection[key];
    if (!bList || aList.length !== bList.length) return false;
    for (let i = 0; i < aList.length; i += 1) {
      if (aList[i] !== bList[i]) return false;
    }
  }
  return true;
}

type UseServiceHomeItemDragHostArgs = {
  enableItemAutoScroll?: boolean;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/**
 * Shared per-user item-order persistence, focus/live sync, and vertical
 * ScrollView lock/auto-scroll host used by both Services Home and Section See All.
 */
export function useServiceHomeItemDragHost({
  enableItemAutoScroll = false,
  onScroll: externalOnScroll,
}: UseServiceHomeItemDragHostArgs = {}) {
  const userId = useActiveAuthUserId();
  const navigation = useContext(SafeNavigationContext);
  const storageKey = getServiceHomeLayoutStorageKey(userId);

  const scrollViewRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const viewportTopRef = useRef(0);
  const contentHeightRef = useRef(0);

  const [layoutConfig, setLayoutConfig] = useState<ServiceHomeLayoutConfig>(() =>
    createEmptyServiceHomeLayout(),
  );
  const [isDraggingAny, setIsDraggingAny] = useState(false);

  const applyLoadedConfig = useCallback((loaded: ServiceHomeLayoutConfig) => {
    setLayoutConfig((prev) => (configsEqual(prev, loaded) ? prev : loaded));
  }, []);

  useEffect(() => {
    let active = true;
    loadServiceHomeLayout(userId).then((loaded) => {
      if (active) applyLoadedConfig(loaded);
    });
    const unsubscribeLayout = subscribeServiceHomeLayoutChange((changedKey, next) => {
      if (active && changedKey === storageKey) {
        applyLoadedConfig(next);
      }
    });
    const unsubscribeFocus = navigation?.addListener?.('focus', () => {
      loadServiceHomeLayout(userId).then((loaded) => {
        if (active) applyLoadedConfig(loaded);
      });
    });
    return () => {
      active = false;
      unsubscribeLayout();
      unsubscribeFocus?.();
    };
  }, [applyLoadedConfig, navigation, storageKey, userId]);

  const handleReorderSectionItems = useCallback(
    (sectionKey: string, orderedKeys: string[]) => {
      setLayoutConfig((prev) => {
        const next: ServiceHomeLayoutConfig = {
          ...prev,
          itemOrderBySection: {
            ...prev.itemOrderBySection,
            [sectionKey]: orderedKeys,
          },
        };
        saveServiceHomeLayout(next, userId).catch(() => undefined);
        return next;
      });
    },
    [userId],
  );

  const handleDragActiveChange = useCallback((dragging: boolean) => {
    scrollViewRef.current?.setNativeProps?.({ scrollEnabled: !dragging });
    setIsDraggingAny(dragging);
  }, []);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = e.nativeEvent.contentOffset.y;
      externalOnScroll?.(e);
    },
    [externalOnScroll],
  );

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    viewportHeightRef.current = e.nativeEvent.layout.height;
    const node = scrollViewRef.current as
      | (ScrollView & {
          measureInWindow?: (cb: (x: number, y: number) => void) => void;
        })
      | null;
    node?.measureInWindow?.((_x, y) => {
      if (typeof y === 'number' && Number.isFinite(y)) {
        viewportTopRef.current = y;
      }
    });
  }, []);

  const handleContentSizeChange = useCallback((_w: number, h: number) => {
    contentHeightRef.current = h;
  }, []);

  const getScrollY = useCallback(() => scrollYRef.current, []);
  const getViewportHeight = useCallback(() => viewportHeightRef.current, []);
  const getViewportTop = useCallback(() => viewportTopRef.current, []);

  const handleScrollByDelta = useCallback((deltaY: number): number => {
    const maxScroll = Math.max(
      0,
      contentHeightRef.current - viewportHeightRef.current,
    );
    const prev = scrollYRef.current;
    const next = Math.max(0, Math.min(maxScroll, prev + deltaY));
    const applied = next - prev;
    if (applied !== 0) {
      scrollYRef.current = next;
      scrollViewRef.current?.scrollTo({ y: next, animated: false });
    }
    return applied;
  }, []);

  const orderContextValue = useMemo<ServiceHomeOrderContextValue>(
    () => ({
      insideDragHost: true,
      enableItemAutoScroll,
      itemOrderBySection: layoutConfig.itemOrderBySection,
      onReorderSectionItems: handleReorderSectionItems,
      onItemDragActiveChange: handleDragActiveChange,
      ...(enableItemAutoScroll
        ? {
            getScrollY,
            getViewportHeight,
            getViewportTop,
            onRequestScrollBy: handleScrollByDelta,
          }
        : {}),
    }),
    [
      enableItemAutoScroll,
      getScrollY,
      getViewportHeight,
      getViewportTop,
      handleDragActiveChange,
      handleReorderSectionItems,
      handleScrollByDelta,
      layoutConfig.itemOrderBySection,
    ],
  );

  return {
    userId,
    layoutConfig,
    setLayoutConfig,
    scrollViewRef,
    isDraggingAny,
    orderContextValue,
    getScrollY,
    getViewportHeight,
    handleScrollByDelta,
    handleDragActiveChange,
    scrollViewProps: {
      scrollEnabled: !isDraggingAny,
      onScroll: handleScroll,
      onLayout: handleLayout,
      onContentSizeChange: handleContentSizeChange,
      scrollEventThrottle: 16 as const,
      showsVerticalScrollIndicator: false,
    },
  };
}

type UseServiceHomeDragControllerArgs<T> = {
  items: readonly T[];
  getKey: (item: T) => string;
  isPinned: (item: T) => boolean;
  isDark: boolean;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/**
 * Coordinates per-user section/item order persistence, pinned banner
 * constraints, and parent ScrollView lock/auto-scroll during drag-and-drop.
 */
export function useServiceHomeDragController<T>({
  items,
  getKey,
  isPinned,
  isDark,
  onScroll: externalOnScroll,
}: UseServiceHomeDragControllerArgs<T>) {
  const host = useServiceHomeItemDragHost({
    enableItemAutoScroll: false,
    onScroll: externalOnScroll,
  });

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const getKeyRef = useRef(getKey);
  getKeyRef.current = getKey;
  const isPinnedRef = useRef(isPinned);
  isPinnedRef.current = isPinned;

  const { userId, setLayoutConfig } = host;

  const orderedItems = useMemo(
    () =>
      buildPinnedInterleavedOrder(
        items,
        getKey,
        isPinned,
        host.layoutConfig.movableSectionOrder,
      ),
    [items, getKey, isPinned, host.layoutConfig.movableSectionOrder],
  );

  const handleReorderMovableSections = useCallback(
    (fromMovableIndex: number, toMovableIndex: number) => {
      setLayoutConfig((prev) => {
        const currentOrdered = buildPinnedInterleavedOrder(
          itemsRef.current,
          getKeyRef.current,
          isPinnedRef.current,
          prev.movableSectionOrder,
        );
        const { nextMovableOrder } = reorderWithPinnedSlots(
          currentOrdered,
          getKeyRef.current,
          isPinnedRef.current,
          fromMovableIndex,
          toMovableIndex,
        );
        const next: ServiceHomeLayoutConfig = {
          ...prev,
          movableSectionOrder: nextMovableOrder,
        };
        saveServiceHomeLayout(next, userId).catch(() => undefined);
        return next;
      });
    },
    [setLayoutConfig, userId],
  );

  return {
    orderedItems,
    scrollViewRef: host.scrollViewRef,
    isDraggingAny: host.isDraggingAny,
    orderContextValue: host.orderContextValue,
    scrollViewProps: host.scrollViewProps,
    sectionListProps: {
      isDark,
      getScrollY: host.getScrollY,
      getViewportHeight: host.getViewportHeight,
      onRequestScrollBy: host.handleScrollByDelta,
      onReorderMovableSections: handleReorderMovableSections,
      onDragActiveChange: host.handleDragActiveChange,
    },
  };
}
