import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListenButton } from '../../components/AudioPlayer';
import { FeedbackCard, MicProblem, Notice } from '../../components/FeedbackCard';
import { Field } from '../../components/Inputs';
import { Card } from '../../components/LearningCard';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { RecordingButton } from '../../components/RecordingButton';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { voxy } from '../../components/VoxyMascot';
import { useProgress } from '../../context/ProgressContext';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { getRolePlayReply } from '../../services/aiService';
import { colors, spacing } from '../../theme';
import { Bubble } from './Bubble';

const SILENCE_MS = 6000; // Long enough to think in the middle of an answer.
const MAX_CHARS = 2000; // The most the server accepts; about two minutes of speech.

/** A conversation in the learner's own words. The AI plays the partner and Voxy comments on each answer. */
export function AiRolePlay({ play, onScripted, onDone }) {
  const { dispatch } = useProgress();
  const [lines, setLines] = useState([play.turns[0].line]); // The partner and the learner take turns.
  const [coach, setCoach] = useState();
  const [draft, setDraft] = useState('');
  const [step, setStep] = useState('answer'); // answer, waiting or finished
  const [failed, setFailed] = useState(false);
  const speech = useSpeechToText({ silenceMs: SILENCE_MS, keepGoing: true, onDone: heard => setDraft(heard.slice(0, MAX_CHARS)) });
  const listening = speech.phase === 'listening';
  const busy = ['starting', 'finishing'].includes(speech.phase);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const send = async () => {
    const said = [...lines, draft.trim()];
    setStep('waiting');
    setFailed(false);
    try {
      const { reply, done, ...comment } = await getRolePlayReply({ scene: play.id, lines: said });
      if (!mounted.current) {
        return;
      }
      setLines([...said, reply]);
      setCoach(comment);
      setDraft('');
      speech.clear();
      setStep(done ? 'finished' : 'answer');
      if (done) {
        dispatch({ type: 'finish', exercise: 'rolePlay' });
        voxy.react('lessonCompleted');
      }
    } catch (e) {
      console.warn('AI role-play is unavailable', e?.message);
      if (mounted.current) {
        setFailed(true); // The answer stays in the box, ready to send again.
        setStep('answer');
      }
    }
  };

  const waiting = step === 'waiting';
  const finished = step === 'finished';
  return (
    <Screen
      followEnd={lines.length > 1 || waiting}
      footer={
        finished ? (
          <PrimaryButton label="Done" onPress={onDone} />
        ) : (
          <PrimaryButton label={waiting ? 'Thinking…' : 'Send my answer'} loading={waiting} disabled={waiting || listening || busy || !draft.trim()} onPress={send} />
        )
      }>
      <T variant="heading">{play.title}</T>
      <T variant="secondary">{play.setting}</T>
      <T variant="small">Your partner is an AI and can make mistakes. Your answers are sent to an AI service as text, so please leave out private details.</T>
      {lines.map((text, n) => (
        <Bubble key={n} mine={n % 2 === 1} who={n % 2 ? 'You' : play.partner} text={text} />
      ))}
      {waiting ? <Bubble mine who="You" text={draft.trim()} /> : null}
      {coach?.note && !waiting ? (
        <FeedbackCard key={lines.length} tone={coach.better ? 'gentle' : 'good'} title={coach.better ? 'Say it more naturally' : 'Well said!'}>
          <T>{coach.note}</T>
        </FeedbackCard>
      ) : null}
      {coach?.better && !waiting ? (
        <Card>
          <View style={styles.better}>
            <T style={styles.flex} color={colors.primary}>Try: “{coach.better}”</T>
            <ListenButton text={coach.better} size={44} />
          </View>
        </Card>
      ) : null}
      {finished ? (
        <FeedbackCard tone="good" title="You held a whole conversation!">
          <T>You gave {Math.floor(lines.length / 2)} answers in your own words. That takes courage.</T>
        </FeedbackCard>
      ) : null}
      {step === 'answer' ? (
        <>
          <RecordingButton active={listening} busy={busy} label={listening ? 'Finish' : busy ? 'One moment…' : draft ? 'Say it again' : 'Tap and answer'} onPress={listening ? speech.stop : speech.start} />
          <MicProblem problem={speech.problem} />
          <Field
            label="Your answer"
            placeholder="Speak, or type here"
            value={listening ? speech.transcript : draft}
            editable={!listening && !busy}
            onChangeText={setDraft}
            maxLength={MAX_CHARS}
            multiline
          />
          {failed ? <Notice>I couldn't reach the AI just now. Your answer is safe, so you can send it again.</Notice> : null}
          <TextLink label="Choose from ready-made replies instead" onPress={onScripted} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  better: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
