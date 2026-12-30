import Speech from '@mhpdev/react-native-speech';
import { PermissionsAndroid, Platform } from 'react-native';
import { SpeechRecognizer } from 'react-native-nitro-speech';
import { voxy } from '../components/VoxyMascot/VoxyController';

const ACCENT = 'en-IN';
// Normal speed is 1 on Android and 0.5 on iOS.
const NORMAL_RATE = Platform.OS === 'ios' ? 0.5 : 1;

// Voxy speaks for exactly as long as the phone's voice does. An older sentence that was cut off may
// report its end after a new one has begun, so ends only count for the sentence being spoken.
let speaking;
const ended = ({ id } = { id: speaking }) => {
  if (speaking !== undefined && speaking === id) {
    speaking = undefined;
    voxy.end('speaking');
  }
};
Speech.onStart(({ id }) => {
  if (speaking === undefined) {
    voxy.begin('speaking');
  }
  speaking = id;
});
Speech.onProgress(() => voxy.word());
[Speech.onFinish, Speech.onStopped, Speech.onError].forEach(on => on(ended));

/** Reads text aloud with the phone's own voice. */
export const say = async (text, slow = false) => {
  try {
    await Speech.stop();
    ended();
    await Speech.speak(text, { language: ACCENT, rate: slow ? NORMAL_RATE * 0.55 : NORMAL_RATE });
  } catch (e) {
    console.warn('Text-to-speech is unavailable', e);
  }
};

export const stopSpeaking = () => {
  Speech.stop()
    .then(() => ended())
    .catch(() => {});
};

/** Resolves to undefined when allowed, otherwise to 'denied' or 'blocked'. */
export const askForMicrophone = async () => {
  if (Platform.OS !== 'android') {
    return undefined; // iOS asks by itself when the microphone starts.
  }
  const answer = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (answer === PermissionsAndroid.RESULTS.GRANTED) {
    return undefined;
  }
  return answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
};

const problemFrom = (code, trace = '') => {
  if (/network|server/i.test(trace)) {
    return 'offline';
  }
  if (/no match|no speech|speech timeout/i.test(trace)) {
    return 'nospeech';
  }
  if (/busy|audio/i.test(trace)) {
    return 'failed';
  }
  // Codes: 1 locale not supported, 4 session could not start.
  return code === 1 || code === 4 ? 'unavailable' : 'failed';
};

/**
 * Starts the phone's speech-to-text service. Returns a function that detaches the callbacks.
 * Android gives the microphone to one user at a time, so this cannot run beside a recording.
 */
export const startRecognition = ({ silenceMs, quiet, onReady, onText, onStop, onProblem, onLevel }) => {
  SpeechRecognizer.onReadyForSpeech = onReady;
  SpeechRecognizer.onResult = batches => onText(batches.join(' ').replace(/\s+/g, ' ').trim());
  SpeechRecognizer.onRecordingStopped = onStop;
  SpeechRecognizer.onError = (code, trace) => onProblem(problemFrom(code, trace), trace);
  SpeechRecognizer.onPermissionDenied = () => onProblem('denied');
  SpeechRecognizer.onVolumeChange = e => onLevel(e.smoothedVolume ?? 0);
  SpeechRecognizer.startListening({
    locale: ACCENT,
    autoFinishRecognitionMs: silenceMs,
    startHapticFeedbackStyle: quiet ? 'none' : 'light',
    stopHapticFeedbackStyle: 'light',
  });
  return () => {
    ['onReadyForSpeech', 'onResult', 'onRecordingStopped', 'onError', 'onPermissionDenied', 'onVolumeChange'].forEach(k => {
      SpeechRecognizer[k] = undefined;
    });
  };
};

export const stopRecognition = () => SpeechRecognizer.stopListening();
