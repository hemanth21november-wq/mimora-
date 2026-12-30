import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors, fonts, radius, spacing } from '../../theme';
import { Icon } from '../Icon';
import { FadeIn } from '../FadeIn';
import { Press } from '../Press';
import { T } from '../Text';

/** The right answer swells for a moment; a miss gives one soft sway. */
function useResult(tone) {
  const reduced = useReducedMotion();
  const go = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (tone && !reduced) {
      go.setValue(0);
      Animated.timing(go, { toValue: 1, duration: tone === 'good' ? 320 : 360, useNativeDriver: true }).start();
    }
  }, [go, reduced, tone]);
  return tone === 'soft'
    ? { transform: [{ translateX: go.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [0, -6, 4, 0] }) }] }
    : { transform: [{ scale: go.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.035, 1] }) }] };
}

/** A tappable answer or setting. `tone` marks quiz results: 'good', or 'soft' for a gentle miss. */
export function QuizOption({ label, detail, letter, selected, tone, disabled, onPress }) {
  const good = tone === 'good';
  const soft = tone === 'soft';
  const result = useResult(tone);
  return (
    <Animated.View style={result}>
    <Press
      accessibilityRole="button"
      accessibilityLabel={`${label}${good ? ', correct answer' : soft ? ', your answer' : ''}`}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      depth={0.975}
      style={[styles.option, selected && styles.selected, good && styles.good, soft && styles.soft]}>
      {letter ? (
        <View style={[styles.letter, good && styles.letterGood, soft && styles.letterSoft]}>
          <T variant="button" color={good ? colors.white : colors.navy}>{letter}</T>
        </View>
      ) : null}
      <View style={styles.flex}>
        <T style={styles.text}>{label}</T>
        {detail ? <T variant="small" color={colors.textSecondary}>{detail}</T> : null}
      </View>
      {good || (selected && !tone) ? (
        <FadeIn from="small">
          <Icon name="check" size={20} color={good ? colors.successText : colors.primary} />
        </FadeIn>
      ) : null}
    </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  option: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  text: { fontFamily: fonts.bold },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  good: { borderColor: colors.success, backgroundColor: colors.successSoft },
  soft: { borderColor: colors.amber, backgroundColor: colors.amberSoft },
  letter: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  letterGood: { backgroundColor: colors.successText },
  letterSoft: { backgroundColor: colors.white },
});
