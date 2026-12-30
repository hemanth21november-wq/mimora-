import React from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { SpeechRecognizer as mic } from 'react-native-nitro-speech';
import Renderer, { act } from 'react-test-renderer';
import { useSpeechToText } from '../src/hooks/useSpeechToText';

let hook;
let screen;
const onDone = jest.fn();
const Probe = () => {
  hook = useSpeechToText({ silenceMs: 4000, onDone });
  return null;
};
const begin = async () => {
  await act(async () => {
    screen = Renderer.create(<Probe />);
  });
  await act(async () => {
    await hook.start();
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  Platform.OS = 'android';
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(async () => {
  await act(async () => screen.unmount());
  jest.useRealTimers();
});

test('listens, shows text as it arrives and reports it once', async () => {
  await begin();
  await act(async () => mic.onReadyForSpeech());
  expect(hook.phase).toBe('listening');
  await act(async () => mic.onResult(['I would', 'like to']));
  expect(hook.transcript).toBe('I would like to');
  await act(async () => hook.stop());
  expect(mic.stopListening).toHaveBeenCalledTimes(1);
  await act(async () => mic.onRecordingStopped());
  expect(hook.phase).toBe('done');
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(mic.onResult).toBeUndefined();
});

test.each([
  [2, 'onError: No match', 'nospeech'],
  [2, 'onError: Network error', 'offline'],
  [4, 'not available', 'unavailable'],
])('error %s "%s" becomes %s', async (code, trace, problem) => {
  await begin();
  await act(async () => mic.onError(code, trace));
  expect(hook).toMatchObject({ phase: 'idle', problem });
  expect(onDone).not.toHaveBeenCalled();
});

test('words already heard survive an error', async () => {
  await begin();
  await act(async () => mic.onReadyForSpeech());
  await act(async () => mic.onResult(['hello']));
  await act(async () => mic.onError(2, 'Network error'));
  expect(hook).toMatchObject({ phase: 'done', transcript: 'hello', problem: undefined });
});

test('a refused microphone never starts listening', async () => {
  PermissionsAndroid.request.mockResolvedValue('never_ask_again');
  await begin();
  expect(hook).toMatchObject({ phase: 'idle', problem: 'blocked' });
  expect(mic.startListening).not.toHaveBeenCalled();
});

test('a service that never reports the end is cut off', async () => {
  await begin();
  await act(async () => mic.onReadyForSpeech());
  await act(async () => hook.stop());
  await act(async () => jest.advanceTimersByTime(3100));
  expect(hook.phase).toBe('idle');
});

test('leaving the app closes the microphone', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  await begin();
  await act(async () => mic.onReadyForSpeech());
  await act(async () => listen.mock.calls.filter(c => c[0] === 'change').forEach(c => c[1]('background')));
  expect(mic.stopListening).toHaveBeenCalled();
});
