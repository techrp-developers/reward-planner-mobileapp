import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  PanResponder,
  Platform,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { moveServiceArrayItem } from '../../utils/serviceHomeLayoutPrefs';

export const SERVICE_ITEM_LONG_PRESS_MS = 240;

const PICKUP_TIMING = { duration: 120, easing: Easing.out(Easing.cubic) };
const SLOT_TIMING = { duration: 180, easing: Easing.out(Easing.cubic) };
const SETTLE_TIMING = { duration: 160, easing: Easing.out(Easing.cubic) };

export type ServiceGridDragTriggerProps = {
  onLongPress: () => void;
  onPressOut: (event?: GestureResponderEvent) => void;
  delayLongPress: number;
  isDragged: boolean;
};

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Computes destination index inside a 2D multi-row flex-wrap service grid.
 */
export function computeGridHoverIndex(
  fromIndex: number,
  dx: number,
  dy: number,
  colStep: number,
  rowStep: number,
  columns: number,
  totalItems: number,
): number {
  if (totalItems <= 1 || columns <= 0) return 0;
  const maxIndex = totalItems - 1;
  const fromCol = fromIndex % columns;
  const fromRow = Math.floor(fromIndex / columns);
  const maxRow = Math.floor(maxIndex / columns);

  const targetCol =
    colStep > 0
      ? clamp(Math.round(fromCol + dx / colStep), 0, columns - 1)
      : fromCol;
  const targetRow =
    rowStep > 0
      ? clamp(Math.round(fromRow + dy / rowStep), 0, maxRow)
      : fromRow;

  return clamp(targetRow * columns + targetCol, 0, maxIndex);
}

/**
 * Computes (deltaX, deltaY) between two cell positions in a regular 2D grid.
 */
export function computeGridCellDelta(
  fromIndex: number,
  toIndex: number,
  colStep: number,
  rowStep: number,
  columns: number,
): { deltaX: number; deltaY: number } {
  if (columns <= 0) return { deltaX: 0, deltaY: 0 };
  const fromCol = fromIndex % columns;
  const fromRow = Math.floor(fromIndex / columns);
  const toCol = toIndex % columns;
  const toRow = Math.floor(toIndex / columns);
  return {
    deltaX: (toCol - fromCol) * colStep,
    deltaY: (toRow - fromRow) * rowStep,
  };
}

export interface DraggableServiceItemGridProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  columns: number;
  itemWidth: number;
  columnGap: number;
  rowGap: number;
  gridStyle: StyleProp<ViewStyle>;
  isDark: boolean;
  onReorderItem: (fromIndex: number, toIndex: number) => void;
  onDragActiveChange?: (dragging: boolean) => void;
  getScrollY?: () => number;
  getViewportHeight?: () => number;
  getViewportTop?: () => number;
  onRequestScrollBy?: (deltaY: number) => number;
  renderItem: (
    item: T,
    index: number,
    dragTriggerProps: ServiceGridDragTriggerProps,
  ) => React.ReactNode;
}

type DraggableGridCellProps<T> = {
  item: T;
  itemKey: string;
  index: number;
  totalItems: number;
  columns: number;
  itemWidth: number;
  colStep: number;
  rowStep: number;
  isDark: boolean;
  isThisActive: boolean;
  isGridActive: boolean;
  dragFromIndex: number | null;
  targetShiftX: number;
  targetShiftY: number;
  pendingSettleRef: React.MutableRefObject<{
    itemKey: string;
    startOffsetX: number;
    startOffsetY: number;
  } | null>;
  onCellMeasure: (height: number) => void;
  onArmItem: (itemKey: string, index: number) => void;
  onDisarmItem: (itemKey: string) => void;
  onItemMove: (dx: number, dy: number, moveY: number) => number;
  onHoverChange: (nextHover: number) => void;
  onEndItemDrag: () => void;
  onCancelItemDrag: () => void;
  children: (triggerProps: ServiceGridDragTriggerProps) => React.ReactNode;
};

function DraggableGridCell<T>({
  itemKey,
  index,
  totalItems,
  columns,
  itemWidth,
  colStep,
  rowStep,
  isDark,
  isThisActive,
  isGridActive,
  dragFromIndex,
  targetShiftX,
  targetShiftY,
  pendingSettleRef,
  onCellMeasure,
  onArmItem,
  onDisarmItem,
  onItemMove,
  onHoverChange,
  onEndItemDrag,
  onCancelItemDrag,
  children,
}: DraggableGridCellProps<T>) {
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const shiftX = useSharedValue(0);
  const shiftY = useSharedValue(0);
  const scale = useSharedValue(1);
  const wiggleDeg = useSharedValue(0);
  const ringOpacity = useSharedValue(0);
  const lifted = useSharedValue(0);

  const localArmedRef = useRef(false);
  const isTransferringToPanRef = useRef(false);
  const hasPanGrantedRef = useRef(false);

  const latestRef = useRef({
    itemKey,
    index,
    totalItems,
    columns,
    colStep,
    rowStep,
    onArmItem,
    onDisarmItem,
    onItemMove,
    onHoverChange,
    onEndItemDrag,
    onCancelItemDrag,
  });
  latestRef.current = {
    itemKey,
    index,
    totalItems,
    columns,
    colStep,
    rowStep,
    onArmItem,
    onDisarmItem,
    onItemMove,
    onHoverChange,
    onEndItemDrag,
    onCancelItemDrag,
  };

  const activeScale = columns <= 2 ? 1.04 : 1.06;

  useEffect(() => {
    if (isGridActive && !isThisActive) {
      const dir = index % 2 === 0 ? 1 : -1;
      wiggleDeg.value = withRepeat(
        withSequence(
          withTiming(1.1 * dir, {
            duration: 120,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(-1.1 * dir, {
            duration: 240,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, {
            duration: 120,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      );
      return;
    }
    wiggleDeg.value = withTiming(0, { duration: 90 });
  }, [index, isGridActive, isThisActive, wiggleDeg]);

  useLayoutEffect(() => {
    if (pendingSettleRef.current?.itemKey === itemKey) {
      const { startOffsetX, startOffsetY } = pendingSettleRef.current;
      pendingSettleRef.current = null;
      if (startOffsetX !== 0) dragX.value = startOffsetX;
      if (startOffsetY !== 0) dragY.value = startOffsetY;
      dragX.value = withTiming(0, SETTLE_TIMING);
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      ringOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
    } else if (dragFromIndex === null && lifted.value > 0) {
      dragX.value = withTiming(0, SETTLE_TIMING);
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      ringOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
    }

    if (dragFromIndex === null) {
      shiftX.value = 0;
      shiftY.value = 0;
      return;
    }

    shiftX.value = withTiming(targetShiftX, SLOT_TIMING);
    shiftY.value = withTiming(targetShiftY, SLOT_TIMING);
  }, [
    dragFromIndex,
    dragX,
    dragY,
    itemKey,
    lifted,
    pendingSettleRef,
    ringOpacity,
    scale,
    shiftX,
    shiftY,
    targetShiftX,
    targetShiftY,
  ]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: () => {
          if (!localArmedRef.current) return false;
          isTransferringToPanRef.current = true;
          return true;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          localArmedRef.current = false;
          hasPanGrantedRef.current = true;
          isTransferringToPanRef.current = false;
        },
        onPanResponderMove: (_, gs) => {
          const {
            index: curIdx,
            totalItems: count,
            columns: cols,
            colStep: cStep,
            rowStep: rStep,
            onItemMove: moveFn,
            onHoverChange: hoverFn,
          } = latestRef.current;
          const totalDy = moveFn(gs.dx, gs.dy, gs.moveY);
          dragX.value = gs.dx;
          dragY.value = totalDy - 4;
          hoverFn(
            computeGridHoverIndex(
              curIdx,
              gs.dx,
              totalDy,
              cStep,
              rStep,
              cols,
              count,
            ),
          );
        },
        onPanResponderRelease: () => {
          localArmedRef.current = false;
          hasPanGrantedRef.current = false;
          isTransferringToPanRef.current = false;
          latestRef.current.onEndItemDrag();
        },
        onPanResponderTerminate: () => {
          localArmedRef.current = false;
          hasPanGrantedRef.current = false;
          isTransferringToPanRef.current = false;
          dragX.value = withTiming(0, SETTLE_TIMING);
          dragY.value = withTiming(0, SETTLE_TIMING);
          scale.value = withTiming(1, SETTLE_TIMING);
          ringOpacity.value = withTiming(0, { duration: 140 });
          lifted.value = 0;
          latestRef.current.onCancelItemDrag();
        },
      }),
    [dragX, dragY, lifted, ringOpacity, scale],
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) onCellMeasure(h);
  };

  const handleLongPress = useCallback(() => {
    localArmedRef.current = true;
    isTransferringToPanRef.current = false;
    hasPanGrantedRef.current = false;

    lifted.value = 1;
    dragY.value = withTiming(-4, PICKUP_TIMING);
    scale.value = withTiming(activeScale, PICKUP_TIMING);
    ringOpacity.value = withTiming(1, { duration: 120 });

    latestRef.current.onArmItem(
      latestRef.current.itemKey,
      latestRef.current.index,
    );
  }, [activeScale, dragY, lifted, ringOpacity, scale]);

  const handlePressOut = useCallback(
    (event?: GestureResponderEvent) => {
      const activeTouches = event?.nativeEvent?.touches?.length ?? 0;
      if (
        isTransferringToPanRef.current ||
        hasPanGrantedRef.current ||
        activeTouches > 0
      ) {
        return;
      }
      if (!localArmedRef.current) return;
      localArmedRef.current = false;
      dragX.value = withTiming(0, SETTLE_TIMING);
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      ringOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
      latestRef.current.onDisarmItem(latestRef.current.itemKey);
    },
    [dragX, dragY, lifted, ringOpacity, scale],
  );

  const cellAnimatedStyle = useAnimatedStyle((): ViewStyle => {
    'worklet';
    return {
      zIndex: lifted.value > 0.5 ? 50 : 1,
      elevation: lifted.value > 0.5 ? 8 : 0,
      transform: [
        { translateX: dragX.value + shiftX.value },
        { translateY: dragY.value + shiftY.value },
        { scale: scale.value },
        { rotate: `${wiggleDeg.value}deg` },
      ],
    };
  });

  const ringAnimatedStyle = useAnimatedStyle((): ViewStyle => {
    'worklet';
    return { opacity: ringOpacity.value };
  });

  const ringColor = isDark
    ? 'rgba(167, 139, 250, 0.72)'
    : 'rgba(109, 40, 217, 0.55)';
  const ringBg = isDark
    ? 'rgba(139, 92, 246, 0.14)'
    : 'rgba(109, 40, 217, 0.06)';

  return (
    <Animated.View
      onLayout={handleLayout}
      {...panResponder.panHandlers}
      style={[
        styles.cellOuter,
        { width: itemWidth },
        styles.cellShadow,
        cellAnimatedStyle,
      ]}
    >
      {children({
        onLongPress: handleLongPress,
        onPressOut: handlePressOut,
        delayLongPress: SERVICE_ITEM_LONG_PRESS_MS,
        isDragged: isThisActive,
      })}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.liftedRing,
          { borderColor: ringColor, backgroundColor: ringBg },
          ringAnimatedStyle,
        ]}
      />
    </Animated.View>
  );
}

export function DraggableServiceItemGrid<T>({
  items,
  getKey,
  columns,
  itemWidth,
  columnGap,
  rowGap,
  gridStyle,
  isDark,
  onReorderItem,
  onDragActiveChange,
  getScrollY,
  getViewportHeight,
  getViewportTop,
  onRequestScrollBy,
  renderItem,
}: DraggableServiceItemGridProps<T>) {
  const [activeItemKey, setActiveItemKey] = useState<string | null>(null);
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [measuredRowHeight, setMeasuredRowHeight] = useState(
    Math.max(itemWidth, 96),
  );

  const indicesRef = useRef<{ fromIdx: number | null; hoverIdx: number | null }>(
    { fromIdx: null, hoverIdx: null },
  );
  const lastDeltaRef = useRef({ dx: 0, dy: 0 });
  const startScrollYRef = useRef(0);
  const activeKeyRef = useRef<string | null>(null);
  const dragActiveRef = useRef(false);
  const pendingSettleRef = useRef<{
    itemKey: string;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const colStep = itemWidth + columnGap;
  const rowStep = measuredRowHeight + rowGap;

  const latestPropsRef = useRef({
    items,
    getKey,
    columns,
    colStep,
    rowStep,
    onReorderItem,
    onDragActiveChange,
    getScrollY,
    getViewportHeight,
    getViewportTop,
    onRequestScrollBy,
  });
  latestPropsRef.current = {
    items,
    getKey,
    columns,
    colStep,
    rowStep,
    onReorderItem,
    onDragActiveChange,
    getScrollY,
    getViewportHeight,
    getViewportTop,
    onRequestScrollBy,
  };

  useEffect(() => {
    return () => {
      if (dragActiveRef.current) {
        latestPropsRef.current.onDragActiveChange?.(false);
      }
    };
  }, []);

  const handleCellMeasure = useCallback((height: number) => {
    setMeasuredRowHeight((prev) => (Math.abs(prev - height) > 2 ? height : prev));
  }, []);

  const endSession = useCallback(() => {
    dragActiveRef.current = false;
    activeKeyRef.current = null;
    indicesRef.current = { fromIdx: null, hoverIdx: null };
    lastDeltaRef.current = { dx: 0, dy: 0 };
    startScrollYRef.current = 0;
    setActiveItemKey(null);
    setDragFromIndex(null);
    setHoverIndex(null);
    latestPropsRef.current.onDragActiveChange?.(false);
  }, []);

  const handleArmItem = useCallback((itemKey: string, idx: number) => {
    dragActiveRef.current = true;
    activeKeyRef.current = itemKey;
    startScrollYRef.current = latestPropsRef.current.getScrollY?.() ?? 0;
    lastDeltaRef.current = { dx: 0, dy: 0 };
    indicesRef.current = { fromIdx: idx, hoverIdx: idx };
    setActiveItemKey(itemKey);
    setDragFromIndex(idx);
    setHoverIndex(idx);
    latestPropsRef.current.onDragActiveChange?.(true);
  }, []);

  const handleDisarmItem = useCallback(
    (itemKey: string) => {
      if (!dragActiveRef.current) return;
      if (activeKeyRef.current !== null && activeKeyRef.current !== itemKey) {
        return;
      }
      endSession();
    },
    [endSession],
  );

  const handleItemMove = useCallback((dx: number, dy: number, moveY: number): number => {
    const {
      getScrollY: readScrollY,
      getViewportHeight: readViewportH,
      getViewportTop: readViewportTop,
      onRequestScrollBy: scrollBy,
    } = latestPropsRef.current;

    if (
      moveY > 0 &&
      Math.abs(dy) > 12 &&
      readScrollY &&
      readViewportH &&
      scrollBy
    ) {
      const top = readViewportTop?.() ?? 0;
      const viewportH = readViewportH();
      const EDGE_ZONE = 84;
      const EDGE_STEP = 9;
      if (viewportH > EDGE_ZONE * 2) {
        if (moveY < top + EDGE_ZONE) {
          scrollBy(-EDGE_STEP);
        } else if (moveY > top + viewportH - EDGE_ZONE) {
          scrollBy(EDGE_STEP);
        }
      }
    }

    const totalDy = dy + ((readScrollY?.() ?? 0) - startScrollYRef.current);
    lastDeltaRef.current = { dx, dy: totalDy };
    return totalDy;
  }, []);

  const handleHoverChange = useCallback((nextHover: number) => {
    if (indicesRef.current.hoverIdx === nextHover) return;
    indicesRef.current.hoverIdx = nextHover;
    setHoverIndex(nextHover);
  }, []);

  const handleEndItemDrag = useCallback(() => {
    const { fromIdx, hoverIdx } = indicesRef.current;
    const { dx, dy } = lastDeltaRef.current;
    const {
      items: list,
      getKey: readKey,
      columns: cols,
      colStep: cStep,
      rowStep: rStep,
      onReorderItem: reorderFn,
    } = latestPropsRef.current;

    const released = fromIdx !== null ? list[fromIdx] : undefined;
    if (released && fromIdx !== null) {
      const targetIdx = hoverIdx ?? fromIdx;
      const cellDelta = computeGridCellDelta(
        fromIdx,
        targetIdx,
        cStep,
        rStep,
        cols,
      );
      pendingSettleRef.current = {
        itemKey: readKey(released),
        startOffsetX: dx - cellDelta.deltaX,
        startOffsetY: dy - cellDelta.deltaY,
      };
    }

    endSession();
    if (fromIdx !== null && hoverIdx !== null && fromIdx !== hoverIdx) {
      reorderFn(fromIdx, hoverIdx);
    }
  }, [endSession]);

  const handleCancelItemDrag = useCallback(() => {
    endSession();
  }, [endSession]);

  const previewIndexMap = useMemo(() => {
    if (dragFromIndex === null || hoverIndex === null) return null;
    const keys = items.map(getKey);
    const reordered = moveServiceArrayItem(keys, dragFromIndex, hoverIndex);
    const map = new Map<string, number>();
    reordered.forEach((k, newIdx) => map.set(k, newIdx));
    return map;
  }, [dragFromIndex, getKey, hoverIndex, items]);

  return (
    <View style={gridStyle}>
      {items.map((item, idx) => {
        const itemKey = getKey(item);
        const isThisActive = activeItemKey === itemKey;
        let shiftX = 0;
        let shiftY = 0;
        if (previewIndexMap && !isThisActive) {
          const nextIdx = previewIndexMap.get(itemKey);
          if (typeof nextIdx === 'number' && nextIdx !== idx) {
            const delta = computeGridCellDelta(
              idx,
              nextIdx,
              colStep,
              rowStep,
              columns,
            );
            shiftX = delta.deltaX;
            shiftY = delta.deltaY;
          }
        }

        return (
          <DraggableGridCell
            key={itemKey}
            item={item}
            itemKey={itemKey}
            index={idx}
            totalItems={items.length}
            columns={columns}
            itemWidth={itemWidth}
            colStep={colStep}
            rowStep={rowStep}
            isDark={isDark}
            isThisActive={isThisActive}
            isGridActive={activeItemKey !== null}
            dragFromIndex={dragFromIndex}
            targetShiftX={shiftX}
            targetShiftY={shiftY}
            pendingSettleRef={pendingSettleRef}
            onCellMeasure={handleCellMeasure}
            onArmItem={handleArmItem}
            onDisarmItem={handleDisarmItem}
            onItemMove={handleItemMove}
            onHoverChange={handleHoverChange}
            onEndItemDrag={handleEndItemDrag}
            onCancelItemDrag={handleCancelItemDrag}
          >
            {(triggerProps) => renderItem(item, idx, triggerProps)}
          </DraggableGridCell>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cellOuter: {
    position: 'relative',
  },
  cellShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.16,
        shadowRadius: 10,
      },
      android: {},
    }),
  },
  liftedRing: {
    position: 'absolute',
    top: -3,
    bottom: -3,
    left: -3,
    right: -3,
    borderRadius: 16,
    borderWidth: 2,
  },
});
