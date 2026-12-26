import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useWellnessTheme } from '../constants/wellnessTheme';

export function WellnessScreenBackground() {
  const { bg } = useWellnessTheme();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: bg }]} />;
}
