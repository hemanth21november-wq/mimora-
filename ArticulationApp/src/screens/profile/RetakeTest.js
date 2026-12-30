import React from 'react';
import { useProgress } from '../../context/ProgressContext';
import { LevelTest } from '../onboarding/LevelTest';

/** The level test, opened again from Settings. */
export function RetakeTest({ navigation }) {
  const { dispatch } = useProgress();
  return (
    <LevelTest
      backLabel="Keep my current level"
      onBack={() => navigation.goBack()}
      onDone={level => {
        dispatch({ type: 'prefs', prefs: { level } });
        navigation.goBack();
      }}
    />
  );
}
