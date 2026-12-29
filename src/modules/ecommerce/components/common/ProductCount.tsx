import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAppTheme } from '../../../../theme/ThemeContext';

export default function ProductCount({ count, hasMore }: { count: number; hasMore?: boolean }) {
  const { isDark } = useAppTheme();
  if (!count) return null;
  return (
    <Text style={[styles.bar, isDark && styles.darkBar]}>
      {count}{hasMore ? '+' : ''} {count === 1 && !hasMore ? 'PRODUCT' : 'PRODUCTS'} AVAILABLE
    </Text>
  );
}

const styles = StyleSheet.create({
  darkBar: {
    backgroundColor: '#FFFFFF',
    color: '#000000',
  },
  bar: {
    backgroundColor: '#292929',
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    paddingVertical: 8,
  },
});
