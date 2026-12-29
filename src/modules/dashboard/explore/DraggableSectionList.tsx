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
import { rs } from '../../../utils/responsive';
import { moveArrayItem, type ExploreSectionId } from './exploreLayoutPrefs';

export type SectionFrame = {
  y: number;
  height: number;
};

export type SectionDragTriggerProps = {
  onLongPress: () => void;
  onPressOut: (event?: GestureResponderEvent) => void;
  delayLongPress: number;
  isDraggingSection: boolean;
};

export interface DraggableSectionListProps {
  sectionOrder: readonly ExploreSectionId[];
  isDark: boolean;
  sectionGap: number;
  getScrollY: () => number;
  getViewportHeight: () => number;
  onRequestScrollBy: (deltaY: number) => number;
  onReorderSection: (fromIndex: number, toIndex: number) => void;
  onDragActiveChange?: (dragging: boolean) => void;
  renderSection: (
    sectionId: ExploreSectionId,
    index: number,
    dragTriggerProps: SectionDragTriggerProps,
  ) => React.ReactNode;
}

export const SECTION_LONG_PRESS_MS = 240;
const EDGE_SCROLL_ZONE = 96;
const EDGE_SCROLL_STEP = 9;
const MAX_OVERLAP_THRESHOLD = 52;

const PICKUP_TIMING = { duration: 130, easing: Easing.out(Easing.cubic) };
const SLOT_TIMING = { duration: 190, easing: Easing.out(Easing.cubic) };
const SETTLE_TIMING = { duration: 170, easing: Easing.out(Easing.cubic) };

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Computes the destination slot index for a vertically dragged section using
 * intuitive leading-edge overlap (~42% of sibling height, capped at 52px so
 * tall cards like Travel & Play still swap responsively without excess travel).
 */
export function computeSectionHoverIndex(
  frames: readonly (SectionFrame | undefined)[],
  fromIndex: number,
  totalDy: number,
): number {
  const count = frames.length;
  if (fromIndex < 0 || fromIndex >= count) {
    return clamp(fromIndex, 0, Math.max(0, count - 1));
  }
  const origin = frames[fromIndex];
  if (!origin) return fromIndex;

  const draggedTop = origin.y + totalDy;
  const draggedBottom = origin.y + origin.height + totalDy;
  let shift = 0;

  for (let i = 0; i < count; i += 1) {
    if (i === fromIndex) continue;
    const sibling = frames[i];
    if (!sibling) continue;
    const overlapTrigger = Math.min(sibling.height * 0.42, MAX_OVERLAP_THRESHOLD);
    if (i < fromIndex) {
      const upThreshold = sibling.y + sibling.height - overlapTrigger;
      if (draggedTop < upThreshold) {
        shift -= 1;
      }
    } else {
      const downThreshold = sibling.y + overlapTrigger;
      if (draggedBottom > downThreshold) {
        shift += 1;
      }
    }
  }

  return clamp(fromIndex + shift, 0, Math.max(0, count - 1));
}

/**
 * Computes the exact post-reorder Y coordinate of the slot at `targetIndex`
 * so the dropped card can run a seamless compensating inverse spring.
 */
export function computeSlotTopY(
  frames: readonly (SectionFrame | undefined)[],
  fromIndex: number,
  toIndex: number,
  sectionGap: number,
): number {
  const origin = frames[fromIndex];
  if (!origin) return 0;
  const indices = frames.map((_, idx) => idx);
  const reordered = moveArrayItem(indices, fromIndex, toIndex);
  let y = 0;
  for (let pos = 0; pos < toIndex; pos += 1) {
    const frame = frames[reordered[pos]];
    if (frame) {
      y += frame.height + sectionGap;
    }
  }
  return y;
}

type DraggableSectionSlotProps = {
  sectionId: ExploreSectionId;
  index: number;
  isLast: boolean;
  sectionGap: number;
  isDark: boolean;
  isAnyDragging: boolean;
  dragFromIndex: number | null;
  hoverIndex: number | null;
  draggedSpan: number;
  activeSectionId: ExploreSectionId | null;
  pendingSettleRef: React.MutableRefObject<{
    sectionId: ExploreSectionId;
    startOffsetY: number | null;
  } | null>;
  onMeasure: (sectionId: ExploreSectionId, frame: SectionFrame) => void;
  onArmDrag: (sectionId: ExploreSectionId, index: number) => void;
  onDisarmDrag: (sectionId: ExploreSectionId) => void;
  onDragMove: (dy: number, moveY: number) => number;
  onReleaseDrag: () => void;
  onCancelDrag: () => void;
  children: (triggerProps: SectionDragTriggerProps) => React.ReactNode;
};

function DraggableSectionSlot({
  sectionId,
  index,
  isLast,
  sectionGap,
  isDark,
  isAnyDragging,
  dragFromIndex,
  hoverIndex,
  draggedSpan,
  activeSectionId,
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
    sectionId,
    index,
    onArmDrag,
    onDisarmDrag,
    onDragMove,
    onReleaseDrag,
    onCancelDrag,
  });
  latestRef.current = {
    sectionId,
    index,
    onArmDrag,
    onDisarmDrag,
    onDragMove,
    onReleaseDrag,
    onCancelDrag,
  };

  const isThisActive = activeSectionId === sectionId;

  useEffect(() => {
    if (isAnyDragging && !isThisActive) {
      dimOpacity.value = withTiming(0.8, { duration: 140 });
    } else {
      dimOpacity.value = withTiming(1, { duration: 160 });
    }
  }, [dimOpacity, isAnyDragging, isThisActive]);

  useLayoutEffect(() => {
    if (pendingSettleRef.current?.sectionId === sectionId) {
      const startY = pendingSettleRef.current.startOffsetY;
      pendingSettleRef.current = null;
      if (startY !== null) {
        dragY.value = startY;
      }
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      haloOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
    } else if (dragFromIndex === null && lifted.value > 0) {
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      haloOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
    }

    if (dragFromIndex === null) {
      shiftY.value = 0;
      return;
    }

    let targetShift = 0;
    if (hoverIndex !== null && dragFromIndex !== index && draggedSpan > 0) {
      if (dragFromIndex < hoverIndex && index > dragFromIndex && index <= hoverIndex) {
        targetShift = -draggedSpan;
      } else if (
        dragFromIndex > hoverIndex &&
        index >= hoverIndex &&
        index < dragFromIndex
      ) {
        targetShift = draggedSpan;
      }
    }

    shiftY.value = withTiming(targetShift, SLOT_TIMING);
  }, [
    dragFromIndex,
    dragY,
    draggedSpan,
    haloOpacity,
    hoverIndex,
    index,
    lifted,
    pendingSettleRef,
    scale,
    sectionId,
    shiftY,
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
    onMeasure(sectionId, { y, height });
  };

  const handleLongPress = useCallback(() => {
    localArmedRef.current = true;
    isTransferringToPanRef.current = false;
    hasPanGrantedRef.current = false;

    lifted.value = 1;
    dragY.value = withTiming(-4, PICKUP_TIMING);
    scale.value = withTiming(1.02, PICKUP_TIMING);
    haloOpacity.value = withTiming(1, { duration: 140 });

    latestRef.current.onArmDrag(
      latestRef.current.sectionId,
      latestRef.current.index,
    );
  }, [dragY, haloOpacity, lifted, scale]);

  const handlePressOut = useCallback(
    (event?: GestureResponderEvent) => {
      const activeTouches = event?.nativeEvent?.touches?.length ?? 0;
      if (isTransferringToPanRef.current || hasPanGrantedRef.current || activeTouches > 0) {
        return;
      }
      if (!localArmedRef.current) return;
      localArmedRef.current = false;
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      haloOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
      latestRef.current.onDisarmDrag(latestRef.current.sectionId);
    },
    [dragY, haloOpacity, lifted, scale],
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
    return {
      opacity: haloOpacity.value,
    };
  });

  const haloBg = isDark ? 'rgba(24, 24, 34, 0.94)' : 'rgba(248, 246, 255, 0.96)';
  const haloBorder = isDark
    ? 'rgba(167, 139, 250, 0.55)'
    : 'rgba(109, 40, 217, 0.34)';

  return (
    <Animated.View
      onLayout={handleLayout}
      {...panResponder.panHandlers}
      style={[
        styles.sectionSlot,
        !isLast && { marginBottom: sectionGap },
        styles.sectionShadow,
        slotAnimatedStyle,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sectionHalo,
          { backgroundColor: haloBg, borderColor: haloBorder },
          haloAnimatedStyle,
        ]}
      />
      {children({
        onLongPress: handleLongPress,
        onPressOut: handlePressOut,
        delayLongPress: SECTION_LONG_PRESS_MS,
        isDraggingSection: isThisActive,
      })}
    </Animated.View>
  );
}

export function DraggableSectionList({
  sectionOrder,
  isDark,
  sectionGap,
  getScrollY,
  getViewportHeight,
  onRequestScrollBy,
  onReorderSection,
  onDragActiveChange,
  renderSection,
}: DraggableSectionListProps) {
  const framesMapRef = useRef<Partial<Record<ExploreSectionId, SectionFrame>>>({});
  const snapshotFramesRef = useRef<(SectionFrame | undefined)[]>([]);
  const startScrollYRef = useRef(0);
  const lastTotalDyRef = useRef(0);
  const dragIndicesRef = useRef<{ fromIdx: number | null; hoverIdx: number | null }>({
    fromIdx: null,
    hoverIdx: null,
  });
  const pendingSettleRef = useRef<{
    sectionId: ExploreSectionId;
    startOffsetY: number | null;
  } | null>(null);
  const dragActiveRef = useRef(false);

  const activeSectionIdRef = useRef<ExploreSectionId | null>(null);

  const [activeSectionId, setActiveSectionId] =
    useState<ExploreSectionId | null>(null);
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [draggedSpan, setDraggedSpan] = useState(0);

  const latestPropsRef = useRef({
    sectionOrder,
    sectionGap,
    getScrollY,
    getViewportHeight,
    onRequestScrollBy,
    onReorderSection,
    onDragActiveChange,
  });
  latestPropsRef.current = {
    sectionOrder,
    sectionGap,
    getScrollY,
    getViewportHeight,
    onRequestScrollBy,
    onReorderSection,
    onDragActiveChange,
  };

  const handleMeasure = useCallback(
    (sectionId: ExploreSectionId, frame: SectionFrame) => {
      framesMapRef.current[sectionId] = frame;
    },
    [],
  );

  const endSession = useCallback(() => {
    dragActiveRef.current = false;
    activeSectionIdRef.current = null;
    dragIndicesRef.current = { fromIdx: null, hoverIdx: null };
    lastTotalDyRef.current = 0;
    setActiveSectionId(null);
    setDragFromIndex(null);
    setHoverIndex(null);
    setDraggedSpan(0);
    latestPropsRef.current.onDragActiveChange?.(false);
  }, []);

  const handleArmDrag = useCallback(
    (sectionId: ExploreSectionId, index: number) => {
      const { sectionOrder: order, sectionGap: gap, getScrollY: readScrollY } =
        latestPropsRef.current;
      let runningY = 0;
      snapshotFramesRef.current = order.map((id) => {
        const measured = framesMapRef.current[id];
        if (!measured) return undefined;
        const computed = { y: runningY, height: measured.height };
        runningY += measured.height + gap;
        return computed;
      });
      const ownFrame = snapshotFramesRef.current[index];
      startScrollYRef.current = readScrollY();
      lastTotalDyRef.current = 0;
      dragActiveRef.current = true;
      activeSectionIdRef.current = sectionId;
      dragIndicesRef.current = { fromIdx: index, hoverIdx: index };
      setDraggedSpan(ownFrame ? ownFrame.height + gap : 0);
      setActiveSectionId(sectionId);
      setDragFromIndex(index);
      setHoverIndex(index);
      latestPropsRef.current.onDragActiveChange?.(true);
    },
    [],
  );

  const handleDisarmDrag = useCallback(
    (sectionId: ExploreSectionId) => {
      if (!dragActiveRef.current) return;
      if (
        activeSectionIdRef.current !== null &&
        activeSectionIdRef.current !== sectionId
      ) {
        return;
      }
      endSession();
    },
    [endSession],
  );

  const applyDragCalculation = useCallback((dy: number, moveY: number): number => {
    const {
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
    const fromIdx = dragIndicesRef.current.fromIdx;
    if (fromIdx !== null) {
      const nextHover = computeSectionHoverIndex(
        snapshotFramesRef.current,
        fromIdx,
        totalDy,
      );
      if (nextHover !== dragIndicesRef.current.hoverIdx) {
        dragIndicesRef.current.hoverIdx = nextHover;
        setHoverIndex(nextHover);
      }
    }
    return totalDy;
  }, []);

  const handleReleaseDrag = useCallback(() => {
    const { fromIdx, hoverIdx } = dragIndicesRef.current;
    const frames = snapshotFramesRef.current;
    const totalDy = lastTotalDyRef.current;
    const releasedSectionId =
      fromIdx !== null ? latestPropsRef.current.sectionOrder[fromIdx] : null;

    if (releasedSectionId && fromIdx !== null) {
      const targetIdx = hoverIdx ?? fromIdx;
      const originY = frames[fromIdx]?.y ?? 0;
      const newTopY =
        targetIdx === fromIdx
          ? originY
          : computeSlotTopY(
              frames,
              fromIdx,
              targetIdx,
              latestPropsRef.current.sectionGap,
            );
      pendingSettleRef.current = {
        sectionId: releasedSectionId,
        startOffsetY:
          targetIdx === fromIdx ? null : originY + totalDy - newTopY,
      };
    }

    endSession();
    if (fromIdx !== null && hoverIdx !== null && fromIdx !== hoverIdx) {
      latestPropsRef.current.onReorderSection(fromIdx, hoverIdx);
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

  const isAnyDragging = activeSectionId !== null;
  const targetSlotFrame =
    isAnyDragging && dragFromIndex !== null && hoverIndex !== null
      ? (() => {
          const targetTop = computeSlotTopY(
            snapshotFramesRef.current,
            dragFromIndex,
            hoverIndex,
            sectionGap,
          );
          const ownHeight = snapshotFramesRef.current[dragFromIndex]?.height ?? 0;
          return ownHeight > 0 ? { top: targetTop, height: ownHeight } : null;
        })()
      : null;

  const placeholderBorder = isDark
    ? 'rgba(167, 139, 250, 0.45)'
    : 'rgba(109, 40, 217, 0.28)';
  const placeholderBg = isDark
    ? 'rgba(139, 92, 246, 0.08)'
    : 'rgba(109, 40, 217, 0.04)';

  return (
    <View collapsable={false} style={styles.listContainer}>
      {targetSlotFrame && (
        <View
          pointerEvents="none"
          style={[
            styles.dropPlaceholder,
            {
              top: targetSlotFrame.top - rs(4),
              height: targetSlotFrame.height + rs(8),
              borderColor: placeholderBorder,
              backgroundColor: placeholderBg,
            },
          ]}
        />
      )}

      {sectionOrder.map((sectionId, index) => (
        <DraggableSectionSlot
          key={sectionId}
          sectionId={sectionId}
          index={index}
          isLast={index === sectionOrder.length - 1}
          sectionGap={sectionGap}
          isDark={isDark}
          isAnyDragging={isAnyDragging}
          dragFromIndex={dragFromIndex}
          hoverIndex={hoverIndex}
          draggedSpan={draggedSpan}
          activeSectionId={activeSectionId}
          pendingSettleRef={pendingSettleRef}
          onMeasure={handleMeasure}
          onArmDrag={handleArmDrag}
          onDisarmDrag={handleDisarmDrag}
          onDragMove={applyDragCalculation}
          onReleaseDrag={handleReleaseDrag}
          onCancelDrag={handleCancelDrag}
        >
          {(triggerProps) => renderSection(sectionId, index, triggerProps)}
        </DraggableSectionSlot>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    marginTop: rs(24),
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
    top: -rs(10),
    bottom: -rs(10),
    left: rs(6),
    right: rs(6),
    borderRadius: rs(18),
    borderWidth: 1.5,
  },
  dropPlaceholder: {
    position: 'absolute',
    left: rs(8),
    right: rs(8),
    borderRadius: rs(16),
    borderWidth: 1.5,
    borderStyle: 'dashed',
    zIndex: 0,
  },
});
