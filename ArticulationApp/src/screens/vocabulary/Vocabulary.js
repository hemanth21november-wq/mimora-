import React, { useState } from 'react';
import { EmptyState } from '../../components/FeedbackCard';
import { Field, Segments } from '../../components/Inputs';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { WordCard } from '../../components/WordCard';
import { MESSAGES } from '../../constants/messages';
import { useProgress } from '../../context/ProgressContext';
import { allWords, getWords, searchWords } from '../../services/wordService';
import { isWord } from '../../utils/dictionary';
import { learnedToday } from '../../utils/progress';

const VIEWS = [
  { id: 'today', label: 'Today' },
  { id: 'mine', label: 'My words' },
  { id: 'all', label: 'All' },
];
/** Drawing hundreds of cards at once is slow, so long lists grow when asked. */
const PAGE = 30;

export function Vocabulary({ navigation }) {
  const { state } = useProgress();
  const [view, setView] = useState('today');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const { language } = state.prefs;
  const lists = {
    today: getWords(state.daily),
    mine: allWords().filter(w => state.cards[w.id] || state.needs.includes(w.id)),
    all: allWords(),
  };
  const words = view === 'today' ? lists.today : searchWords(query, language, lists[view]);
  const done = learnedToday(state);
  const typed = query.trim();
  // Words Mimora teaches have their own richer page; any other word is looked up online.
  const canLookUp = view !== 'today' && isWord(typed) && !allWords().some(w => w.id === typed.toLowerCase());
  const openDictionary = () => navigation.navigate('Dictionary', { word: typed });
  return (
    <Screen
      tab
      title="Words"
      hero={
        <VoxySays mood={done && done >= state.daily.length ? 'celebrating' : 'happy'}>
          {done && done >= state.daily.length ? 'You learned every word for today!' : MESSAGES.newWord}
        </VoxySays>
      }>
      <Segments options={VIEWS} value={view} onChange={v => {
          setView(v);
          setShown(PAGE);
        }}
      />
      {view === 'today' ? (
        words.length ? (
          <>
            <T variant="subheading">{done} of {words.length} learned today</T>
            <ProgressBar value={done} total={words.length} />
            <PrimaryButton icon="cards" label="Practise with flashcards" onPress={() => navigation.navigate('Flashcards')} />
          </>
        ) : (
          <EmptyState
            mood="celebrating"
            title="You've met every word!"
            detail="New words will come in an update. Until then, reviewing keeps them fresh."
            action="Review my words"
            onPress={() => navigation.navigate('Flashcards')}
          />
        )
      ) : lists[view].length ? (
        <Field icon="search" placeholder="Search any English word"
          returnKeyType="search"
          value={query}
          onChangeText={q => {
            setQuery(q);
            setShown(PAGE);
          }}
          onSubmitEditing={() => canLookUp && openDictionary()}
        />
      ) : (
        <EmptyState
          title="Your words will live here"
          detail="Learn your first word today and it will appear in this list."
          action="See today's words"
          onPress={() => setView('today')}
        />
      )}
      {canLookUp ? <PrimaryButton kind="secondary" icon="search" label={`Look up “${typed}”`} onPress={openDictionary} /> : null}
      {view !== 'today' && words.length ? (
        <T variant="secondary">{words.length} {words.length === 1 ? 'word' : 'words'}</T>
      ) : null}
      {words.slice(0, shown).map(w => (
        <WordCard
          key={w.id}
          word={w}
          language={language}
          learned={!!state.cards[w.id]}
          needs={state.needs.includes(w.id)}
          onPress={() => navigation.navigate('WordDetail', { id: w.id, lesson: view === 'today' })}
        />
      ))}
      {words.length > shown ? (
        <PrimaryButton kind="quiet" label="Show more words" onPress={() => setShown(shown + PAGE)} />
      ) : null}
      {view !== 'today' && lists[view].length && !words.length && !canLookUp ? (
        <EmptyState title="No match yet" detail="Try a shorter spelling, or a word from its meaning." />
      ) : null}
    </Screen>
  );
}
