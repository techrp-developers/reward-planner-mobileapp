import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useWellnessTheme } from '../constants/wellnessTheme';
import { fs } from '../../../utils/responsive';

interface CounsellorAvatarProps {
  initials: string;
  size?: number;
  verified?: boolean;
}

export function CounsellorAvatar({
  initials,
  size = 48,
  verified = false,
}: CounsellorAvatarProps) {
  const w = useWellnessTheme();
  const radius = size / 2;
  const fontSize = Math.max(fs(13), Math.round(size * 0.34));

  return (
    <View
      style={[
        styles.outerHalo,
        {
          width: size + 6,
          height: size + 6,
          borderRadius: (size + 6) / 2,
          borderColor: w.cardBorderStrong,
        },
      ]}
    >
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: w.surface,
            borderColor: w.cardBorder,
          },
        ]}
      >
        <Text style={[styles.initials, { color: w.text, fontSize }]}>
          {initials}
        </Text>
      </View>
      {verified ? (
        <View
          style={[
            styles.dot,
            {
              backgroundColor: w.verifiedDot,
              borderColor: w.surface,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  outerHalo: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  initials: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  dot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
});
