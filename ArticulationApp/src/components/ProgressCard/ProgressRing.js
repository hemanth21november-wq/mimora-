import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors } from '../../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function ProgressRing({ value, total, size = 96, width = 9, color = colors.primary, track = colors.primarySoft, label, children }) {
  const reduced = useReducedMotion();
  const share = total ? Math.min(1, Math.max(0, value / total)) : 0;
  const fill = useRef(new Animated.Value(0)).current;
  const r = (size - width) / 2;
  const around = 2 * Math.PI * r;
  useEffect(() => {
    const move = Animated.timing(fill, { toValue: share, duration: reduced ? 0 : 800, useNativeDriver: false });
    move.start();
    return () => move.stop();
  }, [fill, reduced, share]);
  const circle = { cx: size / 2, cy: size / 2, r, strokeWidth: width, fill: 'none' };
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: Math.min(value, total) }}
      style={[styles.box, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.turn}>
        <Circle {...circle} stroke={track} />
        {share ? (
          <AnimatedCircle
            {...circle}
            stroke={color}
            strokeLinecap="round"
            strokeDasharray={`${around} ${around}`}
            strokeDashoffset={fill.interpolate({ inputRange: [0, 1], outputRange: [around, 0] })}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  turn: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
});
