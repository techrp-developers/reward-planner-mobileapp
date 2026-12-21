import React from 'react';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useWellnessTheme } from '../constants/wellnessTheme';

export function WellnessScreenBackground() {
  const w = useWellnessTheme();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={w.bgGradient}
        locations={[0, 0.8, 0.9, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={w.bgGloss}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topGloss}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topGloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '80%',
  },
});
