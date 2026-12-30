import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { Icon } from '../Icon';
import { Press } from '../Press';
import { T } from '../Text';
import { ROBOTS, VoxyMascot } from '../VoxyMascot';

/** The robots side by side. The chosen one is awake; the others wait quietly. */
export const VoxyChoice = ({ value, onChange }) => (
  <View style={styles.row}>
    {ROBOTS.map(r => {
      const chosen = r.id === value;
      return (
        <View key={r.id} style={styles.flex}>
          <Press
            accessibilityRole="button"
            accessibilityLabel={r.name}
            accessibilityState={{ selected: chosen }}
            onPress={() => onChange(r.id)}
            style={[styles.card, chosen && styles.chosen]}>
            <VoxyMascot robot={r.id} full size={104} animated={chosen} expression={chosen ? 'welcome' : 'happy'} />
            <View style={styles.name}>
              {chosen ? <Icon name="check" size={16} color={colors.primary} /> : null}
              <T variant="button" color={chosen ? colors.primary : colors.textSecondary}>{r.name.split(' ')[0]}</T>
            </View>
          </Press>
        </View>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  card: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  chosen: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  name: { minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
