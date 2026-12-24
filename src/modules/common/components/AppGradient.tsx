import React from 'react';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

// Drop-in for react-native-linear-gradient. On the New Architecture (Fabric)
// the native gradient view does not apply padding to, or measure, its
// children correctly on iOS, so content inside it is cut off or overflows.
// Here a normal View lays out the children and the gradient is painted
// behind them as an absolute-fill layer with the same corner radii.
export default function AppGradient({
  children, style, colors, start, end, locations, useAngle, angle, angleCenter, ...viewProps
}: React.ComponentProps<typeof LinearGradient>) {
  const { borderRadius, borderTopLeftRadius, borderTopRightRadius, borderBottomLeftRadius, borderBottomRightRadius } =
    StyleSheet.flatten(style) ?? {};
  return (
    <View {...viewProps} style={style}>
      <LinearGradient
        pointerEvents="none"
        colors={colors}
        {...{ start, end, locations, useAngle, angle, angleCenter }}
        style={[StyleSheet.absoluteFill, { borderRadius, borderTopLeftRadius, borderTopRightRadius, borderBottomLeftRadius, borderBottomRightRadius }]}
      />
      {children}
    </View>
  );
}
