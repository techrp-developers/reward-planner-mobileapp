import type { ImageSourcePropType } from 'react-native';
import type { ReactVideoSource } from 'react-native-video';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CoachTargetId =
  | 'profile'
  | 'pointsPill'
  | 'notifications'
  | 'statusTray'
  | 'gauge'
  | 'metricsGrid'
  | 'gamesHandle'
  | 'chatButton'
  | 'slideToExplore';

export type CoachSpotlightShape = 'rounded' | 'circle' | 'pill';
export type CoachMotionType = 'bob' | 'sway' | 'tilt' | 'nudgeRight' | 'nudgeLeft';

export interface CoachStepDefinition {
  id: CoachTargetId;
  message: string;
  motionType: CoachMotionType;
  image: ImageSourcePropType;
  voiceScript?: string;
  voiceAudio?: ReactVideoSource['uri'];
  accentColor: string;
  shape: CoachSpotlightShape;
  spotlightInsetX?: number;
  spotlightPad?: number;
}

export interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
}

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ArrowGeometry {
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  shaftEndX: number;
  shaftEndY: number;
  tipX: number;
  tipY: number;
  leftWingX: number;
  leftWingY: number;
  notchX: number;
  notchY: number;
  rightWingX: number;
  rightWingY: number;
  dirX: number;
  dirY: number;
}

export interface CoachOverlayLayout {
  placement: 'above' | 'below' | 'center';
  cloudSide: 'left' | 'right';
  cardWidth: number;
  cardLeft: number;
  cardTop: number;
  cloudRect: RectBox;
  charRect: RectBox;
  spotlight: SpotlightRect | null;
  arrow: ArrowGeometry | null;
}

const TOUR_STORAGE_PREFIX = '@rewardsplanners_dashboard_tour_done_v1';

export const getDashboardTourStorageKey = (
  userId?: number | string | null,
): string => {
  const normalized =
    userId !== null && userId !== undefined && String(userId).trim() !== ''
      ? String(userId).trim()
      : 'guest';
  return `${TOUR_STORAGE_PREFIX}:${normalized}`;
};

export async function hasSeenDashboardTour(
  userId?: number | string | null,
): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(getDashboardTourStorageKey(userId));
    return val === '1';
  } catch {
    return false;
  }
}

export async function markDashboardTourSeen(
  userId?: number | string | null,
): Promise<void> {
  try {
    await AsyncStorage.setItem(getDashboardTourStorageKey(userId), '1');
  } catch {
    // Non-fatal: tour dismissal still closes cleanly for current session.
  }
}

export async function resetDashboardTour(
  userId?: number | string | null,
): Promise<void> {
  try {
    await AsyncStorage.removeItem(getDashboardTourStorageKey(userId));
  } catch {
    // Ignore storage cleanup errors.
  }
}

let pendingTourReplay = false;
const replayListeners = new Set<() => void>();

export function requestDashboardTourReplay(): void {
  pendingTourReplay = true;
  replayListeners.forEach((listener) => listener());
}

export function consumeDashboardTourReplay(): boolean {
  if (!pendingTourReplay) return false;
  pendingTourReplay = false;
  return true;
}

export function subscribeDashboardTourReplay(listener: () => void): () => void {
  replayListeners.add(listener);
  return () => {
    replayListeners.delete(listener);
  };
}

export const DASHBOARD_COACH_STEPS: readonly CoachStepDefinition[] = [
  {
    id: 'profile',
    message: 'Tap Your Profile',
    motionType: 'sway',
    image: require('../assets/guide/guide_pose_wave.png'),
    voiceScript: 'Tap your profile to know more, or update your details.',
    voiceAudio: require('../assets/voice/guide_voice_profile.wav'),
    accentColor: '#818CF8',
    shape: 'pill',
    spotlightPad: 5,
  },
  {
    id: 'pointsPill',
    message: 'Tap Reward Points',
    motionType: 'bob',
    image: require('../assets/guide/guide_pose_thumbs_up.png'),
    voiceScript: 'Tap reward points to check your balance and redeem your rewards.',
    voiceAudio: require('../assets/voice/guide_voice_points.wav'),
    accentColor: '#FBBF24',
    shape: 'pill',
    spotlightPad: 5,
  },
  {
    id: 'gauge',
    message: 'Tap to Track Steps',
    motionType: 'bob',
    image: require('../assets/guide/guide_pose_ok.png'),
    voiceScript: 'Tap to track steps and monitor your daily fitness goal.',
    voiceAudio: require('../assets/voice/guide_voice_steps.wav'),
    accentColor: '#34D399',
    shape: 'circle',
    spotlightPad: 6,
  },
  {
    id: 'metricsGrid',
    message: 'Tap Health & Activity',
    motionType: 'sway',
    image: require('../assets/guide/guide_pose_present.png'),
    voiceScript: 'Tap health and activity to check your steps, calories, and heart rate.',
    voiceAudio: require('../assets/voice/guide_voice_health.wav'),
    accentColor: '#C084FC',
    shape: 'rounded',
    spotlightInsetX: 10,
    spotlightPad: 5,
  },
  {
    id: 'gamesHandle',
    message: 'Tap to Play Games',
    motionType: 'nudgeRight',
    image: require('../assets/guide/guide_pose_point_right.png'),
    voiceScript: 'Tap to play games and enjoy a quick brain break anytime.',
    voiceAudio: require('../assets/voice/guide_voice_games.wav'),
    accentColor: '#38BDF8',
    shape: 'rounded',
    spotlightPad: 5,
  },
  {
    id: 'slideToExplore',
    message: 'Tap to Explore Modules',
    motionType: 'bob',
    image: require('../assets/guide/guide_pose_ready.png'),
    voiceScript: 'Tap or slide to explore shopping, wellness, health, services, and more.',
    voiceAudio: require('../assets/voice/guide_voice_explore.wav'),
    accentColor: '#A78BFA',
    shape: 'pill',
    spotlightPad: 6,
  },
];

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Computes spotlight cutout bounds, card-free mascot + pure-white cloud
 * positions, and swept ribbon SVG arrow coordinates.
 */
export function computeCoachLayout(params: {
  target: TargetRect | null;
  windowWidth: number;
  windowHeight: number;
  topInset: number;
  bottomInset: number;
  estimatedCardHeight: number;
  shape: CoachSpotlightShape;
  spotlightInsetX?: number;
  spotlightPad?: number;
}): CoachOverlayLayout {
  const {
    target,
    windowWidth,
    windowHeight,
    topInset,
    bottomInset,
    estimatedCardHeight,
    shape,
    spotlightInsetX = 0,
    spotlightPad = 6,
  } = params;

  const charWidth = 104;
  const charHeight = 182;
  const cloudWidth = clamp(Math.round(windowWidth * 0.36), 130, 146);
  const cloudHeight = 52;
  const groupGap = 4;
  const cardWidth = Math.min(windowWidth - 28, cloudWidth + groupGap + charWidth);
  const cardHeight = Math.max(charHeight, estimatedCardHeight);

  const safeTop = Math.max(topInset, 8);
  const safeBottom = windowHeight - Math.max(bottomInset, 8) - 12;
  const centeredCardLeft = Math.round((windowWidth - cardWidth) / 2);

  if (
    !target ||
    !Number.isFinite(target.width) ||
    !Number.isFinite(target.height) ||
    target.width <= 0 ||
    target.height <= 0
  ) {
    const fallbackTop = Math.max(
      safeTop,
      Math.round((windowHeight - cardHeight) / 2),
    );
    return {
      placement: 'center',
      cloudSide: 'right',
      cardWidth,
      cardLeft: centeredCardLeft,
      cardTop: fallbackTop,
      charRect: {
        x: centeredCardLeft,
        y: fallbackTop,
        width: charWidth,
        height: charHeight,
      },
      cloudRect: {
        x: centeredCardLeft + charWidth + groupGap,
        y: fallbackTop + 14,
        width: cloudWidth,
        height: cloudHeight,
      },
      spotlight: null,
      arrow: null,
    };
  }

  const rawX = target.x + spotlightInsetX - spotlightPad;
  const rawY = target.y - spotlightPad;
  const rawW = target.width - spotlightInsetX * 2 + spotlightPad * 2;
  const rawH = target.height + spotlightPad * 2;

  const sx = clamp(rawX, 4, Math.max(4, windowWidth - 28));
  const sy = clamp(rawY, 4, Math.max(4, windowHeight - 28));
  const sRight = clamp(rawX + rawW, sx + 24, windowWidth - 4);
  const sBottom = clamp(rawY + rawH, sy + 24, windowHeight - 4);
  const sw = sRight - sx;
  const sh = sBottom - sy;

  const rx =
    shape === 'circle' || shape === 'pill'
      ? Math.min(sw, sh) / 2
      : 16;

  const spotlight: SpotlightRect = { x: sx, y: sy, width: sw, height: sh, rx };

  const spaceAbove = sy - safeTop;
  const spaceBelow = safeBottom - (sy + sh);
  const arrowGap = 40;

  const preferAbove =
    (spaceAbove >= cardHeight + arrowGap && spaceAbove > spaceBelow) ||
    (spaceBelow < cardHeight + 24 && spaceAbove >= spaceBelow);

  const placement: 'above' | 'below' = preferAbove ? 'above' : 'below';

  let cardTop: number;
  if (placement === 'above') {
    const idealTop = sy - arrowGap - cardHeight;
    cardTop = clamp(
      idealTop,
      safeTop,
      Math.max(safeTop, sy - cardHeight - 22),
    );
  } else {
    const idealTop = sy + sh + arrowGap;
    cardTop = clamp(
      idealTop,
      Math.min(safeBottom - cardHeight, sy + sh + 22),
      Math.max(safeTop, safeBottom - cardHeight),
    );
  }

  const isRightEdgeNarrowTarget =
    shape === 'rounded' && sx + sw >= windowWidth - 10 && sw < 88;
  const targetCenterX = sx + sw / 2;
  const maxCardLeft = Math.max(14, windowWidth - cardWidth - 14);
  const cardLeft =
    sw < windowWidth * 0.65
      ? Math.round(clamp(targetCenterX - cardWidth / 2, 14, maxCardLeft))
      : centeredCardLeft;

  const cloudSide: 'left' | 'right' =
    targetCenterX > windowWidth * 0.56 ? 'left' : 'right';

  const cloudOffsetY = placement === 'above' ? 62 : 20;

  const charRect: RectBox =
    cloudSide === 'right'
      ? { x: cardLeft, y: cardTop, width: charWidth, height: charHeight }
      : {
          x: cardLeft + cloudWidth + groupGap,
          y: cardTop,
          width: charWidth,
          height: charHeight,
        };

  const cloudRect: RectBox =
    cloudSide === 'right'
      ? {
          x: cardLeft + charWidth + groupGap,
          y: cardTop + cloudOffsetY,
          width: cloudWidth,
          height: cloudHeight,
        }
      : {
          x: cardLeft,
          y: cardTop + cloudOffsetY,
          width: cloudWidth,
          height: cloudHeight,
        };

  const endX = isRightEdgeNarrowTarget
    ? clamp(sx + sw * 0.3, 28, windowWidth - 24)
    : clamp(targetCenterX, 28, windowWidth - 28);
  const startX = clamp(
    isRightEdgeNarrowTarget ? endX - 42 : endX,
    cloudRect.x + 28,
    cloudRect.x + cloudRect.width - 28,
  );

  const startY =
    placement === 'below'
      ? cloudRect.y + 4
      : cloudRect.y + cloudRect.height - 4;
  const rawEndY = placement === 'below' ? sy + sh + 8 : sy - 8;

  const minSpan = 22;
  const endY =
    placement === 'below'
      ? Math.min(rawEndY, startY - minSpan)
      : Math.max(rawEndY, startY + minSpan);

  const dx = endX - startX;
  const gentleBow =
    Math.abs(dx) < 16 ? (endX > windowWidth * 0.5 ? -16 : 16) : 0;
  const ctrlX = startX + dx * 0.25 + gentleBow;
  const ctrlY = (startY + endY) / 2;

  const tangentX = endX - ctrlX;
  const tangentY = endY - ctrlY;
  const tangentLen = Math.hypot(tangentX, tangentY) || 1;
  const dirX = tangentX / tangentLen;
  const dirY = tangentY / tangentLen;

  const headLen = 13;
  const halfWidth = 7.5;
  const notchDepth = 7.8;
  const baseCenterX = endX - dirX * headLen;
  const baseCenterY = endY - dirY * headLen;
  const notchX = endX - dirX * notchDepth;
  const notchY = endY - dirY * notchDepth;
  const perpX = -dirY;
  const perpY = dirX;

  return {
    placement,
    cloudSide,
    cardWidth,
    cardLeft,
    cardTop,
    cloudRect,
    charRect,
    spotlight,
    arrow: {
      startX,
      startY,
      ctrlX,
      ctrlY,
      endX,
      endY,
      shaftEndX: notchX,
      shaftEndY: notchY,
      tipX: endX,
      tipY: endY,
      leftWingX: baseCenterX + perpX * halfWidth,
      leftWingY: baseCenterY + perpY * halfWidth,
      notchX,
      notchY,
      rightWingX: baseCenterX - perpX * halfWidth,
      rightWingY: baseCenterY - perpY * halfWidth,
      dirX,
      dirY,
    },
  };
}
