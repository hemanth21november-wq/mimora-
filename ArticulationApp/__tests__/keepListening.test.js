import React from 'react';
import { act, create } from 'react-test-renderer';
import { SpeechRecognizer as mic } from 'react-native-nitro-speech';
import { useSpeechToText } from '../src/hooks/useSpeechToText';

let speech, app;
const onDone = jest.fn();
const Probe = props => {
  speech = useSpeechToText({ onDone, ...props });
  return null;
};
const begin = async props => {
  await act(async () => {
    app = create(<Probe {...props} />);
  });
  await act(async () => speech.start());
  await act(async () => mic.onReadyForSpeech());
};
const say = (...batches) => act(async () => mic.onResult(batches));
const phoneStops = () => act(async () => mic.onRecordingStopped());
const wait = ms => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  onDone.mockClear();
  mic.startListening.mockClear();
  mic.stopListening.mockClear();
});
afterEach(async () => {
  await act(async () => app.unmount());
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('words before and after a pause are joined, and stop ends it', async () => {
  await begin({ silenceMs: 60000, keepGoing: true });
  await say('my strength is patience');
  await wait(3000);
  await phoneStops();
  expect(speech.phase).toBe('listening');
  await wait(500);
  expect(mic.startListening).toHaveBeenCalledTimes(2);
  expect(mic.startListening.mock.calls[1][0]).toMatchObject({ startHapticFeedbackStyle: 'none', autoFinishRecognitionMs: 56600 });
  await say('last month');
  await say('last month I helped a friend');
  expect(speech.transcript).toBe('my strength is patience last month I helped a friend');
  await act(async () => speech.stop());
  await phoneStops();
  expect(speech.phase).toBe('done');
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onDone).toHaveBeenCalledWith('my strength is patience last month I helped a friend');
  await wait(5000);
  expect(mic.startListening).toHaveBeenCalledTimes(2);
});

test('it ends after the silence limit', async () => {
  await begin({ silenceMs: 6000, keepGoing: true });
  await say('hello');
  await wait(5500);
  await phoneStops();
  expect(speech.phase).toBe('done');
  expect(onDone).toHaveBeenCalledWith('hello');
});

test('finishing between two sessions keeps the words and does not restart', async () => {
  await begin({ silenceMs: 6000, keepGoing: true });
  await say('hello');
  await phoneStops();
  await act(async () => speech.stop());
  expect(speech.phase).toBe('done');
  await wait(2000);
  expect(mic.startListening).toHaveBeenCalledTimes(1);
});

test('it gives up when the phone keeps failing, and at once when it is offline or refused', async () => {
  await begin({ silenceMs: 60000, keepGoing: true });
  for (let i = 0; i < 10 && speech.phase === 'listening'; i++) {
    await phoneStops();
    await wait(500);
  }
  expect(mic.startListening).toHaveBeenCalledTimes(6);
  expect(speech.phase).toBe('idle');
  expect(speech.problem).toBe('nospeech');
  await act(async () => speech.start());
  await act(async () => mic.onReadyForSpeech());
  await act(async () => mic.onPermissionDenied());
  expect(speech.phase).toBe('idle');
  expect(speech.problem).toBe('denied');
});

test('without keepGoing one pause ends it, as before', async () => {
  await begin({ silenceMs: 6000 });
  await say('hello');
  await phoneStops();
  expect(speech.phase).toBe('done');
});

test('leaving during a pause does not open the microphone again', async () => {
  await begin({ silenceMs: 6000, keepGoing: true });
  await phoneStops();
  await act(async () => app.unmount());
  await wait(2000);
  expect(mic.startListening).toHaveBeenCalledTimes(1);
});
