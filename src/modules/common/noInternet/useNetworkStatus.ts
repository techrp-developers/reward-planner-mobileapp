import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

export interface NetworkStatus {
  isConnected:        boolean;
  isInternetReachable: boolean | null;
  connectionType:     string;
}

// ─── Derive effective online/offline from a NetInfoState ─────────────────────
// isConnected=false  →  definitely offline
// isInternetReachable=false  →  connected to router/mobile but no internet
// null values during transitions are treated as "not yet known" (pass-through)
function deriveStatus(state: NetInfoState): NetworkStatus {
  return {
    isConnected:        !(state.isConnected === false || state.isInternetReachable === false),
    isInternetReachable: state.isInternetReachable ?? null,
    connectionType:     state.type,
  };
}

const OPTIMISTIC_DEFAULT: NetworkStatus = {
  isConnected:        true,   // avoid a NoInternet flash on cold start
  isInternetReachable: null,
  connectionType:     'unknown',
};

export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>(OPTIMISTIC_DEFAULT);

  useEffect(() => {
    let mounted = true;
    let revision = 0;
    const refresh = async () => {
      const requestRevision = ++revision;
      try {
        const state = await NetInfo.fetch();
        if (mounted && requestRevision === revision) setStatus(deriveStatus(state));
      } catch {
        // Keep the last known state until a connectivity event or next resume.
      }
    };
    void refresh();
    const unsubscribe = NetInfo.addEventListener(state => {
      revision += 1;
      if (mounted) setStatus(deriveStatus(state));
    });
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    return () => {
      mounted = false;
      unsubscribe();
      subscription.remove();
    };
  }, []);

  return status;
}
