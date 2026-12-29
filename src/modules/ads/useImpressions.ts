import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { AppState, Dimensions } from 'react-native';

type Measurable = {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
};
type Rect = { x: number; y: number; width: number; height: number };
type Sighting = { samples: number; reported: boolean; sentAt: number };

export type AdViewport = {
  /** The scroll view that clips the ads, when it does not fill the window. */
  viewportRef?: RefObject<unknown>;
  /** Space covered by a floating header or tab bar. */
  topInset?: number;
  bottomInset?: number;
  railRef?: RefObject<unknown>;
};

const SAMPLE_MS = 500;
/** The backend ignores repeat views inside this window. */
const REPEAT_VIEW_MS = 30 * 1000;

const measure = (node: Measurable, done: (rect: Rect) => void) =>
  node.measureInWindow((x, y, width, height) => done({ x, y, width, height }));

export function visibleFraction(card: Rect, viewport: Rect): number {
  if (!(card.width > 0 && card.height > 0)) return 0;
  const width = Math.min(card.x + card.width, viewport.x + viewport.width) - Math.max(card.x, viewport.x);
  const height = Math.min(card.y + card.height, viewport.y + viewport.height) - Math.max(card.y, viewport.y);
  return width > 0 && height > 0 ? (width * height) / (card.width * card.height) : 0;
}

/**
 * Reports a card once it has been at least half visible for two samples, then
 * not again until it has left the screen and the backend's repeat window passed.
 */
export function useImpressions(
  active: boolean,
  onView: (key: string) => void,
  { viewportRef, topInset = 0, bottomInset = 0, railRef }: AdViewport = {},
  onVisibility?: (key: string, visible: boolean) => void,
) {
  const nodes = useRef(new Map<string, Measurable>());
  const sightings = useRef(new Map<string, Sighting>());
  const onViewRef = useRef(onView);
  onViewRef.current = onView;
  const visibility = useRef(onVisibility);
  visibility.current = onVisibility;

  const register = useCallback((key: string, node: unknown) => {
    if (node && typeof (node as Measurable).measureInWindow === 'function') {
      nodes.current.set(key, node as Measurable);
    } else {
      nodes.current.delete(key);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    let live = true;

    const leave = (key: string) => {
      visibility.current?.(key, false);
      const seen = sightings.current.get(key);
      if (seen) { seen.samples = 0; seen.reported = false; }
    };

    const check = (viewport: Rect) => {
      if (!live) return;
      nodes.current.forEach((node, key) => measure(node, card => {
        if (!live || nodes.current.get(key) !== node || AppState.currentState === 'background' || AppState.currentState === 'inactive') return;
        if (visibleFraction(card, viewport) < 0.5) { leave(key); return; }
        visibility.current?.(key, true);
        const seen = sightings.current.get(key) ?? { samples: 0, reported: false, sentAt: 0 };
        sightings.current.set(key, seen);
        seen.samples += 1;
        if (seen.samples < 2 || seen.reported) return;
        seen.reported = true;
        if (Date.now() - seen.sentAt < REPEAT_VIEW_MS) return;
        seen.sentAt = Date.now();
        onViewRef.current(key);
      }));
    };

    const timer = setInterval(() => {
      if (AppState.currentState === 'background' || AppState.currentState === 'inactive') {
        sightings.current.forEach((_, key) => leave(key));
        return;
      }
      const inset = (rect: Rect): Rect => {
        const { height, width } = Dimensions.get('window');
        const top = Math.max(rect.y, topInset);
        const bottom = Math.min(rect.y + rect.height, height - bottomInset);
        const left = Math.max(rect.x, 0);
        return { x: left, y: top, width: Math.min(rect.x + rect.width, width) - left, height: bottom - top };
      };
      const sample = (viewport: Rect) => {
        const rail = railRef?.current as Measurable | undefined;
        if (!rail?.measureInWindow) return check(viewport);
        measure(rail, rect => {
          const x = Math.max(rect.x, viewport.x);
          const y = Math.max(rect.y, viewport.y);
          check({ x, y, width: Math.min(rect.x + rect.width, viewport.x + viewport.width) - x,
            height: Math.min(rect.y + rect.height, viewport.y + viewport.height) - y });
        });
      };
      const container = viewportRef?.current as Measurable | null | undefined;
      if (typeof container?.measureInWindow === 'function') {
        measure(container, rect => sample(inset(rect)));
      } else {
        sample(inset({ x: 0, y: 0, ...Dimensions.get('window') }));
      }
    }, SAMPLE_MS);

    const seenNow = sightings.current;
    return () => {
      live = false;
      clearInterval(timer);
      seenNow.forEach((_, key) => leave(key));
    };
  }, [active, railRef, viewportRef, topInset, bottomInset]);

  return register;
}
