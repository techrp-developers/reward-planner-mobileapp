import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { rs } from '../../../utils/responsive';

interface PratyayaLogoProps {
  size?: number;
}

export function PratyayaLogo({ size = rs(34) }: PratyayaLogoProps) {
  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
        },
      ]}
    >
      <Svg width={Math.round(size * 0.66)} height={Math.round(size * 0.66)} viewBox="0 0 28 28" fill="none">
        <Path
          d="M14 4C11.2 7.5 9.8 11.2 9.8 14.8C9.8 17.7 11.6 20 14 20.8C16.4 20 18.2 17.7 18.2 14.8C18.2 11.2 16.8 7.5 14 4Z"
          fill="#111827"
        />
        <Path
          d="M6.4 10.6C6.9 14.7 9 18 12.2 20C9.7 20.3 7 18.8 5.6 16.2C4.6 14.4 5 12.2 6.4 10.6Z"
          fill="#6B7280"
        />
        <Path
          d="M21.6 10.6C21.1 14.7 19 18 15.8 20C18.3 20.3 21 18.8 22.4 16.2C23.4 14.4 23 12.2 21.6 10.6Z"
          fill="#6B7280"
        />
        <Circle cx="14" cy="23.2" r="1.7" fill="#111827" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
});
