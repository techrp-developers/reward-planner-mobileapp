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
  ScrollView,
  StyleSheet,
  type GestureResponderEvent,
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
import {
  SERVICE_ITEM_LONG_PRESS_MS,
  type ServiceGridDragTriggerProps,
} from './DraggableServiceItemGrid';

const PICKUP_TIMING = { duration: 120, easing: Easing.out(Easing.cubic) };
const SLOT_TIMING = { duration: 180, easing: Easing.out(Easing.cubic) };
const SETTLE_TIMING = { duration: 160, easing: Easing.out(Easing.cubic) };

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export function computeCarouselTargetIndex(
  fromIndex: number,
  dx: number,
  slotStep: number,
  totalItems: number,
): number {
  if (slotStep <= 0 || totalItems <= 1) return 0;
  return clamp(Math.round(fromIndex + dx / slotStep), 0, totalItems - 1);
}

export interface DraggableServiceCarouselProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  cardWidth: number;
  gap: number;
  paddingHorizontal: number;
  isDark: boolean;
  onReorderItem: (fromIndex: number, toIndex: number) => void;
  onDragActiveChange?: (dragging: boolean) => void;
  renderItem: (
    item: T,
    index: number,
    dragTriggerProps: ServiceGridDragTriggerProps,
  ) => React.ReactNode;
}

type DraggableCarouselSlotProps = {
  itemKey: string;
  index: number;
  totalItems: number;
  cardWidth: number;
  slotStep: number;
  isDark: boolean;
  isThisActive: boolean;
  isRowActive: boolean;
  dragFromIndex: number | null;
  hoverIndex: number | null;
  pendingSettleRef: React.MutableRefObject<{
    itemKey: string;
    startOffsetX: number;
  } | null>;
  onArmItem: (itemKey: string, index: number) => void;
  onDisarmItem: (itemKey: string) => void;
  onItemMove: (dx: number) => void;
  onHoverChange: (nextHover: number) => void;
  onEndItemDrag: () => void;
  onCancelItemDrag: () => void;
  children: (triggerProps: ServiceGridDragTriggerProps) => React.ReactNode;
};

function DraggableCarouselSlot({
  itemKey,
  index,
  totalItems,
  cardWidth,
  slotStep,
  isDark,
  isThisActive,
  isRowActive,
  dragFromIndex,
  hoverIndex,
  pendingSettleRef,
  onArmItem,
  onDisarmItem,
  onItemMove,
  onHoverChange,
  onEndItemDrag,
  onCancelItemDrag,
  children,
}: DraggableCarouselSlotProps) {
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const shiftX = useSharedValue(0);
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
    slotStep,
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
    slotStep,
    onArmItem,
    onDisarmItem,
    onItemMove,
    onHoverChange,
    onEndItemDrag,
    onCancelItemDrag,
  };

  useEffect(() => {
    if (isRowActive && !isThisActive) {
      const dir = index % 2 === 0 ? 1 : -1;
      wiggleDeg.value = withRepeat(
        withSequence(
          withTiming(1.0 * dir, {
            duration: 120,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(-1.0 * dir, {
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
  }, [index, isRowActive, isThisActive, wiggleDeg]);

  useLayoutEffect(() => {
    if (pendingSettleRef.current?.itemKey === itemKey) {
      const { startOffsetX } = pendingSettleRef.current;
      pendingSettleRef.current = null;
      if (startOffsetX !== 0) {
        dragX.value = startOffsetX;
      }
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
      return;
    }

    let targetShift = 0;
    if (hoverIndex !== null && dragFromIndex !== index) {
      if (
        dragFromIndex < hoverIndex &&
        index > dragFromIndex &&
        index <= hoverIndex
      ) {
        targetShift = -slotStep;
      } else if (
        dragFromIndex > hoverIndex &&
        index >= hoverIndex &&
        index < dragFromIndex
      ) {
        targetShift = slotStep;
      }
    }

    shiftX.value = withTiming(targetShift, SLOT_TIMING);
  }, [
    dragFromIndex,
    dragX,
    dragY,
    hoverIndex,
    index,
    itemKey,
    lifted,
    pendingSettleRef,
    ringOpacity,
    scale,
    shiftX,
    slotStep,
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
            slotStep: step,
            onItemMove: moveFn,
            onHoverChange: hoverFn,
          } = latestRef.current;
          dragX.value = gs.dx;
          dragY.value = clamp(gs.dy * 0.1, -4, 4) - 4;
          moveFn(gs.dx);
          hoverFn(computeCarouselTargetIndex(curIdx, gs.dx, step, count));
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

  const handleLongPress = useCallback(() => {
    localArmedRef.current = true;
    isTransferringToPanRef.current = false;
    hasPanGrantedRef.current = false;

    lifted.value = 1;
    dragY.value = withTiming(-4, PICKUP_TIMING);
    scale.value = withTiming(1.03, PICKUP_TIMING);
    ringOpacity.value = withTiming(1, { duration: 120 });

    latestRef.current.onArmItem(
      latestRef.current.itemKey,
      latestRef.current.index,
    );
  }, [dragY, lifted, ringOpacity, scale]);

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

  const slotAnimatedStyle = useAnimatedStyle((): ViewStyle => {
    'worklet';
    return {
      zIndex: lifted.value > 0.5 ? 50 : 1,
      elevation: lifted.value > 0.5 ? 8 : 0,
      transform: [
        { translateX: dragX.value + shiftX.value },
        { translateY: dragY.value },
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
      {...panResponder.panHandlers}
      style={[
        styles.slotOuter,
        { width: cardWidth },
        styles.slotShadow,
        slotAnimatedStyle,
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

export function DraggableServiceCarousel<T>({
  items,
  getKey,
  cardWidth,
  gap,
  paddingHorizontal,
  isDark,
  onReorderItem,
  onDragActiveChange,
  renderItem,
}: DraggableServiceCarouselProps<T>) {
  const [activeItemKey, setActiveItemKey] = useState<string | null>(null);
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const indicesRef = useRef<{ fromIdx: number | null; hoverIdx: number | null }>(
    { fromIdx: null, hoverIdx: null },
  );
  const lastDxRef = useRef(0);
  const activeKeyRef = useRef<string | null>(null);
  const dragActiveRef = useRef(false);
  const pendingSettleRef = useRef<{
    itemKey: string;
    startOffsetX: number;
  } | null>(null);

  const slotStep = cardWidth + gap;
  const latestPropsRef = useRef({
    items,
    getKey,
    slotStep,
    onReorderItem,
    onDragActiveChange,
  });
  latestPropsRef.current = {
    items,
    getKey,
    slotStep,
    onReorderItem,
    onDragActiveChange,
  };

  useEffect(() => {
    return () => {
      if (dragActiveRef.current) {
        latestPropsRef.current.onDragActiveChange?.(false);
      }
    };
  }, []);

  const endSession = useCallback(() => {
    dragActiveRef.current = false;
    activeKeyRef.current = null;
    indicesRef.current = { fromIdx: null, hoverIdx: null };
    lastDxRef.current = 0;
    setActiveItemKey(null);
    setDragFromIndex(null);
    setHoverIndex(null);
    latestPropsRef.current.onDragActiveChange?.(false);
  }, []);

  const handleArmItem = useCallback((itemKey: string, idx: number) => {
    dragActiveRef.current = true;
    activeKeyRef.current = itemKey;
    lastDxRef.current = 0;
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

  const handleItemMove = useCallback((dx: number) => {
    lastDxRef.current = dx;
  }, []);

  const handleHoverChange = useCallback((nextHover: number) => {
    if (indicesRef.current.hoverIdx === nextHover) return;
    indicesRef.current.hoverIdx = nextHover;
    setHoverIndex(nextHover);
  }, []);

  const handleEndItemDrag = useCallback(() => {
    const { fromIdx, hoverIdx } = indicesRef.current;
    const dx = lastDxRef.current;
    const {
      items: list,
      getKey: readKey,
      slotStep: step,
      onReorderItem: reorderFn,
    } = latestPropsRef.current;
    const released = fromIdx !== null ? list[fromIdx] : undefined;
    if (released && fromIdx !== null) {
      const targetIdx = hoverIdx ?? fromIdx;
      pendingSettleRef.current = {
        itemKey: readKey(released),
        startOffsetX: targetIdx === fromIdx ? 0 : dx - (targetIdx - fromIdx) * step,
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

  const isRowActive = activeItemKey !== null;

  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      scrollEnabled={!isRowActive}
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={isRowActive ? undefined : slotStep}
      snapToAlignment="start"
      contentContainerStyle={[
        styles.carouselContent,
        { paddingHorizontal, gap },
      ]}
    >
      {items.map((item, idx) => {
        const key = getKey(item);
        return (
          <DraggableCarouselSlot
            key={key}
            itemKey={key}
            index={idx}
            totalItems={items.length}
            cardWidth={cardWidth}
            slotStep={slotStep}
            isDark={isDark}
            isThisActive={activeItemKey === key}
            isRowActive={isRowActive}
            dragFromIndex={dragFromIndex}
            hoverIndex={hoverIndex}
            pendingSettleRef={pendingSettleRef}
            onArmItem={handleArmItem}
            onDisarmItem={handleDisarmItem}
            onItemMove={handleItemMove}
            onHoverChange={handleHoverChange}
            onEndItemDrag={handleEndItemDrag}
            onCancelItemDrag={handleCancelItemDrag}
          >
            {(triggerProps) => renderItem(item, idx, triggerProps)}
          </DraggableCarouselSlot>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  carouselContent: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: 4,
  },
  slotOuter: {
    position: 'relative',
  },
  slotShadow: {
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
    borderRadius: 18,
    borderWidth: 2,
  },
});
