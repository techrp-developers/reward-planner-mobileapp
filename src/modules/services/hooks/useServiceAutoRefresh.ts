<<<<<<< HEAD
import { useCallback, useEffect, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { focusManager } from '@tanstack/react-query';

export type ServiceRefreshReason = 'focus' | 'foreground' | 'reconnect' | 'poll';

/** Visible catalogue screens check for newly published data this often. */
export const SERVICE_POLL_INTERVAL_MS = 30 * 1000;

// One NetInfo subscription shared by every Service screen, opened only while
// one of them is mounted.
const reconnectListeners = new Set<() => void>();
let netInfoUnsubscribe: (() => void) | null = null;
let online: boolean | null = null;

const isOffline = (state: { isConnected: boolean | null; isInternetReachable: boolean | null }) =>
  state.isConnected === false || state.isInternetReachable === false;

function onReconnect(listener: () => void): () => void {
  reconnectListeners.add(listener);
  if (!netInfoUnsubscribe) {
    netInfoUnsubscribe = NetInfo.addEventListener(state => {
      const next = !isOffline(state);
      const cameBack = online === false && next;
      online = next;
      if (cameBack) reconnectListeners.forEach(fn => fn());
    });
  }
  return () => {
    reconnectListeners.delete(listener);
    if (!reconnectListeners.size && netInfoUnsubscribe) {
      netInfoUnsubscribe();
      netInfoUnsubscribe = null;
      online = null;
    }
  };
}

type Options = {
  /** Polling interval while the screen is visible; null turns polling off. */
  intervalMs?: number | null;
  /** false pauses every trigger (payment in progress, terminal order, signed out…). */
  enabled?: boolean;
  /** Also refresh when the screen first gains focus (screens whose own load does not refetch). */
  refreshOnMount?: boolean;
};

/**
 * Keeps a Service screen in step with published dashboard changes. Calls
 * `refresh` when the screen regains focus, when the app returns to the
 * foreground, when the network comes back, and every `intervalMs` while the
 * screen is focused, the app is active and the device is online.
 *
 * Calls never overlap: a trigger that fires while a refresh is still running
 * is dropped. Everything stops when the screen blurs or unmounts. `refresh`
 * should update data silently (no loader) and keep the last good data on error.
 */
export function useServiceAutoRefresh(
  refresh: (reason: ServiceRefreshReason) => unknown,
  { intervalMs = SERVICE_POLL_INTERVAL_MS, enabled = true, refreshOnMount = false }: Options = {},
): void {
  const isFocused = useIsFocused();
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const running = useRef(false);
  const mounted = useRef(true);
  const seenFocus = useRef(false);
  const active = enabled && isFocused;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const run = useCallback((reason: ServiceRefreshReason) => {
    if (running.current || !mounted.current) return;
    running.current = true;
    Promise.resolve()
      .then(() => refreshRef.current(reason))
      .catch(() => undefined)
      .finally(() => { running.current = false; });
  }, []);

  // Screen focus (returning from another screen or module).
  useFocusEffect(useCallback(() => {
    const first = !seenFocus.current;
    seenFocus.current = true;
    if (enabled && (!first || refreshOnMount)) run('focus');
  }, [enabled, refreshOnMount, run]));

  // App foreground (focusManager is fed by AppState in src/query/queryClient.ts).
  useEffect(() => {
    if (!active) return;
    return focusManager.subscribe(focused => { if (focused) run('foreground'); });
  }, [active, run]);

  // Network reconnection.
  useEffect(() => {
    if (!active) return;
    return onReconnect(() => run('reconnect'));
  }, [active, run]);

  // Polling: only while visible, in the foreground and online.
  useEffect(() => {
    if (!active || !intervalMs || intervalMs <= 0) return;
    const timer = setInterval(() => {
      if (focusManager.isFocused() && online !== false) run('poll');
    }, intervalMs);
    return () => clearInterval(timer);
  }, [active, intervalMs, run]);
}
=======
export {
  useScreenAutoRefresh as useServiceAutoRefresh,
  SCREEN_POLL_INTERVAL_MS as SERVICE_POLL_INTERVAL_MS,
  type ScreenRefreshReason as ServiceRefreshReason,
} from '../../common/hooks/useScreenAutoRefresh';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
