import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { T } from '../Text';

/** A titled row of words, such as synonyms. */
export const Related = ({ title, items, tone }) => (
  <View style={styles.related}>
    <T variant="secondary">{title}</T>
    <View style={styles.chips}>
      {items.length ? (
        items.map(x => (
          <View key={x} style={[styles.chip, { backgroundColor: tone }]}>
            <T variant="button" color={colors.text}>{x}</T>
          </View>
        ))
      ) : (
        <T>No common opposite</T>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  related: { gap: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.sm },
});
