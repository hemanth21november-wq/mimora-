import React from 'react';
import { LearningCard } from '../../components/LearningCard';
import { VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { useProgress } from '../../context/ProgressContext';
import { TOPICS } from '../../data/content';
import { ROLE_PLAYS } from '../../data/rolePlays';
import { topicOfDay } from '../../utils/daily';
import { dueIds } from '../../utils/learning';

export function Practice({ navigation }) {
  const { state } = useProgress();
  const due = dueIds(state.cards, state.today).length;
  const go = (screen, params) => () => navigation.navigate(screen, params);
  return (
    <Screen
      tab
      title="Practice"
      hero={<VoxySays mood="encouraging">This is your safe space to practise. Take your time!</VoxySays>}>
      <T variant="subheading">Speaking</T>
      <LearningCard icon="mic" title="Articulation" detail="Five sentences to say out loud" onPress={go('Articulation')} />
      <LearningCard icon="sound" title="Say today's words" detail="Each word in a real sentence" onPress={go('Articulation', { set: 'words' })} />
      <LearningCard icon="chat" title="One-minute talk" detail={TOPICS[topicOfDay(state.today)].title} onPress={go('Speaking')} />
      <LearningCard icon="profile" title="Interview practice" detail="Answer common questions out loud" onPress={go('Speaking', { kind: 'interview' })} />
      <T variant="subheading">Words</T>
      <LearningCard icon="cards" title="Flashcards" detail={due ? `${due} ready to review` : "Today's words"} onPress={go('Flashcards')} />
      <LearningCard icon="quiz" title="Quiz" detail="10 questions of five kinds" onPress={go('Quiz')} />
      <LearningCard icon="blocks" title="Build a sentence" detail="Put the words in the right order" onPress={go('Sentences')} />
      <T variant="subheading">Conversations</T>
      {ROLE_PLAYS.map(r => (
        <LearningCard key={r.id} icon="chat" title={r.title} detail={r.setting} onPress={go('RolePlay', { id: r.id })} />
      ))}
    </Screen>
  );
}
