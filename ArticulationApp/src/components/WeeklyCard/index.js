import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../theme';
import { Icon } from '../Icon';
import { Card, IconTile } from '../LearningCard';
import { Press } from '../Press';
import { ProgressBar } from '../ProgressBar';
import { T } from '../Text';

/** This week's challenge. Each task opens the exercise that fills it. */
export function WeeklyCard({ challenge, onOpen }) {
  const { title, tasks, done, daysLeft } = challenge;
  return (
    <Card>
      <View>
        <T variant="secondary">This week's challenge</T>
        <T variant="heading">{title}</T>
        <T variant="secondary" color={done ? colors.primary : undefined}>
          {done ? 'Complete! A new one starts on Monday.' : daysLeft === 1 ? 'Last day. Every bit counts.' : `${daysLeft} days left`}
        </T>
      </View>
      {tasks.map(t => (
        <Press
          key={t.kind}
          accessibilityRole="button"
          accessibilityLabel={`${t.label}. ${t.have} of ${t.need} done`}
          onPress={() => onOpen(t.screen)}
          style={styles.task}>
          <IconTile icon={t.done ? 'check' : t.icon} size={40} />
          <View style={styles.flex}>
            <View style={styles.line}>
              <T style={styles.flex}>{t.label}</T>
              <T variant="secondary">{t.have} of {t.need}</T>
            </View>
            <ProgressBar value={t.have} total={t.need} height={8} label={t.label} />
          </View>
          <Icon name="right" size={16} color={colors.textSecondary} />
        </Press>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  task: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
});
