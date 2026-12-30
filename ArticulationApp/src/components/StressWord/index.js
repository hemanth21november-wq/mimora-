import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLayout } from '../../hooks/useLayout';
import { colors, fonts } from '../../theme';

/** Shows a word as it is spoken: the stressed syllable is heavier and sits on a thick mint bar. */
export function StressWord({ word, size = 36, center }) {
  const { width } = useLayout();
  // Long words shrink so that they always stay on one line, inside a card on this screen.
  const letters = Math.max(1, word.id.length);
  const fit = Math.min(size, (size * 11) / Math.max(11, letters), (width - 100) / (letters * 0.6));
  return (
    <View
      accessible
      accessibilityLabel={`${word.id}. Stress the syllable ${word.syllables[word.stress]}`}
      style={[styles.row, center && styles.center]}>
      {word.syllables.map((s, i) => {
        const on = i === word.stress;
        return (
          <View key={i}>
            <Text allowFontScaling={false} style={[styles.text, { fontSize: fit, lineHeight: fit * 1.3 }, on && styles.on]}>
              {s}
            </Text>
            <View style={[styles.bar, on && styles.barOn]} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 3 },
  center: { justifyContent: 'center' },
  text: { fontFamily: fonts.regular, color: colors.text },
  on: { fontFamily: fonts.extraBold },
  bar: { height: 3, borderRadius: 3, backgroundColor: colors.border },
  barOn: { height: 7, backgroundColor: colors.primary },
});
