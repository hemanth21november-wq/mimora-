import React, { useEffect, useState } from 'react';
import { FeedbackCard } from '../../components/FeedbackCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { QuizOption } from '../../components/QuizOption';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { voxy } from '../../components/VoxyMascot';
import { useProgress } from '../../context/ProgressContext';
import { ROLE_PLAYS } from '../../data/rolePlays';
import { aiReady, hasAi } from '../../services/aiService';
import { stopSpeaking } from '../../services/speechService';
import { AiRolePlay } from './AiRolePlay';
import { Bubble } from './Bubble';

function ScriptedRolePlay({ play, onDone }) {
  const { dispatch } = useProgress();
  const [said, setSaid] = useState([]);
  const [pending, setPending] = useState();
  const turn = play.turns[said.length];
  const strong = said.filter(r => r.strong).length;

  const accept = () => {
    if (said.length === play.turns.length - 1) {
      dispatch({ type: 'finish', exercise: 'rolePlay' });
      voxy.react('lessonCompleted');
    }
    setSaid([...said, pending]);
    setPending(undefined);
  };

  return (
    <Screen
      followEnd={said.length > 0 || !!pending}
      footer={turn ? <PrimaryButton label="Continue" disabled={!pending} onPress={accept} /> : <PrimaryButton label="Done" onPress={onDone} />}>
      <T variant="heading">{play.title}</T>
      <T variant="secondary">{play.setting}</T>
      {said.map((r, n) => (
        <React.Fragment key={n}>
          <Bubble who={play.partner} text={play.turns[n].line} />
          <Bubble mine who="You" text={r.text} />
        </React.Fragment>
      ))}
      <Bubble who={play.partner} text={turn ? turn.line : play.closing} />
      {turn ? (
        <>
          <T variant="subheading">Which would you say? Read it aloud.</T>
          {turn.replies.map(r => (
            <QuizOption key={r.text} label={r.text} selected={pending === r} onPress={() => setPending(r)} />
          ))}
          {pending ? (
            <FeedbackCard key={pending.text} tone={pending.strong ? 'good' : 'gentle'} title={pending.strong ? 'Strong reply!' : 'Good start!'}>
              <T>{pending.note}</T>
            </FeedbackCard>
          ) : null}
        </>
      ) : (
        <FeedbackCard tone="good" title="You kept the conversation going!">
          <T>{strong} of {said.length} replies were strong. Try again to explore other answers.</T>
        </FeedbackCard>
      )}
    </Screen>
  );
}

/** Uses the AI partner if it can be reached, and the ready-made conversation otherwise. */
export function RolePlay({ route, navigation }) {
  const play = ROLE_PLAYS.find(r => r.id === route.params?.id) ?? ROLE_PLAYS[0];
  const [ai, setAi] = useState(hasAi ? undefined : false);
  useEffect(() => {
    let alive = true;
    if (hasAi) {
      aiReady().then(ready => alive && setAi(ready));
    }
    return () => {
      alive = false;
      stopSpeaking();
    };
  }, []);
  const onDone = () => navigation.goBack();
  if (ai === undefined) {
    return (
      <Screen>
        <T variant="secondary" center>Getting your partner ready…</T>
      </Screen>
    );
  }
  return ai ? <AiRolePlay play={play} onScripted={() => setAi(false)} onDone={onDone} /> : <ScriptedRolePlay play={play} onDone={onDone} />;
}
