import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../theme';
import { lastDays, weekdayLetter } from '../../utils/dates';
import { Icon } from '../Icon';
import { FadeIn } from '../FadeIn';
import { T } from '../Text';

/** The last seven days. Days without practice are simply open, never marked as failures. */
export function WeekDots({ activity, today }) {
  const days = lastDays(today, 7);
  const active = days.filter(d => activity[d]).length;
  return (
    <View accessible accessibilityLabel={`You practised on ${active} of the last 7 days`} style={styles.row}>
      {days.map((d, n) => (
        <View key={d} style={styles.day}>
          <View style={[styles.dot, activity[d] && styles.on, d === today && styles.today]}>
            {activity[d] ? (
              <FadeIn from="small" delay={250 + n * 60}>
                <Icon name="check" size={18} color={colors.white} />
              </FadeIn>
            ) : null}
          </View>
          <T variant="small" color={d === today ? colors.primary : undefined}>{weekdayLetter(d)}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: spacing.xs },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.disabled },
  on: { backgroundColor: colors.primary },
  today: { borderWidth: 2, borderColor: colors.primary },
});
