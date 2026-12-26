import { useCallback, useEffect, useRef, useState } from 'react';
import { type ScrollView, type View } from 'react-native';
import {
  consumeDashboardTourReplay,
  DASHBOARD_COACH_STEPS,
  hasSeenDashboardTour,
  markDashboardTourSeen,
  subscribeDashboardTourReplay,
  type CoachTargetId,
  type TargetRect,
} from './dashboardCoachSteps';

export type CoachTargetRefs = Record<CoachTargetId, React.RefObject<View | null>>;

export interface UseDashboardCoachTourOptions {
  enabled: boolean;
  isAuthenticated?: boolean;
  userId?: number | string | null;
  rootRef: React.RefObject<View | null>;
  scrollViewRef: React.RefObject<ScrollView | null>;
  scrollOffsetRef: React.MutableRefObject<number>;
  overlayWidth: number;
  overlayHeight: number;
  topSafeInset: number;
  bottomSafeInset: number;
  targetRefs: CoachTargetRefs;
}

const AUTO_LAUNCH_DELAY_MS = 650;
const SCROLL_SETTLE_DELAY_MS = 280;

export function useDashboardCoachTour({
  enabled,
  isAuthenticated = true,
  userId,
  rootRef,
  scrollViewRef,
  scrollOffsetRef,
  overlayWidth,
  overlayHeight,
  topSafeInset,
  bottomSafeInset,
  targetRefs,
}: UseDashboardCoachTourOptions) {
  const [visible, setVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  const autoCheckedUserRef = useRef<string | null>(null);
  const scrolledForStepRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      autoCheckedUserRef.current = null;
      setVisible(false);
    }
  }, [isAuthenticated]);

  // Auto-start once per user after initial post-login render settles.
  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }

    const userKey = userId != null ? String(userId) : 'guest';
    if (autoCheckedUserRef.current === userKey) {
      return;
    }

    let cancelled = false;
    let launchTimer: ReturnType<typeof setTimeout> | null = null;
    hasSeenDashboardTour(userId)
      .then((seen) => {
        if (cancelled || !isMountedRef.current) return;
        autoCheckedUserRef.current = userKey;
        if (!seen) {
          launchTimer = setTimeout(() => {
            if (cancelled || !isMountedRef.current) return;
            scrolledForStepRef.current = null;
            setStepIndex(0);
            setVisible(true);
          }, AUTO_LAUNCH_DELAY_MS);
        }
      })
      .catch(() => {
        autoCheckedUserRef.current = userKey;
      });

    return () => {
      cancelled = true;
      if (launchTimer) clearTimeout(launchTimer);
    };
  }, [enabled, userId]);

  // Trigger tour explicitly when requested from ProfileScreen -> App Guide.
  useEffect(() => {
    if (!enabled) return;

    let replayTimer: ReturnType<typeof setTimeout> | null = null;
    const triggerReplayIfPending = () => {
      if (!consumeDashboardTourReplay()) return;
      if (replayTimer) clearTimeout(replayTimer);
      replayTimer = setTimeout(() => {
        if (!isMountedRef.current) return;
        scrolledForStepRef.current = null;
        setStepIndex(0);
        setVisible(true);
      }, 320);
    };

    triggerReplayIfPending();
    const unsubscribe = subscribeDashboardTourReplay(triggerReplayIfPending);

    return () => {
      unsubscribe();
      if (replayTimer) clearTimeout(replayTimer);
    };
  }, [enabled]);

  // Measure active target relative to Dashbord's root container so status-bar offsets cancel out.
  useEffect(() => {
    if (!visible) {
      return;
    }

    const activeStep = DASHBOARD_COACH_STEPS[stepIndex];
    if (!activeStep) return;

    let cancelled = false;
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;

    const applyRelativeRect = (
      x: number,
      y: number,
      width: number,
      height: number,
      allowScrollAdjust: boolean,
    ) => {
      if (cancelled || !isMountedRef.current) return;

      if (
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width <= 0 ||
        height <= 0
      ) {
        setTargetRect(null);
        return;
      }

      const isScrollableTarget =
        activeStep.id !== 'profile' &&
        activeStep.id !== 'pointsPill' &&
        activeStep.id !== 'notifications' &&
        activeStep.id !== 'gamesHandle';

      if (
        allowScrollAdjust &&
        isScrollableTarget &&
        scrolledForStepRef.current !== stepIndex &&
        scrollViewRef.current
      ) {
        const comfortTop = Math.max(topSafeInset, 12) + 72;
        const comfortBottom = overlayHeight - Math.max(bottomSafeInset, 12) - 18;

        if (y + height > comfortBottom) {
          scrolledForStepRef.current = stepIndex;
          const delta = y + height - (comfortBottom - 36);
          const nextOffset = Math.max(0, scrollOffsetRef.current + delta);
          scrollViewRef.current.scrollTo({ y: nextOffset, animated: true });
          scrollTimer = setTimeout(
            () => readMeasurement(false),
            SCROLL_SETTLE_DELAY_MS,
          );
          return;
        }

        if (y < comfortTop && scrollOffsetRef.current > 2) {
          scrolledForStepRef.current = stepIndex;
          const delta = comfortTop + 16 - y;
          const nextOffset = Math.max(0, scrollOffsetRef.current - delta);
          scrollViewRef.current.scrollTo({ y: nextOffset, animated: true });
          scrollTimer = setTimeout(
            () => readMeasurement(false),
            SCROLL_SETTLE_DELAY_MS,
          );
          return;
        }
      }

      setTargetRect({ x, y, width, height });
    };

    const readMeasurement = (allowScrollAdjust: boolean) => {
      const targetNode = targetRefs[activeStep.id]?.current;
      const rootNode = rootRef.current;

      if (!targetNode || typeof targetNode.measureInWindow !== 'function') {
        if (!cancelled && isMountedRef.current) {
          setTargetRect(null);
        }
        return;
      }

      targetNode.measureInWindow((tx, ty, tw, th) => {
        if (cancelled || !isMountedRef.current) return;

        if (rootNode && typeof rootNode.measureInWindow === 'function') {
          rootNode.measureInWindow((rx, ry) => {
            applyRelativeRect(
              tx - rx,
              ty - ry,
              tw,
              th,
              allowScrollAdjust,
            );
          });
          return;
        }

        applyRelativeRect(tx, ty, tw, th, allowScrollAdjust);
      });
    };

    const rafId = requestAnimationFrame(() => readMeasurement(true));

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (scrollTimer) clearTimeout(scrollTimer);
    };
  }, [
    bottomSafeInset,
    overlayHeight,
    overlayWidth,
    rootRef,
    scrollOffsetRef,
    scrollViewRef,
    stepIndex,
    targetRefs,
    topSafeInset,
    visible,
  ]);

  const startTour = useCallback(() => {
    scrolledForStepRef.current = null;
    setStepIndex(0);
    setTargetRect(null);
    setVisible(true);
  }, []);

  const nextStep = useCallback(() => {
    scrolledForStepRef.current = null;
    setStepIndex((prev) =>
      Math.min(DASHBOARD_COACH_STEPS.length - 1, prev + 1),
    );
  }, []);

  const prevStep = useCallback(() => {
    scrolledForStepRef.current = null;
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const finishTour = useCallback(() => {
    setVisible(false);
    autoCheckedUserRef.current = userId != null ? String(userId) : 'guest';
    markDashboardTourSeen(userId).catch(() => {});
  }, [userId]);

  return {
    steps: DASHBOARD_COACH_STEPS,
    visible,
    stepIndex,
    targetRect,
    startTour,
    nextStep,
    prevStep,
    skipTour: finishTour,
    doneTour: finishTour,
  };
}
