/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: async key => store.get(key) ?? null,
      removeItem: async key => store.delete(key),
      setItem: async (key, value) => store.set(key, value),
    },
  };
});
// `demo-` projects exist only on this computer, so nothing here can reach a real one.
jest.mock('../src/constants/config', () => ({ FIREBASE_CONFIG: { apiKey: 'demo-key', projectId: 'demo-mimora', appId: 'demo-app' }, API_BASE_URL: '' }));
// Keeping the login between launches needs the phone's storage, so tests keep it in memory.
jest.mock('firebase/auth', () => {
  const real = jest.requireActual('firebase/auth');
  return { ...real, getReactNativePersistence: () => real.inMemoryPersistence };
});
// Stands in for Google's window on the phone. Tests choose what it answers.
jest.mock('../src/services/googleService', () => ({ hasGoogle: true, askGoogle: jest.fn(), forgetGoogle: jest.fn(async () => {}) }));
