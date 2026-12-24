import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import LinearGradient from '../../common/components/AppGradient';
import Svg, { Circle } from 'react-native-svg';

// Stable positions keep the backdrop still while messages arrive.
const stars = Array.from({ length: 150 }, (_, i) => (
  <Circle key={i} cx={((i * 137 + i * i * 7) % 397) + 1}
    cy={(i * 277 + i * i * 13) % 797} r={i % 11 === 0 ? 1.4 : 0.75}
    fill={['#FBC3ED', '#ADCBFE', '#FFFFFF'][i % 3]} opacity={0.14 + (i % 5) * 0.08} />
));

export default React.memo(function ChatSky() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <StatusBar barStyle="light-content" backgroundColor="#1C303B" />
      <LinearGradient colors={['#1C303B', '#172D40', '#203858', '#434660']} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        {stars}
      </Svg>
    </View>
  );
});
