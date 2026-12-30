import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors } from '../../theme';

export function ProgressBar({ value, total, color = colors.primary, height = 10, label = 'Progress' }) {
  const reduced = useReducedMotion();
  const share = total ? Math.min(1, Math.max(0, value / total)) : 0;
  const width = useRef(new Animated.Value(share)).current;
  useEffect(() => {
    // Width cannot run on the native driver.
    const move = Animated.timing(width, { toValue: share, duration: reduced ? 0 : 450, useNativeDriver: false });
    move.start();
    return () => move.stop();
  }, [reduced, share, width]);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: value }}
      style={[styles.track, { height, borderRadius: height / 2 }]}>
      <Animated.View
        style={{
          height,
          borderRadius: height / 2,
          backgroundColor: color,
          width: width.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ track: { backgroundColor: colors.disabled, overflow: 'hidden' } });
