import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { T } from '../Text';

const KINDS = {
  primary: { label: colors.white },
  secondary: { label: colors.navy },
  quiet: { label: colors.primary },
  danger: { label: colors.errorText },
};

/** `primary` is the one main action on a screen; `secondary` is tinted; `quiet` and `danger` are outlined. */
export function PrimaryButton({ label, onPress, kind = 'primary', icon, disabled, loading, style }) {
  const off = disabled || loading;
  const color = disabled ? colors.textSecondary : KINDS[kind].label;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={style}>
      {/* Keyed so it remounts: Android can keep an old background when only the style changes. */}
      <View key={disabled ? 'off' : kind} style={[styles.face, disabled ? styles.disabled : styles[kind]]}>
        {loading ? (
          <ActivityIndicator color={color} />
        ) : (
          <>
            {icon ? <Icon name={icon} size={20} color={color} /> : null}
            <T variant="button" center color={color} style={styles.label}>{label}</T>
          </>
        )}
      </View>
    </Press>
  );
}

export const IconButton = ({ icon, label, onPress, color = colors.primary, tint = colors.primarySoft, size = 48, disabled }) => (
  <Press
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: !!disabled }}
    disabled={disabled}
    onPress={onPress}
    depth={0.88}
    style={[
      styles.icon,
      { width: size, height: size, borderRadius: size / 2, backgroundColor: tint },
      disabled && styles.faded,
    ]}>
    <Icon name={icon} color={color} size={size * 0.46} />
  </Press>
);

export const TextLink = ({ label, onPress, color = colors.primary }) => (
  <Press accessibilityRole="button" onPress={onPress} style={styles.link}>
    <T variant="button" center color={color}>{label}</T>
  </Press>
);

const styles = StyleSheet.create({
  face: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.primarySoft },
  quiet: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border },
  danger: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border },
  disabled: { backgroundColor: colors.disabled },
  label: { flexShrink: 1 },
  icon: { alignItems: 'center', justifyContent: 'center' },
  faded: { opacity: 0.4 },
  link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.sm },
});
