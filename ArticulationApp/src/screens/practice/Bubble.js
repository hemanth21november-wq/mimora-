import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ListenButton } from '../../components/AudioPlayer';
import { T } from '../../components/Text';
import { colors, radius, shadows, spacing } from '../../theme';

export const Bubble = ({ who, text, mine }) => (
  <View style={[styles.bubble, mine && styles.mine]}>
    <View style={styles.flex}>
      <T variant="small" color={mine ? colors.text : undefined}>{who}</T>
      <T color={mine ? colors.text : undefined}>{text}</T>
    </View>
    {mine ? null : <ListenButton text={text} size={44} />}
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginRight: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.white,
    ...shadows.soft,
  },
  mine: {
    marginRight: 0,
    marginLeft: spacing.xl,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: 4,
    backgroundColor: colors.primarySoft,
    ...shadows.none,
  },
});
