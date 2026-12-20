import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../../theme/ThemeContext';
import { useNetworkStatus } from './useNetworkStatus';
import NoInternetScreen from './NoInternet';

interface Props { children: ReactNode; }

// Set to true (dev builds only) to preview the offline screen without turning off the network.
const PREVIEW_OFFLINE_SCREEN = false;

export default function NetworkGuard({ children }: Props) {
  const { isConnected: networkConnected } = useNetworkStatus();
  const isConnected = networkConnected && !(__DEV__ && PREVIEW_OFFLINE_SCREEN);
  const { theme } = useAppTheme();

  // Preserve navigation and dashboard state across lock-screen network changes.
  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View
        style={styles.root}
        pointerEvents={isConnected ? 'auto' : 'none'}
        accessibilityElementsHidden={!isConnected}
        importantForAccessibility={isConnected ? 'auto' : 'no-hide-descendants'}
      >
        {children}
      </View>
      {!isConnected && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]}>
          <NoInternetScreen />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
