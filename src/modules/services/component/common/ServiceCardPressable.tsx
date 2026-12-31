import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = Pick<
  PressableProps,
  | 'children'
  | 'onPress'
  | 'onLongPress'
  | 'onPressOut'
  | 'delayLongPress'
  | 'pressRetentionOffset'
  | 'disabled'
  | 'hitSlop'
  | 'accessibilityLabel'
  | 'accessibilityHint'
  | 'accessibilityRole'
  | 'accessibilityState'
> & {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export default function ServiceCardPressable({
  style,
  containerStyle,
  accessibilityRole = 'button',
  onPressOut,
  ...props
}: Props) {
  const { colors } = useServicesTheme();
  const scale = useSharedValue(1);
  const [highlighted, setHighlighted] = useState(false);
  const [focused, setFocused] = useState(false);
  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const setPressed = (pressed: boolean) => {
    scale.value = withTiming(pressed ? 0.98 : 1, {
      duration: pressed ? 100 : 180,
      reduceMotion: ReduceMotion.System,
    });
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    setPressed(false);
    onPressOut?.(event);
  };

  return (
    <Animated.View style={[containerStyle, motion]}>
      <Pressable
        {...props}
        accessibilityRole={accessibilityRole}
        onPressIn={() => setPressed(true)}
        onPressOut={handlePressOut}
        onHoverIn={() => setHighlighted(true)}
        onHoverOut={() => setHighlighted(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.outline,
          style,
          !props.disabled &&
            (highlighted || focused) && { borderColor: colors.primary },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outline: { borderWidth: 1, borderColor: 'transparent' },
});
