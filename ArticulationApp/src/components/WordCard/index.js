import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { nativeMeaning } from '../../services/wordService';
import { colors, radius, shadows, spacing } from '../../theme';
import { ListenButton } from '../AudioPlayer';
import { Icon } from '../Icon';
import { T } from '../Text';

const DIFFICULTY = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };

export const WordCard = ({ word, language, learned, needs, onPress }) => {
  const native = nativeMeaning(word.id, language);
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${word.id}. ${word.meaning}${learned ? '. Learned' : ''}`}
        onPress={onPress}
        style={({ pressed }) => [styles.flex, pressed && styles.pressed]}>
        <View style={styles.title}>
          <T variant="heading" style={styles.word}>{word.id}</T>
          {learned ? (
            <View style={styles.badge}>
              <Icon name="check" size={13} color={colors.white} />
            </View>
          ) : null}
        </View>
        <T variant="small" color={colors.textSecondary}>/{word.ipa}/  ·  {needs ? 'Needs practice' : DIFFICULTY[word.level]}</T>
        <T>{word.meaning}</T>
        {native ? <T color={colors.primary}>{native}</T> : null}
      </Pressable>
      <ListenButton text={word.id} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.white, ...shadows.soft },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  word: { fontSize: 21, lineHeight: 28 },
  badge: { width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.success },
  pressed: { opacity: 0.6 },
});
