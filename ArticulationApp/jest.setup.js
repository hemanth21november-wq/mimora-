/* eslint-env jest */
jest.mock('@mhpdev/react-native-speech', () => {
  const Speech = { speak: jest.fn(async () => 'id'), stop: jest.fn(async () => {}), send: {} };
  // `Speech.send.onStart({ id })` stands in for the phone reporting an event.
  ['onStart', 'onProgress', 'onFinish', 'onStopped', 'onError'].forEach(name => {
    Speech[name] = listener => {
      Speech.send[name] = listener;
    };
  });
  return { __esModule: true, default: Speech };
});

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async key => store.get(key) ?? null),
      removeItem: jest.fn(async key => {
        store.delete(key);
      }),
      setItem: jest.fn(async (key, value) => {
        store.set(key, value);
      }),
    },
  };
});

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('@sbaiahmed1/react-native-blur', () => ({ LiquidGlassView: 'LiquidGlassView' }));

jest.mock('@dr.pogodin/react-native-fs', () => ({
  TemporaryDirectoryPath: '/tmp/',
  readFile: jest.fn(async () => 'YXVkaW8='),
  unlink: jest.fn(async () => {}),
}));

jest.mock('react-native-nitro-sound', () => {
  const sound = { setSubscriptionDuration: jest.fn() };
  ['startRecorder', 'stopRecorder', 'startPlayer', 'stopPlayer'].forEach(n => {
    sound[n] = jest.fn(async () => '');
  });
  ['addRecordBackListener', 'removeRecordBackListener', 'addPlaybackEndListener', 'removePlaybackEndListener'].forEach(n => {
    sound[n] = jest.fn();
  });
  return { __esModule: true, default: sound };
});

jest.mock('react-native-nitro-speech', () => ({
  SpeechRecognizer: { startListening: jest.fn(), stopListening: jest.fn() },
}));

// Firebase is replaced in tests, and its settings are left out, so the app runs without accounts.
jest.mock('./src/constants/config', () => ({ API_BASE_URL: '', FIREBASE_CONFIG: {} }));
jest.mock('firebase/app', () => ({ getApp: jest.fn(), getApps: jest.fn(() => []), initializeApp: jest.fn(() => ({})) }));
jest.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: jest.fn() },
  GoogleAuthProvider: { credential: jest.fn(token => ({ token })) },
  createUserWithEmailAndPassword: jest.fn(),
  deleteUser: jest.fn(),
  getAuth: jest.fn(),
  getReactNativePersistence: jest.fn(),
  initializeAuth: jest.fn(() => ({})),
  onAuthStateChanged: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
  reload: jest.fn(),
  sendEmailVerification: jest.fn(async () => {}),
  sendPasswordResetEmail: jest.fn(),
  signInWithCredential: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  updateProfile: jest.fn(async () => {}),
}));
jest.mock('firebase/firestore', () => ({
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  getFirestore: jest.fn(),
  initializeFirestore: jest.fn(),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(),
}));
jest.mock('axios', () => ({ __esModule: true, default: { create: jest.fn() } }));
