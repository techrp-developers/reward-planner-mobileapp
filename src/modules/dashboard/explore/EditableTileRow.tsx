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
import { rs } from '../../../utils/responsive';
import type { ExploreSectionId } from './exploreLayoutPrefs';
import type { TileDef } from './ExploreSections';

export const TILE_LONG_PRESS_MS = 240;

const PICKUP_TIMING = { duration: 120, easing: Easing.out(Easing.cubic) };
const SLOT_TIMING = { duration: 180, easing: Easing.out(Easing.cubic) };
const SETTLE_TIMING = { duration: 160, easing: Easing.out(Easing.cubic) };

export type TileDragTriggerProps = {
  onLongPress: () => void;
  onPressOut: (event?: GestureResponderEvent) => void;
  delayLongPress: number;
  isDragged: boolean;
};

export interface EditableTileRowProps<T extends string> {
  sectionId: ExploreSectionId;
  tiles: readonly TileDef<T>[];
  itemWidth: number;
  gap: number;
  rowStyle: StyleProp<ViewStyle>;
  isDark: boolean;
  onMoveTile?: (
    sectionId: ExploreSectionId,
    fromIndex: number,
    toIndex: number,
  ) => void;
  onDragActiveChange?: (dragging: boolean) => void;
  renderTile: (
    tile: TileDef<T>,
    index: number,
    dragTriggerProps: TileDragTriggerProps,
  ) => React.ReactNode;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Computes destination tile slot horizontally inside a section row during drag.
 */
export function computeTileTargetIndex(
  fromIndex: number,
  dx: number,
  slotStep: number,
  totalTiles: number,
): number {
  if (slotStep <= 0 || totalTiles <= 1) {
    return clamp(fromIndex, 0, Math.max(0, totalTiles - 1));
  }
  return clamp(
    Math.round(fromIndex + dx / slotStep),
    0,
    Math.max(0, totalTiles - 1),
  );
}

type DraggableTileSlotProps<T extends string> = {
  tile: TileDef<T>;
  index: number;
  totalTiles: number;
  itemWidth: number;
  slotStep: number;
  isDark: boolean;
  activeTileId: T | null;
  dragFromIndex: number | null;
  hoverIndex: number | null;
  pendingSettleRef: React.MutableRefObject<{
    tileId: T;
    startOffsetX: number | null;
  } | null>;
  onArmTile: (tileId: T, index: number) => void;
  onDisarmTile: (tileId: T) => void;
  onTileMove: (dx: number) => void;
  onHoverChange: (hoverIdx: number) => void;
  onEndTileDrag: () => void;
  onCancelTileDrag: () => void;
  children: (triggerProps: TileDragTriggerProps) => React.ReactNode;
};

function DraggableTileSlot<T extends string>({
  tile,
  index,
  totalTiles,
  itemWidth,
  slotStep,
  isDark,
  activeTileId,
  dragFromIndex,
  hoverIndex,
  pendingSettleRef,
  onArmTile,
  onDisarmTile,
  onTileMove,
  onHoverChange,
  onEndTileDrag,
  onCancelTileDrag,
  children,
}: DraggableTileSlotProps<T>) {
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
    tileId: tile.id,
    index,
    totalTiles,
    slotStep,
    onArmTile,
    onDisarmTile,
    onTileMove,
    onHoverChange,
    onEndTileDrag,
    onCancelTileDrag,
  });
  latestRef.current = {
    tileId: tile.id,
    index,
    totalTiles,
    slotStep,
    onArmTile,
    onDisarmTile,
    onTileMove,
    onHoverChange,
    onEndTileDrag,
    onCancelTileDrag,
  };

  const activeScale = itemWidth > rs(140) ? 1.045 : 1.075;
  const isThisActive = activeTileId === tile.id;
  const isRowActive = activeTileId !== null;

  useEffect(() => {
    if (isRowActive && !isThisActive) {
      const dir = index % 2 === 0 ? 1 : -1;
      wiggleDeg.value = withRepeat(
        withSequence(
          withTiming(1.2 * dir, { duration: 120, easing: Easing.inOut(Easing.sin) }),
          withTiming(-1.2 * dir, { duration: 240, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 120, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      return;
    }
    wiggleDeg.value = withTiming(0, { duration: 90 });
  }, [index, isRowActive, isThisActive, wiggleDeg]);

  useLayoutEffect(() => {
    if (pendingSettleRef.current?.tileId === tile.id) {
      const startX = pendingSettleRef.current.startOffsetX;
      pendingSettleRef.current = null;
      if (startX !== null) {
        dragX.value = startX;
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
      if (dragFromIndex < hoverIndex && index > dragFromIndex && index <= hoverIndex) {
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
    lifted,
    pendingSettleRef,
    ringOpacity,
    scale,
    shiftX,
    slotStep,
    tile.id,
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
            totalTiles: count,
            slotStep: step,
            onTileMove: moveFn,
            onHoverChange: hoverFn,
          } = latestRef.current;
          dragX.value = gs.dx;
          dragY.value = clamp(gs.dy * 0.1, -4, 4) - 4;
          moveFn(gs.dx);
          hoverFn(computeTileTargetIndex(curIdx, gs.dx, step, count));
        },
        onPanResponderRelease: () => {
          localArmedRef.current = false;
          hasPanGrantedRef.current = false;
          isTransferringToPanRef.current = false;
          latestRef.current.onEndTileDrag();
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
          latestRef.current.onCancelTileDrag();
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
    scale.value = withTiming(activeScale, PICKUP_TIMING);
    ringOpacity.value = withTiming(1, { duration: 120 });

    latestRef.current.onArmTile(latestRef.current.tileId, latestRef.current.index);
  }, [activeScale, dragY, lifted, ringOpacity, scale]);

  const handlePressOut = useCallback(
    (event?: GestureResponderEvent) => {
      const activeTouches = event?.nativeEvent?.touches?.length ?? 0;
      if (isTransferringToPanRef.current || hasPanGrantedRef.current || activeTouches > 0) {
        return;
      }
      if (!localArmedRef.current) return;
      localArmedRef.current = false;
      dragX.value = withTiming(0, SETTLE_TIMING);
      dragY.value = withTiming(0, SETTLE_TIMING);
      scale.value = withTiming(1, SETTLE_TIMING);
      ringOpacity.value = withTiming(0, { duration: 140 });
      lifted.value = 0;
      latestRef.current.onDisarmTile(latestRef.current.tileId);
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
    return {
      opacity: ringOpacity.value,
    };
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
        { width: itemWidth },
        styles.slotShadow,
        slotAnimatedStyle,
      ]}
    >
      {children({
        onLongPress: handleLongPress,
        onPressOut: handlePressOut,
        delayLongPress: TILE_LONG_PRESS_MS,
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

/**
 * Pure long-press drag-and-drop tile row driven on the UI thread via
 * Reanimated SharedValues with compensating drop springs.
 */
export function EditableTileRow<T extends string>({
  sectionId,
  tiles,
  itemWidth,
  gap,
  rowStyle,
  isDark,
  onMoveTile,
  onDragActiveChange,
  renderTile,
}: EditableTileRowProps<T>) {
  const activeTileIdRef = useRef<T | null>(null);
  const [activeTileId, setActiveTileId] = useState<T | null>(null);
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const indicesRef = useRef<{ fromIdx: number | null; hoverIdx: number | null }>({
    fromIdx: null,
    hoverIdx: null,
  });
  const lastDxRef = useRef(0);
  const pendingSettleRef = useRef<{
    tileId: T;
    startOffsetX: number | null;
  } | null>(null);
  const dragActiveRef = useRef(false);

  const slotStep = itemWidth + gap;
  const latestPropsRef = useRef({
    sectionId,
    tiles,
    slotStep,
    onMoveTile,
    onDragActiveChange,
  });
  latestPropsRef.current = {
    sectionId,
    tiles,
    slotStep,
    onMoveTile,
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
    activeTileIdRef.current = null;
    indicesRef.current = { fromIdx: null, hoverIdx: null };
    lastDxRef.current = 0;
    setActiveTileId(null);
    setDragFromIndex(null);
    setHoverIndex(null);
    latestPropsRef.current.onDragActiveChange?.(false);
  }, []);

  const handleArmTile = useCallback((tileId: T, idx: number) => {
    dragActiveRef.current = true;
    activeTileIdRef.current = tileId;
    lastDxRef.current = 0;
    indicesRef.current = { fromIdx: idx, hoverIdx: idx };
    setActiveTileId(tileId);
    setDragFromIndex(idx);
    setHoverIndex(idx);
    latestPropsRef.current.onDragActiveChange?.(true);
  }, []);

  const handleDisarmTile = useCallback(
    (tileId: T) => {
      if (!dragActiveRef.current) return;
      if (activeTileIdRef.current !== null && activeTileIdRef.current !== tileId) {
        return;
      }
      endSession();
    },
    [endSession],
  );

  const handleTileMove = useCallback((dx: number) => {
    lastDxRef.current = dx;
  }, []);

  const handleHoverChange = useCallback((nextHover: number) => {
    if (indicesRef.current.hoverIdx === nextHover) return;
    indicesRef.current.hoverIdx = nextHover;
    setHoverIndex(nextHover);
  }, []);

  const handleEndTileDrag = useCallback(() => {
    const { fromIdx, hoverIdx } = indicesRef.current;
    const dx = lastDxRef.current;
    const step = latestPropsRef.current.slotStep;
    const releasedTile =
      fromIdx !== null ? latestPropsRef.current.tiles[fromIdx] : undefined;

    if (releasedTile && fromIdx !== null) {
      const targetIdx = hoverIdx ?? fromIdx;
      pendingSettleRef.current = {
        tileId: releasedTile.id,
        startOffsetX:
          targetIdx === fromIdx ? null : dx - (targetIdx - fromIdx) * step,
      };
    }

    endSession();
    if (fromIdx !== null && hoverIdx !== null && fromIdx !== hoverIdx) {
      latestPropsRef.current.onMoveTile?.(
        latestPropsRef.current.sectionId,
        fromIdx,
        hoverIdx,
      );
    }
  }, [endSession]);

  const handleCancelTileDrag = useCallback(() => {
    endSession();
  }, [endSession]);

  return (
    <View style={rowStyle}>
      {tiles.map((tile, idx) => (
        <DraggableTileSlot
          key={tile.id}
          tile={tile}
          index={idx}
          totalTiles={tiles.length}
          itemWidth={itemWidth}
          slotStep={slotStep}
          isDark={isDark}
          activeTileId={activeTileId}
          dragFromIndex={dragFromIndex}
          hoverIndex={hoverIndex}
          pendingSettleRef={pendingSettleRef}
          onArmTile={handleArmTile}
          onDisarmTile={handleDisarmTile}
          onTileMove={handleTileMove}
          onHoverChange={handleHoverChange}
          onEndTileDrag={handleEndTileDrag}
          onCancelTileDrag={handleCancelTileDrag}
        >
          {(dragTriggerProps) => renderTile(tile, idx, dragTriggerProps)}
        </DraggableTileSlot>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  slotOuter: {
    position: 'relative',
  },
  slotShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
      },
      android: {},
    }),
  },
  liftedRing: {
    position: 'absolute',
    top: -rs(4),
    bottom: -rs(4),
    left: -rs(4),
    right: -rs(4),
    borderRadius: rs(13),
    borderWidth: 2,
  },
});
