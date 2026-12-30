import React, { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { ListenButton } from '../../components/AudioPlayer';
import { EmptyState } from '../../components/FeedbackCard';
import { Card } from '../../components/LearningCard';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { Related } from '../../components/Related';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { VoxySays } from '../../components/VoxyMascot';
import { lookUp } from '../../services/dictionaryService';
import { say, stopSpeaking } from '../../services/speechService';
import { getWord } from '../../services/wordService';
import { colors, spacing } from '../../theme';

/** Any English word, from an online dictionary. */
export function Dictionary({ route, navigation }) {
  const { word } = route.params;
  const [state, setState] = useState({ phase: 'loading' });
  const [tries, setTries] = useState(0);
  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    let open = true;
    setState({ phase: 'loading' });
    lookUp(word).then(
      entry => open && setState(entry ? { phase: 'found', entry } : { phase: 'missing' }),
      () => open && setState({ phase: 'failed' }),
    );
    return () => {
      open = false;
    };
  }, [word, tries]);
  const openWord = useCallback(w => (getWord(w) ? navigation.push('WordDetail', { id: w }) : navigation.push('Dictionary', { word: w })), [navigation]);

  if (state.phase === 'loading') {
    return (
      <Screen>
        <VoxySays mood="thinking" size={120}>Looking up “{word}”…</VoxySays>
      </Screen>
    );
  }
  if (state.phase !== 'found') {
    return (
      <Screen>
        {state.phase === 'missing' ? (
          <EmptyState title={`I couldn't find “${word}”`} detail="Check the spelling, or try a shorter form of the word." action="Search again" onPress={() => navigation.goBack()} />
        ) : (
          <EmptyState
            mood="encouraging"
            title="I can't reach the dictionary"
            detail="Looking up new words needs the internet. Mimora's own 300 words work without it."
            action="Try again"
            onPress={() => setTries(tries + 1)}
          />
        )}
      </Screen>
    );
  }
  const { entry } = state;
  return (
    <Screen>
      <Card tone="tint" style={styles.hero}>
        <T variant="display" center>{entry.word}</T>
        {entry.ipa ? <T variant="secondary">/{entry.ipa}/</T> : null}
        {entry.note ? <T center>{entry.note}</T> : null}
        <View style={styles.listen}>
          <ListenButton text={entry.word} size={64} tint={colors.white} />
          <PrimaryButton kind="quiet" label="Slowly" onPress={() => say(entry.word, true)} />
        </View>
      </Card>
      {entry.base && entry.base !== entry.word ? (
        <PrimaryButton kind="secondary" icon="search" label={`See “${entry.base}”`} onPress={() => openWord(entry.base)} />
      ) : null}
      {entry.kinds.map(k => (
        <Card key={k.pos}>
          <T variant="secondary">{k.pos}</T>
          {k.meanings.map((m, i) => (
            <View key={i} style={styles.meaning}>
              <T variant="subheading">{k.meanings.length > 1 ? `${i + 1}. ` : ''}{m.meaning}</T>
              {m.example ? <T variant="secondary">“{m.example}”</T> : null}
            </View>
          ))}
        </Card>
      ))}
      {entry.similar.length || entry.opposite.length ? (
        <Card>
          {entry.similar.length ? <Related title="Similar words" items={entry.similar} tone={colors.primarySoft} /> : null}
          {entry.opposite.length ? <Related title="Opposites" items={entry.opposite} tone={colors.disabled} /> : null}
        </Card>
      ) : null}
      <PrimaryButton kind="secondary" icon="mic" label="Practise saying it" onPress={() => navigation.navigate('Articulation', { text: entry.word })} />
      <View>
        <T variant="small" center>From Wiktionary through FreeDictionaryAPI.com, shortened. Licence: CC BY-SA 4.0.</T>
        <TextLink label="See the full entry" onPress={() => Linking.openURL(entry.url)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: spacing.xl },
  listen: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  meaning: { gap: spacing.xs },
});
