const mockServers = {};
const mockAuth = {};
jest.mock('../src/constants/config', () => ({ AI_URL: 'https://ai.test', API_BASE_URL: 'http://127.0.0.1:8787', FIREBASE_CONFIG: {} }));
jest.mock('../src/services/firebase', () => ({ auth: mockAuth }));
jest.mock('axios', () => ({
  __esModule: true,
  default: { create: ({ baseURL }) => (mockServers[baseURL] = { get: jest.fn(), post: jest.fn() }) },
}));

const { aiReady, checkSounds, getRolePlayReply, getTalkFeedback, soundsReady } = require('../src/services/aiService');
const online = mockServers['https://ai.test'];
const computer = mockServers['http://127.0.0.1:8787'];

const TALK = { topic: 'My job', transcript: 'I am agree with my friend', seconds: 20, dailyWords: [] };
const GOOD = { data: { good: 'Clear idea.', fixes: [], tips: ['Add a reason.'] } };
const up = { data: { ready: true, sounds: true } };

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockAuth.currentUser = { getIdToken: async () => 'proof' };
  online.get.mockReset().mockResolvedValue({ data: { ready: true, sounds: false } });
  computer.get.mockReset().mockRejectedValue(new Error('No cable'));
  online.post.mockReset().mockResolvedValue(GOOD);
  computer.post.mockReset().mockResolvedValue(GOOD);
});
afterEach(() => jest.restoreAllMocks());

test('a signed-in learner uses the online AI without the cable', async () => {
  expect(await getTalkFeedback(TALK)).toMatchObject({ ai: true, good: 'Clear idea.' });
  expect(online.post.mock.calls[0][2].headers).toEqual({ Authorization: 'Bearer proof' });
  online.post.mockResolvedValue({ data: { reply: 'Why?', note: 'Good.', better: null, done: false } });
  expect(await getRolePlayReply({ scene: 'daily', lines: ['Hello?', 'Hi'] })).toMatchObject({ reply: 'Why?' });
});

test('the computer helps guests, and when the online AI is down', async () => {
  computer.get.mockResolvedValue(up);
  mockAuth.currentUser = null;
  expect((await getTalkFeedback(TALK)).ai).toBe(true);
  expect(online.get).not.toHaveBeenCalled();
  mockAuth.currentUser = { getIdToken: async () => 'proof' };
  online.get.mockRejectedValue(new Error('Offline'));
  expect((await getTalkFeedback(TALK)).ai).toBe(true);
  expect(online.post).not.toHaveBeenCalled();
  expect(computer.post.mock.calls[0][2].headers).toBeUndefined(); // The proof goes to nobody else.
});

test('built-in tips take over for guests without the cable, and at the limit', async () => {
  online.post.mockRejectedValue(new Error('429'));
  expect((await getTalkFeedback(TALK)).ai).toBeUndefined();
  mockAuth.currentUser = null;
  expect(await aiReady()).toBe(false);
  expect((await getTalkFeedback(TALK)).ai).toBeUndefined();
  await expect(getRolePlayReply({ scene: 'daily', lines: ['Hello?', 'Hi'] })).rejects.toThrow();
});

test('sounds are only ever checked on the computer', async () => {
  expect(await soundsReady()).toBe(false);
  computer.get.mockResolvedValue(up);
  expect(await soundsReady()).toBe(true);
  computer.post.mockResolvedValue({ data: { matched: false } });
  expect(await checkSounds('hello', 'YQ==')).toMatchObject({ matched: false });
  expect(online.post).not.toHaveBeenCalled();
});
