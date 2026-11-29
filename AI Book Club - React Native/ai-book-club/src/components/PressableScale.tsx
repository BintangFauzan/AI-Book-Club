import { useState } from 'react';
import {
  Animated,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useReduceMotion } from '@/hooks/useReduceMotion';

type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Pressable dengan umpan balik "ditekan": mengecil sedikit lalu memantul balik.
export function PressableScale({
  style,
  scaleTo = 0.96,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const reduceMotion = useReduceMotion();
  const [press] = useState(() => new Animated.Value(0));

  function animate(toValue: number) {
    if (reduceMotion) {
      // Kalau preferensi gerak berubah saat tombol sedang ditekan, jangan biarkan mengecil.
      press.setValue(0);
      return;
    }
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();
  }

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event) => {
        animate(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animate(0);
        onPressOut?.(event);
      }}
      style={[
        style,
        {
          transform: [
            { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] }) },
          ],
          opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }),
        },
      ]}
    />
  );
}
