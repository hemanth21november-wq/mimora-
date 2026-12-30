import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MicProblem } from '../../components/FeedbackCard';
import { Card } from '../../components/LearningCard';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { QuizOption } from '../../components/QuizOption';
import { RecordingButton } from '../../components/RecordingButton';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { VoiceLevel } from '../../components/VoiceLevel';
import { VoxySays } from '../../components/VoxyMascot';
import { LEVELS, PLACEMENT, SPEAKING_TEST } from '../../data/content';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { spacing } from '../../theme';
import { testLevel } from '../../utils/learning';
import { compareSpeech, toWords } from '../../utils/speechFeedback';

const TOTAL = PLACEMENT.length + SPEAKING_TEST.length;
const SILENCE_MS = 5000;

/** How a spoken part went. It only looks at the words the phone recognised, never the accent. */
const judge = (task, heard) => {
  if (task.text) {
    const { words, missed, share } = compareSpeech(task.text, heard);
    return { passed: share >= task.pass, says: `I caught ${words.length - missed.length} of ${words.length} words.` };
  }
  const n = toWords(heard).length;
  return { passed: n >= task.pass, says: `You said ${n} ${n === 1 ? 'word' : 'words'} about yourself.` };
};

const Progress = ({ at }) => <ProgressBar value={at} total={TOTAL} label="Level test" />;

function SpeakingPart({ n, onNext, onSkip }) {
  const task = SPEAKING_TEST[n];
  const speech = useSpeechToText({ silenceMs: SILENCE_MS, keepGoing: true });
  const active = speech.phase === 'listening';
  const busy = ['starting', 'finishing'].includes(speech.phase);
  const result = speech.phase === 'done' ? judge(task, speech.transcript) : undefined;
  return (
    <Screen
      full
      followEnd={!!result}
      hero={
        <>
          <Progress at={PLACEMENT.length + n} />
          <VoxySays mood={active ? 'listening' : result ? 'happy' : 'encouraging'} size={120}>
            {active ? "I'm listening. Take your time." : result ? `Thank you! ${result.says}` : task.ask}
          </VoxySays>
        </>
      }
      footer={
        <>
          <PrimaryButton label={n === SPEAKING_TEST.length - 1 ? 'See my level' : 'Next'} disabled={!result} onPress={() => onNext(result.passed)} />
          <TextLink label="Skip the speaking part" onPress={onSkip} />
        </>
      }>
      <Card tone="tint">
        {task.text ? <T variant="heading" center>{task.text}</T> : task.points.map(p => <T key={p}>•  {p}</T>)}
      </Card>
      <RecordingButton
        active={active}
        busy={busy}
        label={active ? 'Tap to stop' : busy ? 'One moment…' : result ? 'Try again' : 'Tap and speak'}
        onPress={active ? speech.stop : speech.start}
      />
      {active ? <VoiceLevel levels={speech.levels} /> : null}
      {speech.transcript ? (
        <View>
          <T variant="secondary" center>What your phone heard</T>
          <T center>{speech.transcript}</T>
        </View>
      ) : null}
      <MicProblem problem={speech.problem} />
      <T variant="small" center>Your phone's speech service may process audio online. Mimora does not save your recording.</T>
    </Screen>
  );
}

/** Five words, two sentences to read and a short introduction. `onDone(level)` gets the level the learner accepted. */
export function LevelTest({ onDone, onBack, backLabel }) {
  const [at, setAt] = useState(0);
  const [words, setWords] = useState(0);
  const [spoken, setSpoken] = useState([]);
  const [finished, setFinished] = useState(false);

  if (finished) {
    const complete = spoken.length === SPEAKING_TEST.length;
    const passed = spoken.filter(Boolean).length;
    const level = testLevel(words, complete ? passed : undefined);
    const { label, detail } = LEVELS[level - 1];
    return (
      <Screen
        full
        hero={<VoxySays mood="celebrating" size={120}>{label} looks like a good place to start!</VoxySays>}
        footer={
          <>
            <PrimaryButton label={`Use ${label}`} onPress={() => onDone(level)} />
            <TextLink label={backLabel} onPress={onBack} />
          </>
        }>
        <Card>
          <T variant="heading">{label}</T>
          <T variant="secondary">{detail}</T>
          <Result label="Words" value={words} total={PLACEMENT.length} />
          {complete ? <Result label="Speaking" value={passed} total={SPEAKING_TEST.length} /> : <T variant="secondary">You skipped speaking, so this level is based on words only.</T>}
        </Card>
        <T variant="small" center>This is a quick guide, not an exam. You can change your level at any time in Settings.</T>
      </Screen>
    );
  }

  if (at >= PLACEMENT.length) {
    const n = at - PLACEMENT.length;
    return (
      <SpeakingPart
        key={n}
        n={n}
        onSkip={() => setFinished(true)}
        onNext={passed => {
          setSpoken([...spoken, passed]);
          if (n === SPEAKING_TEST.length - 1) {
            setFinished(true);
          } else {
            setAt(at + 1);
          }
        }}
      />
    );
  }

  const q = PLACEMENT[at];
  return (
    <Screen
      full
      hero={
        <>
          <Progress at={at} />
          <VoxySays mood="thinking" size={120}>What does “{q.word}” mean? A guess is fine!</VoxySays>
        </>
      }
      footer={<TextLink label={backLabel} onPress={onBack} />}>
      {q.options.map((o, n) => (
        <QuizOption
          key={o}
          label={o}
          onPress={() => {
            setWords(words + (n === q.answer ? 1 : 0));
            setAt(at + 1);
          }}
        />
      ))}
    </Screen>
  );
}

const Result = ({ label, value, total }) => (
  <View style={styles.result}>
    <View style={styles.line}>
      <T variant="subheading">{label}</T>
      <T variant="secondary">{value} of {total}</T>
    </View>
    <ProgressBar value={value} total={total} label={label} />
  </View>
);

const styles = StyleSheet.create({
  result: { gap: spacing.xs },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
