import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../../theme/ThemeContext';
import { useNetworkStatus } from './useNetworkStatus';
import NoInternetScreen from './NoInternet';

interface Props { children: ReactNode; }

export default function NetworkGuard({ children }: Props) {
  const { isConnected } = useNetworkStatus();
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
