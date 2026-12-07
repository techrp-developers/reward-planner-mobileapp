import React, { useState } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = Pick<PressableProps, 'children' | 'onPress' | 'accessibilityLabel' | 'accessibilityHint'> & {
  style?: StyleProp<ViewStyle>;
};

export default function ServiceCardPressable({ style, ...props }: Props) {
  const { colors } = useServicesTheme();
  const scale = useSharedValue(1);
  const [highlighted, setHighlighted] = useState(false);
  const [focused, setFocused] = useState(false);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const setPressed = (pressed: boolean) => {
    scale.value = withTiming(pressed ? 0.98 : 1, {
      duration: pressed ? 100 : 180,
      reduceMotion: ReduceMotion.System,
    });
  };

  return (
    <Animated.View style={motion}>
      <Pressable
        {...props}
        accessibilityRole="button"
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onHoverIn={() => setHighlighted(true)}
        onHoverOut={() => setHighlighted(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.outline, style, (highlighted || focused) && { borderColor: colors.primary }]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outline: { borderWidth: 1, borderColor: 'transparent' },
});
