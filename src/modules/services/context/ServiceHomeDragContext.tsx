import React, { createContext, useContext } from 'react';
import type { GestureResponderEvent } from 'react-native';

export type ServiceSectionDragTriggerProps = {
  onLongPress: () => void;
  onPressOut: (event?: GestureResponderEvent) => void;
  delayLongPress: number;
  isDraggingSection: boolean;
};

const SectionDragTriggerContext =
  createContext<ServiceSectionDragTriggerProps | null>(null);

export function ServiceSectionDragProvider({
  value,
  children,
}: {
  value: ServiceSectionDragTriggerProps | null;
  children: React.ReactNode;
}) {
  return (
    <SectionDragTriggerContext.Provider value={value}>
      {children}
    </SectionDragTriggerContext.Provider>
  );
}

export function useServiceSectionDragTrigger():
  | ServiceSectionDragTriggerProps
  | null {
  return useContext(SectionDragTriggerContext);
}

export interface ServiceHomeOrderContextValue {
  insideDragHost: boolean;
  enableItemAutoScroll?: boolean;
  itemOrderBySection: Record<string, string[]>;
  onReorderSectionItems: (sectionKey: string, orderedKeys: string[]) => void;
  onItemDragActiveChange: (dragging: boolean) => void;
  getScrollY?: () => number;
  getViewportHeight?: () => number;
  getViewportTop?: () => number;
  onRequestScrollBy?: (deltaY: number) => number;
}

const DEFAULT_ORDER_CONTEXT: ServiceHomeOrderContextValue = {
  insideDragHost: false,
  itemOrderBySection: {},
  onReorderSectionItems: () => undefined,
  onItemDragActiveChange: () => undefined,
};

const ServiceHomeOrderContext =
  createContext<ServiceHomeOrderContextValue>(DEFAULT_ORDER_CONTEXT);

export function ServiceHomeOrderProvider({
  value,
  children,
}: {
  value: ServiceHomeOrderContextValue;
  children: React.ReactNode;
}) {
  return (
    <ServiceHomeOrderContext.Provider value={value}>
      {children}
    </ServiceHomeOrderContext.Provider>
  );
}

export function useServiceHomeOrder(): ServiceHomeOrderContextValue {
  return useContext(ServiceHomeOrderContext);
}
