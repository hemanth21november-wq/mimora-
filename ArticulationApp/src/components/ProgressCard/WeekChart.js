import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors, spacing } from '../../theme';
import { weekdayLetter } from '../../utils/dates';
import { T } from '../Text';

const HEIGHT = 130;

/** One series, so one colour; today is named by its label. `days` is a list of `{ day, value }`. */
export function WeekChart({ days, today, unit }) {
  const reduced = useReducedMotion();
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    // Height cannot run on the native driver.
    Animated.timing(grow, { toValue: 1, duration: reduced ? 0 : 600, useNativeDriver: false }).start();
  }, [grow, reduced]);
  const height = value =>
    value ? grow.interpolate({ inputRange: [0, 1], outputRange: [4, Math.max(8, (value / top) * HEIGHT)] }) : 4;
  const top = Math.max(1, ...days.map(d => d.value));
  return (
    <View
      accessible
      accessibilityLabel={`${unit} in the last seven days: ${days.map(d => d.value).join(', ')}`}
      style={styles.chart}>
      {days.map(d => (
        <View key={d.day} style={styles.column}>
          <T variant="small" color={colors.text}>{d.value || ''}</T>
          <Animated.View
            style={[
              styles.bar,
              !d.value && styles.none,
              { height: height(d.value) },
            ]}
          />
          <T variant="small" color={d.day === today ? colors.primary : undefined}>
            {d.day === today ? 'Today' : weekdayLetter(d.day)}
          </T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: HEIGHT + 48, gap: spacing.sm },
  column: { flex: 1, alignItems: 'center', gap: spacing.xs },
  bar: { width: '100%', maxWidth: 28, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: colors.primary },
  none: { backgroundColor: colors.border },
});
