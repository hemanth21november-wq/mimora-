import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListenButton } from '../../components/AudioPlayer';
import { FeedbackCard } from '../../components/FeedbackCard';
import { Card } from '../../components/LearningCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { ProgressRing } from '../../components/ProgressCard';
import { QuizOption } from '../../components/QuizOption';
import { Voxy, voxy, VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { MESSAGES } from '../../constants/messages';
import { useProgress } from '../../context/ProgressContext';
import { usePool } from '../../hooks/usePool';
import { colors, spacing } from '../../theme';
import { buildQuiz } from '../../utils/quiz';

export function Quiz({ navigation }) {
  const { dispatch } = useProgress();
  const pool = usePool(10);
  const [round, setRound] = useState(() => buildQuiz(pool));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState();
  const [score, setScore] = useState(0);
  const q = round[i];
  useEffect(() => voxy.react('lessonStarted'), [round]);

  if (!q) {
    const share = Math.round((score / round.length) * 100);
    const high = share >= 80;
    return (
      <Screen
        contentStyle={styles.center}
        footer={
          <>
            <PrimaryButton
              label="Retry quiz"
              onPress={() => {
                setRound(buildQuiz(pool));
                setI(0);
                setScore(0);
              }}
            />
            <PrimaryButton kind="quiet" label="Done" onPress={() => navigation.goBack()} />
          </>
        }>
        <Voxy mood={high ? 'celebrating' : 'encouraging'} size={220} />
        <T variant="display" center>{score} of {round.length}</T>
        <ProgressRing value={share} total={100} size={120} width={12} label="Score">
          <T variant="heading">{share}%</T>
          <T variant="small" color={colors.textSecondary}>correct</T>
        </ProgressRing>
        <T variant="subheading" center>
          {high ? 'What a round! Notice how far you have come.' : 'You kept going to the end, and that is what builds a language.'}
        </T>
        {high ? null : <T variant="secondary" center>The words you missed will come back in your flashcards.</T>}
      </Screen>
    );
  }

  const answered = picked !== undefined;
  const right = picked === q.answer;
  const pick = n => {
    setPicked(n);
    const correct = n === q.answer;
    if (correct) {
      setScore(score + 1);
    }
    voxy.react(correct ? 'answerCorrect' : 'answerWrong');
    dispatch({ type: 'quizAnswer', id: q.word.id, correct });
  };
  const next = () => {
    voxy.settle();
    if (i === round.length - 1) {
      dispatch({ type: 'finish', exercise: 'quiz' });
      voxy.react('lessonCompleted');
    }
    setPicked(undefined);
    setI(i + 1);
  };

  return (
    <Screen
      key={i}
      followEnd={answered}
      footer={<PrimaryButton label={i === round.length - 1 ? 'See my result' : 'Next question'} disabled={!answered} onPress={next} />}>
      <ProgressBar value={i + (answered ? 1 : 0)} total={round.length} label="Quiz progress" />
      <T variant="secondary">Question {i + 1} of {round.length}</T>
      <VoxySays mood={!answered ? 'thinking' : right ? 'happy' : 'incorrect'} size={96}>{q.prompt}</VoxySays>
      {q.detail ? (
        <Card tone="tint">
          <T variant="subheading">{q.detail}</T>
        </Card>
      ) : null}
      {q.options.map((o, n) => (
        <QuizOption
          key={o}
          label={o}
          letter={'ABCD'[n]}
          disabled={answered}
          tone={!answered ? undefined : n === q.answer ? 'good' : n === picked ? 'soft' : undefined}
          onPress={() => pick(n)}
        />
      ))}
      {answered ? (
        <FeedbackCard mascot={false} tone={right ? 'good' : 'gentle'} title={right ? MESSAGES.correct : MESSAGES.incorrect} reward={right ? '+1 point' : undefined}>
          {right ? null : <T>The answer is “{q.options[q.answer]}”.</T>}
          <View style={styles.explain}>
            <T style={styles.flex}>{q.explanation}</T>
            <ListenButton text={q.word.id} size={44} tint={colors.white} />
          </View>
        </FeedbackCard>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  explain: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
