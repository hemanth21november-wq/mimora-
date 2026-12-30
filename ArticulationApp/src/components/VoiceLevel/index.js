import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme';
import { LEVELS } from '../../utils/levels';

const HEIGHT = 52;

/** Live bars drawn from the microphone's actual level. */
export function VoiceLevel({ levels }) {
  const bars = [...Array(Math.max(0, LEVELS - levels.length)).fill(0), ...levels];
  return (
    <View style={styles.row} accessible accessibilityLabel="Recording your voice">
      {bars.map((l, i) => (
        <View key={i} style={[styles.bar, { height: 5 + l * (HEIGHT - 5) }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  bar: { width: 5, borderRadius: 3, backgroundColor: colors.primary },
});
