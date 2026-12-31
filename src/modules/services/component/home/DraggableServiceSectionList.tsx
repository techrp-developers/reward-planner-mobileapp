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
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  ServiceSectionDragProvider,
  type ServiceSectionDragTriggerProps,
} from '../../context/ServiceHomeDragContext';
import { reorderWithPinnedSlots } from '../../utils/serviceHomeLayoutPrefs';

export interface ServiceSectionSlotDescriptor {
  key: string;
  pinned: boolean;
}

export interface PinnedSectionFrame {
  y: number;
  height: number;
}

export const SERVICE_SECTION_LONG_PRESS_MS = 240;
const EDGE_SCROLL_ZONE = 96;
const EDGE_SCROLL_STEP = 9;
const MAX_OVERLAP_THRESHOLD = 52;

const PICKUP_TIMING = { duration: 130, easing: Easing.out(Easing.cubic) };
const SLOT_TIMING = { duration: 190, easing: Easing.out(Easing.cubic) };
const SETTLE_TIMING = { duration: 170, easing: Easing.out(Easing.cubic) };

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Computes packed vertical `y` coordinates for all visible slots (ignoring 0px
 * collapsed slots such as empty CMS placements).
 */
export function computePackedTopYMap(
  slots: readonly ServiceSectionSlotDescriptor[],
  framesByKey: Readonly<Record<string, PinnedSectionFrame | undefined>>,
  sectionGap: number,
): Record<string, number> {
  const tops: Record<string, number> = {};
  let runningY = 0;

  for (const slot of slots) {
    const frame = framesByKey[slot.key];
    tops[slot.key] = runningY;
    if (frame && frame.height > 1) {
      runningY += frame.height + sectionGap;
    }
  }
  return tops;
}

/**
 * Computes destination `movableIndex` while dragging a movable section vertically
 * across sibling movable sections (and across any pinned banners between them).
 */
export function computePinnedSectionHoverIndex(
  slots: readonly ServiceSectionSlotDescriptor[],
  originTopYByKey: Readonly<Record<string, number>>,
  framesByKey: Readonly<Record<string, PinnedSectionFrame | undefined>>,
  fromMovableIndex: number,
  totalDy: number,
): number {
  const movableSlots = slots.filter((s) => !s.pinned);
  const count = movableSlots.length;
  if (fromMovableIndex < 0 || fromMovableIndex >= count) {
    return clamp(fromMovableIndex, 0, Math.max(0, count - 1));
  }
  const draggedSlot = movableSlots[fromMovableIndex];
  const draggedFrame = framesByKey[draggedSlot.key];
  const originY = originTopYByKey[draggedSlot.key] ?? draggedFrame?.y ?? 0;
  if (!draggedFrame) return fromMovableIndex;

  const draggedTop = originY + totalDy;
  const draggedBottom = originY + draggedFrame.height + totalDy;
  let shift = 0;

  for (let i = 0; i < count; i += 1) {
    if (i === fromMovableIndex) continue;
    const siblingKey = movableSlots[i].key;
    const siblingFrame = framesByKey[siblingKey];
    if (!siblingFrame || siblingFrame.height <= 1) continue;
    const siblingY = originTopYByKey[siblingKey] ?? siblingFrame.y;
    const overlapTrigger = Math.min(
      siblingFrame.height * 0.42,
      MAX_OVERLAP_THRESHOLD,
    );

    if (i < fromMovableIndex) {
      const upThreshold = siblingY + siblingFrame.height - overlapTrigger;
      if (draggedTop < upThreshold) {
        shift -= 1;
      }
    } else {
      const downThreshold = siblingY + overlapTrigger;
      if (draggedBottom > downThreshold) {
        shift += 1;
      }
    }
  }

  return clamp(fromMovableIndex + shift, 0, Math.max(0, count - 1));
}

/**
 * Computes exact preview slot coordinates (`shiftYByKey` + `targetSlotTopY`) for
 * both movable sections and pinned banners sitting between them.
 */
export function computePinnedPreviewLayout(
  slots: readonly ServiceSectionSlotDescriptor[],
  originTopYByKey: Readonly<Record<string, number>>,
  framesByKey: Readonly<Record<string, PinnedSectionFrame | undefined>>,
  sectionGap: number,
  fromMovableIndex: number,
  hoverMovableIndex: number,
): {
  targetTopYByKey: Record<string, number>;
  shiftYByKey: Record<string, number>;
} {
  const { nextItems } = reorderWithPinnedSlots(
    slots,
    (slot) => slot.key,
    (slot) => slot.pinned,
    fromMovableIndex,
    hoverMovableIndex,
  );
  const targetTopYByKey = computePackedTopYMap(
    nextItems,
    framesByKey,
    sectionGap,
  );
  const shiftYByKey: Record<string, number> = {};
  for (const slot of slots) {
    shiftYByKey[slot.key] =
      (targetTopYByKey[slot.key] ?? 0) - (originTopYByKey[slot.key] ?? 0);
  }
  return { targetTopYByKey, shiftYByKey };
}

type DraggableSectionSlotProps = {
  slotKey: string;
  pinned: boolean;
  isLastVisible: boolean;
  isCollapsed: boolean;
  sectionGap: number;
  isDark: boolean;
  isAnyDragging: boolean;
  isThisActive: boolean;
  targetShiftY: number;
  dragSessionActive: boolean;
  pendingSettleRef: React.MutableRefObject<{
    slotKey: string;
    startOffsetY: number | null;
  } | null>;
  onMeasure: (slotKey: string, frame: PinnedSectionFrame) => void;
  onArmDrag: (slotKey: string) => void;
  onDisarmDrag: (slotKey: string) => void;
  onDragMove: (dy: number, moveY: number) => number;
  onReleaseDrag: () => void;
  onCancelDrag: () => void;
  children: React.ReactNode;
};

function DraggableServiceSectionSlot({
  slotKey,
  pinned,
  isLastVisible,
  isCollapsed,
  sectionGap,
  isDark,
  isAnyDragging,
  isThisActive,
  targetShiftY,
  dragSessionActive,
  pendingSettleRef,
  onMeasure,
  onArmDrag,
  onDisarmDrag,
  onDragMove,
  onReleaseDrag,
  onCancelDrag,
  children,
}: DraggableSectionSlotProps) {
  const dragY = useSharedValue(0);
  const shiftY = useSharedValue(0);
  const scale = useSharedValue(1);
  const haloOpacity = useSharedValue(0);
  const dimOpacity = useSharedValue(1);
  const lifted = useSharedValue(0);

  const localArmedRef = useRef(false);
  const isTransferringToPanRef = useRef(false);
  const hasPanGrantedRef = useRef(false);

  const latestRef = useRef({
    slotKey,
    pinned,
    onArmDrag,
    onDisarmDrag,
    onDragMove,
    onReleaseDrag,
    onCancelDrag,
  });
  latestRef.current = {
    slotKey,
    pinned,
    onArmDrag,
    onDisarmDrag,
    onDragMove,
    onReleaseDrag,
    onCancelDrag,
  };

  useEffect(() => {
    if (isAnyDragging && !isThisActive) {
      dimOpacity.value = withTiming(0.84, { duration: 140 });
    } else {
      dimOpacity.value = withTiming(1, { duration: 160 });
    }
  }, [dimOpacity, isAnyDragging, isThisActive]);

  useLayoutEffect(() => {
    if (pendingSettleRef.current?.slotKey === slotKey) {
      const startY = pendingSettleRef.current.startOffsetY;
      pendingSettleRef.current = null;
      if (startY !== null) {
        dragY.value = startY;
      }
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      haloOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
    } else if (!dragSessionActive && lifted.value > 0) {
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      haloOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
    }

    if (!dragSessionActive) {
      shiftY.value = 0;
      return;
    }

    shiftY.value = withTiming(targetShiftY, SLOT_TIMING);
  }, [
    dragSessionActive,
    dragY,
    haloOpacity,
    lifted,
    pendingSettleRef,
    scale,
    shiftY,
    slotKey,
    targetShiftY,
  ]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: () => {
          if (latestRef.current.pinned || !localArmedRef.current) return false;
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
          const totalDy = latestRef.current.onDragMove(gs.dy, gs.moveY);
          dragY.value = totalDy;
        },
        onPanResponderRelease: () => {
          localArmedRef.current = false;
          hasPanGrantedRef.current = false;
          isTransferringToPanRef.current = false;
          latestRef.current.onReleaseDrag();
        },
        onPanResponderTerminate: () => {
          localArmedRef.current = false;
          hasPanGrantedRef.current = false;
          isTransferringToPanRef.current = false;
          dragY.value = withTiming(0, SETTLE_TIMING);
          scale.value = withTiming(1, SETTLE_TIMING);
          haloOpacity.value = withTiming(0, { duration: 140 });
          lifted.value = 0;
          latestRef.current.onCancelDrag();
        },
      }),
    [dragY, haloOpacity, lifted, scale],
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    onMeasure(slotKey, { y, height });
  };

  const handleLongPress = useCallback(() => {
    if (latestRef.current.pinned) return;
    localArmedRef.current = true;
    isTransferringToPanRef.current = false;
    hasPanGrantedRef.current = false;

    lifted.value = 1;
    dragY.value = withTiming(-4, PICKUP_TIMING);
    scale.value = withTiming(1.015, PICKUP_TIMING);
    haloOpacity.value = withTiming(1, { duration: 130 });

    latestRef.current.onArmDrag(latestRef.current.slotKey);
  }, [dragY, haloOpacity, lifted, scale]);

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
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      haloOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
      latestRef.current.onDisarmDrag(latestRef.current.slotKey);
    },
    [dragY, haloOpacity, lifted, scale],
  );

  const triggerValue = useMemo<ServiceSectionDragTriggerProps | null>(
    () =>
      pinned
        ? null
        : {
            onLongPress: handleLongPress,
            onPressOut: handlePressOut,
            delayLongPress: SERVICE_SECTION_LONG_PRESS_MS,
            isDraggingSection: isThisActive,
          },
    [handleLongPress, handlePressOut, isThisActive, pinned],
  );

  const slotAnimatedStyle = useAnimatedStyle((): ViewStyle => {
    'worklet';
    return {
      zIndex: lifted.value > 0.5 ? 100 : 1,
      elevation: lifted.value > 0.5 ? 10 : 0,
      opacity: lifted.value > 0.5 ? 1 : dimOpacity.value,
      transform: [
        { translateY: dragY.value + shiftY.value },
        { scale: scale.value },
      ],
    };
  });

  const haloAnimatedStyle = useAnimatedStyle((): ViewStyle => {
    'worklet';
    return { opacity: haloOpacity.value };
  });

  const haloBg = isDark
    ? 'rgba(24, 24, 34, 0.94)'
    : 'rgba(248, 246, 255, 0.96)';
  const haloBorder = isDark
    ? 'rgba(167, 139, 250, 0.55)'
    : 'rgba(109, 40, 217, 0.34)';

  return (
    <Animated.View
      testID={`service-section-slot-${slotKey}`}
      onLayout={handleLayout}
      {...(pinned ? {} : panResponder.panHandlers)}
      style={[
        styles.sectionSlot,
        !isLastVisible && !isCollapsed && { marginBottom: sectionGap },
        styles.sectionShadow,
        slotAnimatedStyle,
      ]}
    >
      {!pinned && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sectionHalo,
            { backgroundColor: haloBg, borderColor: haloBorder },
            haloAnimatedStyle,
          ]}
        />
      )}
      <ServiceSectionDragProvider value={triggerValue}>
        {children}
      </ServiceSectionDragProvider>
    </Animated.View>
  );
}

export interface DraggableServiceSectionListProps {
  slots: Array<{
    key: string;
    pinned: boolean;
    render: () => React.ReactNode;
  }>;
  isDark: boolean;
  sectionGap: number;
  topPadding?: number;
  getScrollY: () => number;
  getViewportHeight: () => number;
  onRequestScrollBy: (deltaY: number) => number;
  onReorderMovableSections: (
    fromMovableIndex: number,
    toMovableIndex: number,
  ) => void;
  onDragActiveChange?: (dragging: boolean) => void;
}

export function DraggableServiceSectionList({
  slots,
  isDark,
  sectionGap,
  topPadding = 0,
  getScrollY,
  getViewportHeight,
  onRequestScrollBy,
  onReorderMovableSections,
  onDragActiveChange,
}: DraggableServiceSectionListProps) {
  const framesMapRef = useRef<Record<string, PinnedSectionFrame | undefined>>(
    {},
  );
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>(
    {},
  );
  const snapshotFramesRef = useRef<
    Record<string, PinnedSectionFrame | undefined>
  >({});
  const originTopYRef = useRef<Record<string, number>>({});
  const startScrollYRef = useRef(0);
  const lastTotalDyRef = useRef(0);
  const dragIndicesRef = useRef<{
    fromMovableIdx: number | null;
    hoverMovableIdx: number | null;
  }>({ fromMovableIdx: null, hoverMovableIdx: null });
  const pendingSettleRef = useRef<{
    slotKey: string;
    startOffsetY: number | null;
  } | null>(null);
  const dragActiveRef = useRef(false);
  const activeKeyRef = useRef<string | null>(null);

  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [fromMovableIndex, setFromMovableIndex] = useState<number | null>(null);
  const [hoverMovableIndex, setHoverMovableIndex] = useState<number | null>(
    null,
  );

  const latestPropsRef = useRef({
    slots,
    sectionGap,
    getScrollY,
    getViewportHeight,
    onRequestScrollBy,
    onReorderMovableSections,
    onDragActiveChange,
  });
  latestPropsRef.current = {
    slots,
    sectionGap,
    getScrollY,
    getViewportHeight,
    onRequestScrollBy,
    onReorderMovableSections,
    onDragActiveChange,
  };

  const handleMeasure = useCallback(
    (slotKey: string, frame: PinnedSectionFrame) => {
      framesMapRef.current[slotKey] = frame;
      const isNowCollapsed = frame.height <= 1;
      setCollapsedKeys((prev) =>
        Boolean(prev[slotKey]) === isNowCollapsed
          ? prev
          : { ...prev, [slotKey]: isNowCollapsed },
      );
    },
    [],
  );

  const endSession = useCallback(() => {
    dragActiveRef.current = false;
    activeKeyRef.current = null;
    dragIndicesRef.current = { fromMovableIdx: null, hoverMovableIdx: null };
    lastTotalDyRef.current = 0;
    setActiveKey(null);
    setFromMovableIndex(null);
    setHoverMovableIndex(null);
    latestPropsRef.current.onDragActiveChange?.(false);
  }, []);

  const handleArmDrag = useCallback((slotKey: string) => {
    const {
      slots: currentSlots,
      sectionGap: gap,
      getScrollY: readScrollY,
    } = latestPropsRef.current;
    const movableList = currentSlots.filter((s) => !s.pinned);
    const movableIdx = movableList.findIndex((s) => s.key === slotKey);
    if (movableIdx === -1) return;

    const snapshot: Record<string, PinnedSectionFrame | undefined> = {};
    for (const s of currentSlots) {
      snapshot[s.key] = framesMapRef.current[s.key];
    }
    snapshotFramesRef.current = snapshot;
    originTopYRef.current = computePackedTopYMap(currentSlots, snapshot, gap);
    startScrollYRef.current = readScrollY();
    lastTotalDyRef.current = 0;
    dragActiveRef.current = true;
    activeKeyRef.current = slotKey;
    dragIndicesRef.current = {
      fromMovableIdx: movableIdx,
      hoverMovableIdx: movableIdx,
    };

    setActiveKey(slotKey);
    setFromMovableIndex(movableIdx);
    setHoverMovableIndex(movableIdx);
    latestPropsRef.current.onDragActiveChange?.(true);
  }, []);

  const handleDisarmDrag = useCallback(
    (slotKey: string) => {
      if (!dragActiveRef.current) return;
      if (activeKeyRef.current !== null && activeKeyRef.current !== slotKey) {
        return;
      }
      endSession();
    },
    [endSession],
  );

  const applyDragCalculation = useCallback((dy: number, moveY: number): number => {
    const {
      slots: currentSlots,
      getScrollY: readScrollY,
      getViewportHeight: readViewportH,
      onRequestScrollBy: scrollBy,
    } = latestPropsRef.current;

    if (moveY > 0) {
      const viewportH = readViewportH();
      if (moveY < EDGE_SCROLL_ZONE) {
        scrollBy(-EDGE_SCROLL_STEP);
      } else if (
        viewportH > EDGE_SCROLL_ZONE * 2 &&
        moveY > viewportH - EDGE_SCROLL_ZONE
      ) {
        scrollBy(EDGE_SCROLL_STEP);
      }
    }

    const totalDy = dy + (readScrollY() - startScrollYRef.current);
    lastTotalDyRef.current = totalDy;
    const fromIdx = dragIndicesRef.current.fromMovableIdx;
    if (fromIdx !== null) {
      const nextHover = computePinnedSectionHoverIndex(
        currentSlots,
        originTopYRef.current,
        snapshotFramesRef.current,
        fromIdx,
        totalDy,
      );
      if (nextHover !== dragIndicesRef.current.hoverMovableIdx) {
        dragIndicesRef.current.hoverMovableIdx = nextHover;
        setHoverMovableIndex(nextHover);
      }
    }
    return totalDy;
  }, []);

  const handleReleaseDrag = useCallback(() => {
    const { fromMovableIdx, hoverMovableIdx } = dragIndicesRef.current;
    const { slots: currentSlots, sectionGap: gap } = latestPropsRef.current;
    const movableList = currentSlots.filter((s) => !s.pinned);
    const releasedKey =
      fromMovableIdx !== null ? movableList[fromMovableIdx]?.key : null;
    const totalDy = lastTotalDyRef.current;

    if (releasedKey && fromMovableIdx !== null) {
      const targetIdx = hoverMovableIdx ?? fromMovableIdx;
      const originY = originTopYRef.current[releasedKey] ?? 0;
      const preview = computePinnedPreviewLayout(
        currentSlots,
        originTopYRef.current,
        snapshotFramesRef.current,
        gap,
        fromMovableIdx,
        targetIdx,
      );
      const newTopY = preview.targetTopYByKey[releasedKey] ?? originY;
      pendingSettleRef.current = {
        slotKey: releasedKey,
        startOffsetY:
          targetIdx === fromMovableIdx ? null : originY + totalDy - newTopY,
      };
    }

    endSession();
    if (
      fromMovableIdx !== null &&
      hoverMovableIdx !== null &&
      fromMovableIdx !== hoverMovableIdx
    ) {
      latestPropsRef.current.onReorderMovableSections(
        fromMovableIdx,
        hoverMovableIdx,
      );
    }
  }, [endSession]);

  const handleCancelDrag = useCallback(() => {
    endSession();
  }, [endSession]);

  useEffect(() => {
    return () => {
      if (dragActiveRef.current) {
        latestPropsRef.current.onDragActiveChange?.(false);
      }
    };
  }, []);

  const dragSessionActive = fromMovableIndex !== null;
  const preview = useMemo(() => {
    if (fromMovableIndex === null || hoverMovableIndex === null) {
      return null;
    }
    return computePinnedPreviewLayout(
      slots,
      originTopYRef.current,
      snapshotFramesRef.current,
      sectionGap,
      fromMovableIndex,
      hoverMovableIndex,
    );
  }, [fromMovableIndex, hoverMovableIndex, sectionGap, slots]);

  const placeholderFrame = useMemo(() => {
    if (!preview || !activeKey) return null;
    const frame = snapshotFramesRef.current[activeKey];
    const top = preview.targetTopYByKey[activeKey];
    if (!frame || frame.height <= 1 || typeof top !== 'number') return null;
    return { top, height: frame.height };
  }, [activeKey, preview]);

  const lastVisibleIdx = useMemo(() => {
    for (let i = slots.length - 1; i >= 0; i -= 1) {
      if (!collapsedKeys[slots[i].key]) return i;
    }
    return slots.length - 1;
  }, [collapsedKeys, slots]);

  const placeholderBorder = isDark
    ? 'rgba(167, 139, 250, 0.45)'
    : 'rgba(109, 40, 217, 0.28)';
  const placeholderBg = isDark
    ? 'rgba(139, 92, 246, 0.08)'
    : 'rgba(109, 40, 217, 0.04)';

  return (
    <View
      collapsable={false}
      style={[
        styles.listContainer,
        topPadding > 0 && { marginTop: topPadding },
      ]}
    >
      {placeholderFrame && (
        <View
          pointerEvents="none"
          style={[
            styles.dropPlaceholder,
            {
              top: placeholderFrame.top - 4,
              height: placeholderFrame.height + 8,
              borderColor: placeholderBorder,
              backgroundColor: placeholderBg,
            },
          ]}
        />
      )}

      {slots.map((slot, index) => {
        const isThisActive = activeKey === slot.key;
        const targetShiftY =
          preview && !isThisActive ? preview.shiftYByKey[slot.key] ?? 0 : 0;

        return (
          <DraggableServiceSectionSlot
            key={slot.key}
            slotKey={slot.key}
            pinned={slot.pinned}
            isLastVisible={index === lastVisibleIdx}
            isCollapsed={Boolean(collapsedKeys[slot.key])}
            sectionGap={sectionGap}
            isDark={isDark}
            isAnyDragging={dragSessionActive}
            isThisActive={isThisActive}
            targetShiftY={targetShiftY}
            dragSessionActive={dragSessionActive}
            pendingSettleRef={pendingSettleRef}
            onMeasure={handleMeasure}
            onArmDrag={handleArmDrag}
            onDisarmDrag={handleDisarmDrag}
            onDragMove={applyDragCalculation}
            onReleaseDrag={handleReleaseDrag}
            onCancelDrag={handleCancelDrag}
          >
            {slot.render()}
          </DraggableServiceSectionSlot>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    position: 'relative',
  },
  sectionSlot: {
    position: 'relative',
  },
  sectionShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.14,
        shadowRadius: 12,
      },
      android: {},
    }),
  },
  sectionHalo: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    left: 6,
    right: 6,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  dropPlaceholder: {
    position: 'absolute',
    left: 8,
    right: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    zIndex: 0,
  },
});
