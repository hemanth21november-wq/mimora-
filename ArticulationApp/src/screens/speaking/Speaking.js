import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { ListenButton, PlayTake } from '../../components/AudioPlayer';
import { FeedbackCard, MicProblem, Notice } from '../../components/FeedbackCard';
import { Icon } from '../../components/Icon';
import { Segments } from '../../components/Inputs';
import { Card } from '../../components/LearningCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { RecordingButton } from '../../components/RecordingButton';
import { voxy, VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { VoiceLevel } from '../../components/VoiceLevel';
import { useProgress } from '../../context/ProgressContext';
import { TOPICS } from '../../data/content';
import { useCountdown } from '../../hooks/useCountdown';
import { useRecorder } from '../../hooks/useRecorder';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { getTalkFeedback, hasAi } from '../../services/aiService';
import { colors, spacing } from '../../theme';
import { topicOfDay } from '../../utils/daily';

const PREP_SECONDS = 30;
const TALK_SECONDS = 60;
const MIN_SECONDS = 5;
const MODES = [
  { id: 'text', label: 'Speech to text' },
  { id: 'hear', label: 'Record my voice' },
];
const KINDS = [
  { id: 'today', label: 'Today' },
  { id: 'interview', label: 'Interview' },
  { id: 'conversation', label: 'Daily chat' },
];
const topicsFor = (kind, today) => {
  if (kind !== 'today') {
    return TOPICS.filter(t => t.kind === kind);
  }
  const at = topicOfDay(today);
  return [...TOPICS.slice(at), ...TOPICS.slice(0, at)];
};
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Steps: choose a topic and mode, prepare, talk, then review. */
export function Speaking({ route, navigation }) {
  const { state, dispatch } = useProgress();
  const [kind, setKind] = useState(route.params?.kind ?? 'today');
  const [turn, setTurn] = useState(0);
  const [mode, setMode] = useState('text');
  const [step, setStep] = useState('choose');
  const [spoken, setSpoken] = useState(0);
  const [feedback, setFeedback] = useState();
  const [tooShort, setTooShort] = useState(false);
  const topics = topicsFor(kind, state.today);
  const topic = topics[turn % topics.length];
  const text = mode === 'text';

  const speech = useSpeechToText({ silenceMs: TALK_SECONDS * 1000, keepGoing: true });
  // A little longer than the talk, so the timer always ends the recording.
  const recorder = useRecorder({ maxSeconds: TALK_SECONDS + 5 });
  const mic = text ? speech : recorder;
  const live = mic.phase === 'listening' || mic.phase === 'recording';
  const settling = ['finishing', 'stopping', 'starting'].includes(mic.phase);
  const recorded = recorder.phase === 'recorded' || recorder.phase === 'playing';

  const finishTalk = seconds => {
    prep.stop();
    talk.stop();
    mic.stop();
    if (seconds < MIN_SECONDS) {
      setTooShort(true);
      setStep('choose');
      return;
    }
    setSpoken(seconds);
    setStep('review');
    dispatch({ type: 'finish', exercise: 'speaking' });
    voxy.react('lessonCompleted');
  };
  const beginTalk = async () => {
    prep.stop();
    setFeedback(undefined);
    setTooShort(false);
    setStep('talk');
    const ok = await mic.start();
    if (ok) {
      talk.start(TALK_SECONDS);
    } else {
      setStep('choose'); // The reason is shown there.
    }
  };
  const prep = useCountdown(beginTalk);
  const talk = useCountdown(() => finishTalk(TALK_SECONDS));
  const prepare = () => {
    speech.clear();
    recorder.clear();
    setStep('prepare');
    prep.start(PREP_SECONDS);
  };
  const stopNow = () => finishTalk(TALK_SECONDS - talk.left);

  // Leaving the app ends the talk, so time away is never counted as speaking.
  const leave = useRef();
  leave.current = () => {
    if (step === 'talk' && talk.running) {
      stopNow();
    } else if (step === 'prepare') {
      prep.stop();
      setStep('choose');
    }
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => s === 'background' && leave.current());
    return () => sub.remove();
  }, []);

  // The recogniser can give up early, for example when the connection drops.
  const lost = step === 'talk' && talk.running && text && ['idle', 'done'].includes(speech.phase);
  useEffect(() => {
    if (lost) {
      leave.current();
    }
  }, [lost]);

  const heard = speech.phase === 'done' ? speech.transcript : '';
  const dailyWords = state.daily.join(' ');
  useEffect(() => {
    if (step !== 'review' || !heard) {
      return;
    }
    let alive = true;
    getTalkFeedback({ topic: topic.title, transcript: heard, seconds: spoken, dailyWords: dailyWords.split(' ') }).then(
      f => alive && setFeedback(f),
    );
    return () => {
      alive = false;
    };
  }, [dailyWords, heard, spoken, step, topic.title]);

  const topicCard = (
    <Card tone="tint">
      <View style={styles.topic}>
        <Icon name="chat" size={28} color={colors.primary} />
        <T variant="heading" style={styles.flex}>{topic.title}</T>
      </View>
      {topic.points.map(p => (
        <T key={p}>•  {p}</T>
      ))}
    </Card>
  );

  if (step === 'prepare') {
    return (
      <Screen
        footer={
          <>
            <PrimaryButton icon="mic" label="I'm ready to speak" onPress={beginTalk} />
            <PrimaryButton
              kind="quiet"
              label="Cancel"
              onPress={() => {
                prep.stop();
                setStep('choose');
              }}
            />
          </>
        }>
        <VoxySays mood="thinking">Think of one idea for each point.</VoxySays>
        {topicCard}
        <Timer seconds={prep.left} total={PREP_SECONDS} note="Gather your thoughts. Speaking starts when this ends." />
      </Screen>
    );
  }
  if (step === 'talk') {
    return (
      <Screen>
        <VoxySays mood="listening">I'm listening. Pauses are fine.</VoxySays>
        {topicCard}
        <Timer seconds={talk.running ? talk.left : TALK_SECONDS} total={TALK_SECONDS} note="Keep going at your own pace." />
        <RecordingButton active={live} busy={!live} label={live ? 'Finish here' : 'One moment…'} onPress={stopNow} />
        {live ? <VoiceLevel levels={mic.levels} /> : null}
        {text && speech.transcript ? <T center>{speech.transcript}</T> : null}
      </Screen>
    );
  }
  if (step === 'review') {
    return (
      <Screen
        footer={
          <View style={styles.pair}>
            <PrimaryButton kind="quiet" style={styles.flex} label="Go again" disabled={settling} onPress={prepare} />
            <PrimaryButton style={styles.flex} label="Done" onPress={() => navigation.goBack()} />
          </View>
        }>
        <FeedbackCard tone="good" title={spoken >= TALK_SECONDS ? 'A full minute in English!' : `You practised for ${spoken} seconds!`}>
          <T>{mic.problem ? "Let's make sure I can hear you next time." : 'Speaking out loud takes courage, and you did it.'}</T>
        </FeedbackCard>
        {settling ? <T variant="secondary" center>Finishing up…</T> : null}
        {heard && !feedback ? <T variant="secondary" center>Voxy is thinking about your talk…</T> : null}
        {heard ? (
          <Card>
            <T variant="secondary">What your phone heard</T>
            <T>{heard}</T>
          </Card>
        ) : null}
        {feedback?.good ? (
          <Card>
            <T variant="subheading">You did this well</T>
            <T>{feedback.good}</T>
          </Card>
        ) : null}
        {feedback?.fixes.length ? (
          <Card>
            <T variant="subheading">Say it more naturally</T>
            {feedback.fixes.map(f => (
              <View key={f.id} style={styles.fix}>
                <T variant="secondary">Heard: “{f.said}”</T>
                <View style={styles.better}>
                  <T style={styles.flex} color={colors.primary}>Try: “{f.better}”</T>
                  <ListenButton text={f.better} size={44} />
                </View>
                <T variant="small">{f.why}</T>
              </View>
            ))}
            <T variant="small">Your phone may have misheard you. If you already said it this way, well done!</T>
          </Card>
        ) : null}
        {feedback ? (
          <Card>
            <T variant="subheading">For next time</T>
            <T variant="secondary">
              {feedback.count} words{feedback.pace ? `, about ${feedback.pace} a minute` : ''}
            </T>
            {feedback.tips.map(t => (
              <T key={t}>•  {t}</T>
            ))}
          </Card>
        ) : null}
        {!text && recorded ? (
          <Card>
            <T variant="subheading">Listen back</T>
            <T>Pick one thing you liked, and one thing to try next time.</T>
            <PlayTake recorder={recorder} label="Hear your talk" />
          </Card>
        ) : null}
        <MicProblem problem={mic.problem} />
        <T variant="small">
          {text
            ? `${feedback?.ai ? 'Written by AI, which can make mistakes. ' : ''}Based on the words your phone recognised, not on your pronunciation or accent.`
            : 'Your talk is recorded on this phone only and deleted when you leave this screen.'}
        </T>
      </Screen>
    );
  }
  return (
    <Screen
      footer={
        <>
          <PrimaryButton icon="timer" label={`Prepare for ${PREP_SECONDS} seconds`} disabled={settling} onPress={prepare} />
          <PrimaryButton kind="quiet" label="Try another topic" disabled={settling} onPress={() => setTurn(turn + 1)} />
        </>
      }>
      <VoxySays mood="welcome">I'm your speaking coach. Pick a topic and we'll take it one minute at a time.</VoxySays>
      <Segments
        options={KINDS}
        value={kind}
        onChange={k => {
          setKind(k);
          setTurn(0);
        }}
      />
      {topicCard}
      <T variant="subheading">After your one-minute talk, I'd like to</T>
      <Segments
        options={MODES}
        value={mode}
        onChange={m => {
          speech.clear();
          recorder.clear();
          setMode(m);
        }}
      />
      <T variant="secondary">
        {text
          ? `See what I said as text, with friendly tips. Your phone's speech service may process audio online.${hasAi ? ' The text may be sent to an AI service for feedback, so please leave out private details.' : ''}`
          : 'Hear my own recording. It stays on this phone and is deleted when you leave.'}
      </T>
      {tooShort && !mic.problem ? <Notice>That talk was under {MIN_SECONDS} seconds, so there was not enough to review. Please try again.</Notice> : null}
      <MicProblem problem={mic.problem} />
    </Screen>
  );
}

const Timer = ({ seconds, total, note }) => (
  <Card style={styles.timer}>
    <T variant="display" allowFontScaling={false} accessibilityLabel={`${seconds} seconds left`} style={styles.clock}>{clock(seconds)}</T>
    <View style={styles.bar}>
      <ProgressBar value={seconds} total={total} label="Time left" />
    </View>
    <T variant="secondary" center>{note}</T>
  </Card>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pair: { flexDirection: 'row', gap: spacing.md },
  topic: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fix: { gap: spacing.xs },
  better: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  timer: { alignItems: 'center' },
  clock: { fontSize: 60, lineHeight: 72, fontVariant: ['tabular-nums'] },
  bar: { alignSelf: 'stretch' },
});
