import { useSyncExternalStore } from 'react';
import { Keyboard, Platform, type EmitterSubscription, type KeyboardEvent } from 'react-native';

export type KeyboardState = {
  /** True while the software keyboard is on screen. */
  visible: boolean;
  /** Keyboard height in dp (0 when hidden). */
  height: number;
  /** Top edge of the keyboard in screen coordinates (0 when hidden). */
  screenY: number;
};

const HIDDEN: KeyboardState = { visible: false, height: 0, screenY: 0 };

/*
 * One app-wide keyboard store. Every screen, footer and the tab bar read the same
 * snapshot through useSyncExternalStore, so there is exactly one pair of native
 * listeners however many components care, and they never disagree mid-animation.
 * iOS uses the "will" events so footers leave before the keyboard covers them;
 * Android only emits the "did" events.
 */
let state: KeyboardState = HIDDEN;
const listeners = new Set<() => void>();
let subscriptions: EmitterSubscription[] = [];

const emit = (next: KeyboardState) => {
  if (next.visible === state.visible && next.height === state.height && next.screenY === state.screenY) return;
  state = next;
  listeners.forEach(listener => listener());
};

const onShow = (event: KeyboardEvent) => {
  const height = Math.round(event?.endCoordinates?.height ?? 0);
  // A zero-height "show" (hardware keyboard, floating IME) covers nothing.
  if (height <= 0) {
    emit(HIDDEN);
    return;
  }
  emit({ visible: true, height, screenY: Math.round(event?.endCoordinates?.screenY ?? 0) });
};

const onHide = () => emit(HIDDEN);

const start = () => {
  const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
  const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
  subscriptions = [Keyboard.addListener(showEvent, onShow), Keyboard.addListener(hideEvent, onHide)];
  // Joining while a keyboard is already open (e.g. a screen pushed from a focused field).
  const metrics = typeof Keyboard.metrics === 'function' ? Keyboard.metrics() : undefined;
  if (typeof Keyboard.isVisible === 'function' && Keyboard.isVisible() && metrics && metrics.height > 0) {
    state = { visible: true, height: Math.round(metrics.height), screenY: Math.round(metrics.screenY) };
  } else {
    state = HIDDEN;
  }
};

const subscribe = (listener: () => void) => {
  if (!listeners.size) start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      subscriptions.forEach(sub => sub.remove());
      subscriptions = [];
      state = HIDDEN;
    }
  };
};

const getSnapshot = () => state;

/** The software keyboard's visibility and size, shared by the whole app. */
export function useKeyboardVisibility(): KeyboardState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Test hook: resets the shared store between tests. */
export const __resetKeyboardStoreForTests = () => {
  subscriptions.forEach(sub => sub.remove());
  subscriptions = [];
  listeners.clear();
  state = HIDDEN;
};
