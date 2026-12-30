import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PlayTake } from '../../components/AudioPlayer';
import { FeedbackCard, MicProblem, Notice } from '../../components/FeedbackCard';
import { Segments } from '../../components/Inputs';
import { Card } from '../../components/LearningCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { RecordingButton } from '../../components/RecordingButton';
import { voxy, VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { StressWord } from '../../components/StressWord';
import { T } from '../../components/Text';
import { VoiceLevel } from '../../components/VoiceLevel';
import { useProgress } from '../../context/ProgressContext';
import { readRecording, useRecorder } from '../../hooks/useRecorder';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { checkSounds, soundsReady } from '../../services/aiService';
import { say, stopSpeaking } from '../../services/speechService';
import { getWords } from '../../services/wordService';
import { colors, fonts, spacing } from '../../theme';
import { sentencesOfDay } from '../../utils/daily';
import { soundFeedback } from '../../utils/soundFeedback';
import { compareSpeech, sentenceFeedback } from '../../utils/speechFeedback';

const MODES = [
  { id: 'check', label: 'My words' },
  { id: 'sounds', label: 'My sounds' },
  { id: 'hear', label: 'Hear myself' },
];
const MAX_SECONDS = 20;
const SILENCE_MS = 4000;

/** `text` practises any words, `id` one Mimora word, `set: 'words'` practises today's words, otherwise the day's sentences. */
const itemsFor = (params, state) => {
  if (params?.text) {
    return [{ text: params.text, tip: 'Listen first, then copy the rhythm.' }];
  }
  const ids = params?.id ? [params.id] : params?.set === 'words' ? state.daily : [];
  const words = getWords(ids);
  return words.length
    ? words.map(word => ({ word, text: word.example, tip: `Stress “${word.syllables[word.stress]}” in ${word.id}: a little longer and louder.` }))
    : sentencesOfDay(state.today);
};

export function Articulation({ route, navigation }) {
  const { state, dispatch } = useProgress();
  const [items] = useState(() => itemsFor(route.params, state));
  const [i, setI] = useState(0);
  const [mode, setMode] = useState('check');
  const [sounds, setSounds] = useState({ phase: 'idle' });
  const turn = useRef(0);
  const { word, tip } = items[i];
  // Stress is clearest in one word, so sounds are checked on the word itself, not its example.
  const text = word && mode === 'sounds' ? word.id : items[i].text;
  const last = i === items.length - 1;

  const logPractice = () => dispatch({ type: 'finish', exercise: 'articulation' });
  const speech = useSpeechToText({ silenceMs: SILENCE_MS, onDone: logPractice });
  const checkTake = async () => {
    const mine = (turn.current += 1);
    const show = next => mine === turn.current && setSounds(next);
    show({ phase: 'checking' });
    try {
      if (!(await soundsReady())) {
        show({ phase: 'off' });
        return;
      }
      show({ phase: 'done', feedback: soundFeedback(await checkSounds(text, await readRecording()), word) });
    } catch (e) {
      show({ phase: e?.response?.status === 422 ? 'unknown' : 'failed' });
    }
  };
  const recorder = useRecorder({
    maxSeconds: MAX_SECONDS,
    onRecorded: () => {
      logPractice();
      if (mode === 'sounds') {
        checkTake();
      }
    },
  });
  useEffect(
    () => () => {
      turn.current += 1;
    },
    [],
  );
  useEffect(() => stopSpeaking, []);

  const check = mode === 'check';
  const mic = check ? speech : recorder;
  const active = mic.phase === 'listening' || mic.phase === 'recording';
  const busy = ['starting', 'finishing', 'stopping'].includes(mic.phase) || sounds.phase === 'checking';
  const recorded = recorder.phase === 'recorded' || recorder.phase === 'playing';
  const attempted = check ? speech.phase === 'done' : recorded;
  const result = check && speech.phase === 'done' ? compareSpeech(text, speech.transcript) : undefined;
  const feedback = result && sentenceFeedback(result);

  const reset = () => {
    turn.current += 1;
    setSounds({ phase: 'idle' });
    speech.clear();
    recorder.clear();
  };
  const again = () => {
    setSounds({ phase: 'idle' });
    mic.start();
  };
  const listen = async slow => {
    await recorder.stopPlaying();
    say(text, slow);
  };
  const next = () => {
    if (last) {
      if (attempted) {
        voxy.react('lessonCompleted');
      }
      navigation.goBack();
    } else {
      reset();
      stopSpeaking();
      setI(i + 1);
    }
  };

  return (
    <Screen
      followEnd={attempted}
      footer={
        <PrimaryButton
          kind={attempted ? 'primary' : 'quiet'}
          disabled={active || busy}
          label={last ? 'Finish' : attempted ? 'Next' : 'Skip this one'}
          onPress={next}
        />
      }>
      {items.length > 1 ? <ProgressBar value={i} total={items.length} label="Sentences" /> : null}
      <Segments
        options={MODES}
        value={mode}
        onChange={m => {
          if (!active && !busy) {
            reset();
            setMode(m);
          }
        }}
      />
      <VoxySays mood={attempted ? (feedback?.tone === 'gentle' ? 'encouraging' : 'happy') : 'listening'}>
        {active ? "I'm listening. Take your time." : attempted ? 'Thank you! Say it as many times as you like.' : 'Listen first, then say it your way.'}
      </VoxySays>
      <Card key={i} tone="tint" style={styles.sentence}>
        {word ? <StressWord center word={word} size={36} /> : null}
        {word?.id === text ? null : <T variant={word ? 'subheading' : 'heading'} center>{text}</T>}
        <T variant="secondary" center>{tip}</T>
        {active ? null : (
          <View style={styles.pair}>
            <PrimaryButton kind="quiet" icon="sound" style={styles.flex} label="Listen" disabled={busy} onPress={() => listen(false)} />
            <PrimaryButton kind="quiet" style={styles.flex} label="Slowly" disabled={busy} onPress={() => listen(true)} />
          </View>
        )}
      </Card>

      <RecordingButton
        active={active}
        busy={busy}
        label={active ? 'Tap to stop' : sounds.phase === 'checking' ? 'Checking your sounds…' : busy ? 'One moment…' : attempted ? 'Try again' : check ? 'Tap and speak' : 'Tap to record'}
        onPress={active ? mic.stop : again}
      />
      {active ? <VoiceLevel levels={mic.levels} /> : null}
      {active && check && speech.transcript ? <T center>{speech.transcript}</T> : null}

      {feedback ? (
        <>
          <Card>
            <T variant="secondary">What was expected</T>
            <Text style={styles.compare} accessibilityLabel={text}>
              {result.words.map((w, n) => (
                <Text key={n} style={w.heard ? styles.heard : styles.missed}>
                  {w.word === 'i' ? 'I' : w.word}{n < result.words.length - 1 ? ' ' : ''}
                </Text>
              ))}
            </Text>
            <T variant="secondary">What your phone heard</T>
            <T variant="subheading">{speech.transcript}</T>
          </Card>
          <FeedbackCard tone={feedback.tone} title={feedback.title}>
            <T>{feedback.detail}</T>
          </FeedbackCard>
        </>
      ) : null}
      {mode === 'sounds' ? <SoundsResult sounds={sounds} recorder={recorder} /> : null}
      {mode === 'hear' && recorded ? (
        <Card>
          <T variant="subheading">Compare the two</T>
          <T>Play yours, then tap Listen. Do the pauses and the stressed words land in the same places?</T>
          <PlayTake recorder={recorder} />
        </Card>
      ) : null}
      <MicProblem problem={mic.problem} />

      <T variant="small">
        {mode === 'sounds'
          ? 'Your recording is checked on your own computer and then deleted. It looks for sounds that change a word, not your accent, and it can be wrong.'
          : check
          ? "This checks which words your phone's speech service recognised. It does not measure your accent. The service may process audio online."
          : 'Recordings stay on this phone and are deleted when you leave this screen.'}
      </T>
    </Screen>
  );
}

const PROBLEMS = {
  off: "Checking sounds needs Mimora's helper on your computer. Start it, connect the USB cable and try again. You can still play your recording.",
  unknown: "I don't know how that word should sound yet. You can still play your recording and compare.",
  failed: "I couldn't check that recording. Please try again.",
};

function SoundsResult({ sounds, recorder }) {
  const { phase, feedback } = sounds;
  if (PROBLEMS[phase]) {
    return (
      <>
        <Notice tone="blue">{PROBLEMS[phase]}</Notice>
        <PlayTake recorder={recorder} />
      </>
    );
  }
  if (phase !== 'done') {
    return null;
  }
  return (
    <>
      <FeedbackCard tone={feedback.tone} title={feedback.title}>
        {feedback.words.length > 1 ? (
          <Text style={styles.compare}>
            {feedback.words.map((w, n) => (
              <Text key={n} style={w.ok ? styles.heard : styles.missed}>
                {w.word === 'i' ? 'I' : w.word}{n < feedback.words.length - 1 ? ' ' : ''}
              </Text>
            ))}
          </Text>
        ) : null}
        {[...feedback.tips, feedback.stressTip].filter(Boolean).map(x => <T key={x}>{x}</T>)}
      </FeedbackCard>
      <PlayTake recorder={recorder} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pair: { flexDirection: 'row', gap: spacing.md },
  sentence: { paddingVertical: spacing.xl },
  compare: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 28 },
  heard: { color: colors.successText },
  missed: { color: colors.amberText, textDecorationLine: 'underline' },
});
