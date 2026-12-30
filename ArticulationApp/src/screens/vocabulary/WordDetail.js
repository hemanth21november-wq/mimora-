import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListenButton } from '../../components/AudioPlayer';
import { FeedbackCard } from '../../components/FeedbackCard';
import { Card } from '../../components/LearningCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { voxy, VoxySays } from '../../components/VoxyMascot';
import { Related } from '../../components/Related';
import { Screen } from '../../components/Screen';
import { StressWord } from '../../components/StressWord';
import { T } from '../../components/Text';
import { MESSAGES } from '../../constants/messages';
import { useProgress } from '../../context/ProgressContext';
import { LANGUAGES } from '../../data/translations';
import { say, stopSpeaking } from '../../services/speechService';
import { getWord, nativeMeaning } from '../../services/wordService';
import { colors, spacing } from '../../theme';

/** With `lesson`, moves through today's unlearned words one after another. */
export function WordDetail({ route, navigation }) {
  const { id, lesson } = route.params;
  const { state, dispatch } = useProgress();
  const word = getWord(id);
  const learned = !!state.cards[id];
  const native = nativeMeaning(id, state.prefs.language);
  const at = state.daily.indexOf(id);
  const rest = [...state.daily.slice(at + 1), ...state.daily.slice(0, Math.max(0, at))];
  const next = lesson ? rest.find(x => !state.cards[x]) : undefined;
  useEffect(() => stopSpeaking, [id]);
  useEffect(() => {
    if (lesson) {
      voxy.react('lessonStarted');
    }
  }, [lesson]);

  return (
    <Screen
      key={id}
      footer={
        learned ? (
          <>
            {lesson ? (
              <FeedbackCard tone="good" mascot={false} title="Lovely! Another word is yours." reward="1 word learned">
                <T>I'll bring it back tomorrow to help it stick.</T>
              </FeedbackCard>
            ) : null}
            <PrimaryButton
              label={next ? 'Next word' : 'Done'}
              onPress={() => (next ? navigation.setParams({ id: next }) : navigation.goBack())}
            />
          </>
        ) : (
          <PrimaryButton icon="check" label="Mark as Learned" onPress={() => dispatch({ type: 'learn', id })} />
        )
      }>
      {lesson ? <ProgressBar value={state.daily.filter(x => state.cards[x]).length} total={state.daily.length} label="Today's words" /> : null}
      {lesson ? <VoxySays mood={word.level > 1 ? 'thinking' : 'happy'} size={96}>{MESSAGES.newWord}</VoxySays> : null}
      <>
        <Card tone="tint" style={styles.hero}>
          <StressWord center word={word} size={44} />
          <T variant="secondary">/{word.ipa}/  ·  {word.pos}</T>
          <View style={styles.listen}>
            <ListenButton text={word.id} size={64} tint={colors.white} />
            <PrimaryButton kind="quiet" label="Slowly" onPress={() => say(word.id, true)} />
          </View>
        </Card>
        <Card>
          <T variant="secondary">Meaning</T>
          <T variant="subheading">{word.meaning}</T>
          {native ? (
            <>
              <T variant="secondary">In {LANGUAGES.find(l => l.id === state.prefs.language).label}</T>
              <T variant="subheading" color={colors.primary}>{native}</T>
            </>
          ) : null}
        </Card>
        <Card style={styles.example}>
          <View style={styles.flex}>
            <T variant="secondary">Example</T>
            <T variant="subheading">{word.example}</T>
          </View>
          <ListenButton text={word.example} />
        </Card>
        <Card>
          <Related title="Similar words" items={word.synonyms} tone={colors.primarySoft} />
          <Related title="Opposites" items={word.antonyms} tone={colors.disabled} />
        </Card>
        <PrimaryButton kind="secondary" icon="mic" label="Practise saying it" onPress={() => navigation.navigate('Articulation', { id })} />
      </>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: 'center', paddingVertical: spacing.xl },
  listen: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  example: { flexDirection: 'row', alignItems: 'center' },
});
