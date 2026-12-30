import React, { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A Pressable that sinks under the finger and springs back. */
export function Press({ style, depth = 0.96, disabled, children, ...props }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const to = toValue => Animated.spring(scale, { toValue, friction: 5, tension: 300, useNativeDriver: true }).start();
  useEffect(() => {
    // Something disabled while held never hears the finger lift.
    if (disabled) {
      scale.stopAnimation();
      scale.setValue(1);
    }
  }, [disabled, scale]);
  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={() => to(reduced ? 1 : depth)}
      onPressOut={() => to(1)}
      style={[style, { transform: [{ scale }] }]}>
      {children}
    </AnimatedPressable>
  );
}
