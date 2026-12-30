import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../theme';
import { Card, IconTile } from '../LearningCard';
import { T } from '../Text';
import { WeekDots } from './WeekDots';

/** The streak and the last seven days. A gap is described as a fresh start, never as a loss. */
export const StreakCard = ({ days, activity, today, children }) => (
  <Card>
    <View style={styles.row}>
      <IconTile icon="flame" size={44} />
      <View style={styles.flex}>
        <T variant="subheading">{days ? `${days}-day streak` : 'Ready for a fresh start'}</T>
        <T variant="small" color={colors.textSecondary}>{days ? 'Lovely consistency' : 'One word today begins a new streak'}</T>
      </View>
    </View>
    <WeekDots activity={activity} today={today} />
    {children}
  </Card>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
