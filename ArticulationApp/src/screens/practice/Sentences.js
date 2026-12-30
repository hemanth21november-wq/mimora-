import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, FeedbackCard } from '../../components/FeedbackCard';
import { FadeIn } from '../../components/FadeIn';
import { Press } from '../../components/Press';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { StressWord } from '../../components/StressWord';
import { T } from '../../components/Text';
import { voxy } from '../../components/VoxyMascot';
import { MESSAGES } from '../../constants/messages';
import { useProgress } from '../../context/ProgressContext';
import { usePool } from '../../hooks/usePool';
import { colors, radius, spacing } from '../../theme';
import { shuffle } from '../../utils/learning';

const COUNT = 3;

const Tile = ({ text, onPress, disabled }) => (
  <FadeIn from="small">
    <Press accessibilityRole="button" disabled={disabled} onPress={onPress} style={styles.tile}>
      <T variant="button" color={colors.text}>{text}</T>
    </Press>
  </FadeIn>
);

export function Sentences({ navigation }) {
  const { dispatch } = useProgress();
  const pool = usePool(COUNT);
  const [items] = useState(() =>
    shuffle(pool)
      .slice(0, COUNT)
      .map(word => ({ word, tiles: shuffle(word.example.split(' ').map((text, key) => ({ key, text }))) })),
  );
  useEffect(() => voxy.react('lessonStarted'), []);
  const [i, setI] = useState(0);
  const [placed, setPlaced] = useState([]);
  const [result, setResult] = useState();
  const item = items[i];
  if (!item) {
    return (
      <Screen still>
        <EmptyState
          mood="celebrating"
          title={`${COUNT} sentences built!`}
          detail="Try saying each one aloud, stressing the word you practised."
          action="Done"
          onPress={() => navigation.goBack()}
        />
      </Screen>
    );
  }
  const move = next => {
    voxy.settle();
    setResult(undefined);
    setPlaced(next);
  };
  const next = () => {
    move([]);
    setI(i + 1);
    if (i === items.length - 1) {
      dispatch({ type: 'finish', exercise: 'sentence' });
      voxy.react('lessonCompleted');
    }
  };
  const check = () => {
    const right = placed.map(t => t.text).join(' ') === item.word.example;
    voxy.react(right ? 'answerCorrect' : 'answerWrong');
    setResult(right);
  };
  const free = item.tiles.filter(t => !placed.includes(t));
  return (
    <Screen
      key={i}
      footer={
        result ? (
          <PrimaryButton label="Next" onPress={next} />
        ) : (
          <PrimaryButton label="Check" disabled={free.length > 0} onPress={check} />
        )
      }>
      <ProgressBar value={i} total={items.length} />
      <T variant="secondary">Put the words in order. Tap a placed word to take it back.</T>
      <StressWord word={item.word} size={32} />
      <T variant="secondary">{item.word.meaning}</T>
      <View style={[styles.tray, result === true && styles.good, result === false && styles.gentle]}>
        {placed.map(t => (
          <Tile key={t.key} text={t.text} disabled={result} onPress={() => move(placed.filter(x => x !== t))} />
        ))}
      </View>
      <View style={styles.tiles}>
        {free.map(t => (
          <Tile key={t.key} text={t.text} onPress={() => move([...placed, t])} />
        ))}
      </View>
      {result === undefined ? null : (
        <FeedbackCard tone={result ? 'good' : 'gentle'} title={result ? MESSAGES.correct : MESSAGES.incorrect}>
          {result ? null : <T>It should read: “{item.word.example}” Tap a word to move it.</T>}
        </FeedbackCard>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tray: {
    minHeight: 132,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  good: { borderColor: colors.success, backgroundColor: colors.successSoft },
  gentle: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.6 },
});
