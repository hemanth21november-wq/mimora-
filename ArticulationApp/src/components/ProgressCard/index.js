import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors, spacing } from '../../theme';
import { Card, IconTile } from '../LearningCard';
import { T } from '../Text';
import { ProgressRing } from './ProgressRing';

export { ProgressRing } from './ProgressRing';
export { WeekChart } from './WeekChart';

/** Counts up to a number when it first appears. */
function CountUp({ value }) {
  const reduced = useReducedMotion();
  const count = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = count.addListener(v => setShown(Math.round(v.value)));
    const move = Animated.timing(count, { toValue: value, duration: reduced ? 0 : 700, useNativeDriver: false });
    move.start();
    return () => {
      move.stop();
      count.removeListener(id);
    };
  }, [count, reduced, value]);
  return shown;
}

/** One statistic. `share` (0 to 1) draws a ring around the icon's place instead. */
export const ProgressCard = ({ icon, value, suffix = '', label, share }) => (
  <View accessible accessibilityLabel={`${label}: ${value ?? 'not yet'}${value === undefined ? '' : suffix}`} style={styles.stat}>
    <Card style={styles.card}>
      {share === undefined ? (
        <IconTile icon={icon} size={40} />
      ) : (
        <ProgressRing value={share} total={1} size={40} width={6} label={label} />
      )}
      <T variant="heading">{value === undefined ? '–' : <CountUp value={value} />}{value === undefined ? '' : suffix}</T>
      <T variant="small" color={colors.textSecondary}>{label}</T>
    </Card>
  </View>
);

const styles = StyleSheet.create({
  stat: { flexGrow: 1, flexBasis: '45%' },
  card: { gap: spacing.xs },
});
