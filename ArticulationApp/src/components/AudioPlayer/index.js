import React from 'react';
import { say } from '../../services/speechService';
import { IconButton, PrimaryButton } from '../PrimaryButton';

/** Speaks text with the phone's voice. */
export const ListenButton = ({ text, size, tint }) => (
  <IconButton icon="sound" size={size} tint={tint} label={`Listen to ${text}`} onPress={() => say(text)} />
);

/** Plays or stops the learner's own take from `useRecorder`. */
export const PlayTake = ({ recorder, label = 'Play my recording' }) =>
  recorder.phase === 'playing' ? (
    <PrimaryButton kind="secondary" icon="stop" label="Stop playing" onPress={recorder.stopPlaying} />
  ) : (
    <PrimaryButton kind="secondary" icon="play" label={label} disabled={recorder.phase !== 'recorded'} onPress={recorder.play} />
  );
