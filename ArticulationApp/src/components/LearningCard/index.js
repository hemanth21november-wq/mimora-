import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { T } from '../Text';

/** The plain surface other cards build on. `tone="tint"` gives it a soft blue wash. */
export const Card = ({ children, style, tone }) => <View style={[styles.card, tone && styles[tone], style]}>{children}</View>;

export const IconTile = ({ icon, size = 48 }) => (
  <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.28 }]}>
    <Icon name={icon} color={colors.primary} size={size * 0.48} />
  </View>
);

/** A tappable activity: icon, title and one line of detail. */
export const LearningCard = ({ icon, title, detail, onPress, disabled }) => (
  <Press
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${detail}`}
    accessibilityState={{ disabled: !!disabled }}
    disabled={disabled}
    onPress={onPress}
    style={[styles.card, styles.row, disabled && styles.faded]}>
    <IconTile icon={icon} />
    <View style={styles.flex}>
      <T variant="subheading">{title}</T>
      <T variant="secondary">{detail}</T>
    </View>
    <Icon name="right" size={18} color={colors.textSecondary} />
  </Press>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { padding: spacing.lg, gap: spacing.md, borderRadius: radius.lg, backgroundColor: colors.white, ...shadows.soft },
  tint: { backgroundColor: colors.primarySoft, ...shadows.none },
  row: { flexGrow: 1, flexDirection: 'row', alignItems: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  faded: { opacity: 0.5 },
});
