import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../../../theme/ThemeContext';

export function DrainModeBanner({ onClose }: { onClose: () => void }) {
  const { isDark } = useAppTheme();
  const backgroundColor = isDark ? '#FFFFFF' : '#000000';
  const color = isDark ? '#000000' : '#FFFFFF';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor }}>
      <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.content}>
        <View style={styles.copy}>
        <Text style={[styles.title, { color }]}>Transactions temporarily paused</Text>
        <Text style={[styles.message, { color }]}>
          You can still browse. New transactions will resume after maintenance.
        </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss transaction notice"
          onPress={onClose}
          style={styles.closeButton}
        >
          <Text style={[styles.closeIcon, { color }]}>×</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingLeft: 16, paddingRight: 8, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' },
  copy: { flex: 1 },
  closeButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  closeIcon: { fontSize: 28 },
  title: { fontSize: 14, fontWeight: '700' },
  message: { fontSize: 12, lineHeight: 18, marginTop: 2 },
});
