import React from 'react';
import { Alert } from 'react-native';
import { ChoiceList, LanguageChoice } from '../../components/Inputs';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { VoxyChoice } from '../../components/VoxyChoice';
import { useAuth } from '../../context/AuthContext';
import { useProgress } from '../../context/ProgressContext';
import { LEVELS, TARGETS } from '../../data/content';

export function Settings({ navigation }) {
  const { user } = useAuth();
  const { state, dispatch } = useProgress();
  const set = key => value => dispatch({ type: 'prefs', prefs: { [key]: value } });
  const reset = () =>
    Alert.alert('Start over?', 'This permanently deletes your learned words, streak and settings.', [
      { text: 'Keep my progress', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: () => dispatch({ type: 'reset' }) },
    ]);
  return (
    <Screen>
      <T variant="subheading">Choose your Voxy</T>
      <VoxyChoice value={state.prefs.voxy} onChange={set('voxy')} />
      <T variant="subheading">Daily target</T>
      <ChoiceList options={TARGETS} value={state.prefs.target} onChange={set('target')} />
      <T variant="subheading">English level</T>
      <ChoiceList options={LEVELS} value={state.prefs.level} onChange={set('level')} />
      <PrimaryButton kind="quiet" icon="mic" label="Take the level test" onPress={() => navigation.navigate('LevelTest')} />
      <T variant="subheading">Native language</T>
      <LanguageChoice value={state.prefs.language} onChange={set('language')} />
      <T variant="subheading">Your data</T>
      <PrimaryButton kind="danger" label="Start over" onPress={reset} />
      {user ? <PrimaryButton kind="danger" label="Delete my account" onPress={() => navigation.navigate('DeleteAccount')} /> : null}
    </Screen>
  );
}
