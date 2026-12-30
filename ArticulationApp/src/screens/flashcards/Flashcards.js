import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { FadeIn } from '../../components/FadeIn';
import { ListenButton } from '../../components/AudioPlayer';
import { EmptyState } from '../../components/FeedbackCard';
import { IconButton, PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { StressWord } from '../../components/StressWord';
import { T } from '../../components/Text';
import { useProgress } from '../../context/ProgressContext';
import { useLayout } from '../../hooks/useLayout';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { stopSpeaking } from '../../services/speechService';
import { getWord, nativeMeaning } from '../../services/wordService';
import { colors, radius, shadows, spacing } from '../../theme';
import { dueIds } from '../../utils/learning';

/** Reviews that are due, then words marked for practice, then today's; everything learned if none of those. */
const deckFor = s => {
  const deck = [...new Set([...dueIds(s.cards, s.today), ...s.needs, ...s.daily])];
  return deck.length ? deck : Object.keys(s.cards);
};

export function Flashcards({ navigation }) {
  const { state, dispatch } = useProgress();
  const reduced = useReducedMotion();
  const { sideways, small } = useLayout();
  const [deck, setDeck] = useState(() => deckFor(state));
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [marks, setMarks] = useState({});
  const [finished, setFinished] = useState(false);
  const turn = useRef(new Animated.Value(1)).current;
  useEffect(() => stopSpeaking, []);

  const word = getWord(deck[i]);
  const known = Object.values(marks).filter(Boolean).length;
  const again = deck.filter(id => marks[id] === false);

  if (!word) {
    return (
      <Screen still>
        <EmptyState title="No cards yet" detail="Learn a word first and it will become a flashcard." action="Back" onPress={() => navigation.goBack()} />
      </Screen>
    );
  }
  if (finished) {
    return (
      <Screen
        still
        footer={
          <>
            {again.length ? (
              <PrimaryButton
                label={`Practise ${again.length} again`}
                onPress={() => {
                  setDeck(again);
                  setI(0);
                  setMarks({});
                  setFinished(false);
                }}
              />
            ) : null}
            <PrimaryButton kind={again.length ? 'quiet' : 'primary'} label="Done" onPress={() => navigation.goBack()} />
          </>
        }>
        <EmptyState
          mood={again.length ? 'encouraging' : 'celebrating'}
          title={`${known} known, ${again.length} to practise`}
          detail={again.length ? 'The ones to practise will come back tomorrow too. Forgetting is part of learning.' : 'You knew every card you marked. Wonderful!'}
        />
      </Screen>
    );
  }

  const flip = () => {
    if (reduced) {
      setOpen(!open);
      return;
    }
    Animated.timing(turn, { toValue: 0, duration: 110, useNativeDriver: true }).start(() => {
      setOpen(!open);
      Animated.timing(turn, { toValue: 1, duration: 140, useNativeDriver: true }).start();
    });
  };
  const go = to => {
    stopSpeaking();
    setOpen(false);
    if (to >= deck.length) {
      setFinished(true);
    } else {
      setI(Math.max(0, to));
    }
  };
  const mark = remembered => {
    // Changing an answer on the same card must not count as another review.
    if (marks[word.id] !== remembered) {
      dispatch(remembered && !state.cards[word.id] ? { type: 'learn', id: word.id } : { type: 'review', id: word.id, remembered });
      setMarks({ ...marks, [word.id]: remembered });
    }
    go(i + 1);
  };
  const native = nativeMeaning(word.id, state.prefs.language);

  return (
    <Screen
      still
      footer={
        <View style={styles.row}>
          <PrimaryButton kind="quiet" style={styles.flex} label="Need practice" onPress={() => mark(false)} />
          <PrimaryButton style={styles.flex} label="Known" onPress={() => mark(true)} />
        </View>
      }>
      <ProgressBar value={i} total={deck.length} />
      <FadeIn key={word.id} from="right" style={styles.grow}>
      <Animated.View style={[styles.grow, { transform: [{ perspective: 900 }, { scaleX: turn }] }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={open ? `${word.id}. ${word.meaning}` : `${word.id}. Tap to see the meaning`}
          onPress={flip}
          key={String(open)}
          style={[styles.card, { minHeight: sideways ? 170 : small ? 240 : 320 }, open && styles.back]}>
          <StressWord center word={word} size={open ? 32 : 46} />
          <T variant="secondary">/{word.ipa}/</T>
          {open ? (
            <>
              <T variant="subheading" center>{word.meaning}</T>
              {native ? <T variant="subheading" center color={colors.navy}>{native}</T> : null}
              <T center>“{word.example}”</T>
            </>
          ) : (
            <T variant="secondary" center>Tap to see the meaning</T>
          )}
        </Pressable>
      </Animated.View>
      </FadeIn>
      <View style={styles.controls}>
        <IconButton icon="left" label="Previous card" disabled={i === 0} onPress={() => go(i - 1)} />
        <T variant="secondary" center style={styles.count}>{i + 1} of {deck.length}</T>
        <ListenButton text={open ? `${word.id}. ${word.example}` : word.id} size={60} />
        <T variant="secondary" center style={styles.count}>
          {marks[word.id] === undefined ? '' : marks[word.id] ? 'Known' : 'Practising'}
        </T>
        <IconButton icon="right" label="Next card" onPress={() => go(i + 1)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', gap: spacing.md },
  card: {
    flexGrow: 1,
    maxHeight: 560, // On a tablet it should still look like a card.
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    ...shadows.soft,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  back: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { flex: 1 },
});
