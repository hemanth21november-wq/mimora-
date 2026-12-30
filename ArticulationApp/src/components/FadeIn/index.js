import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const START = { below: ['translateY', 18], right: ['translateX', 28], left: ['translateX', -28], small: ['scale', 0.8] };

/**
 * Brings content in when it first appears, from `below`, `right`, `left` or `small`.
 * Give it a new `key` to replay, for example per question. `still` shows it at once.
 */
export function FadeIn({ children, style, from = 'below', delay = 0, still }) {
  const reduced = useReducedMotion();
  const show = useRef(new Animated.Value(still ? 1 : 0)).current;
  const first = useRef({ delay, still }).current;
  useEffect(() => {
    if (first.still) {
      return;
    }
    const move = Animated.spring(show, { toValue: 1, delay: first.delay, friction: 9, tension: 110, useNativeDriver: true });
    move.start();
    return () => move.stop();
  }, [first, show]);
  const [property, start] = START[from];
  const enter = {
    opacity: show.interpolate({ inputRange: [0, 0.8], outputRange: [0, 1], extrapolate: 'clamp' }),
    transform: [{ [property]: show.interpolate({ inputRange: [0, 1], outputRange: [start, property === 'scale' ? 1 : 0] }) }],
  };
  return <Animated.View style={[style, !reduced && enter]}>{children}</Animated.View>;
}
