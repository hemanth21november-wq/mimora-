import React from 'react';
import { act, create } from 'react-test-renderer';

const mockApi = { get: jest.fn(), post: jest.fn() };
jest.mock('../src/constants/config', () => ({ API_BASE_URL: 'http://127.0.0.1:8787', FIREBASE_CONFIG: {} }));
jest.mock('axios', () => ({ __esModule: true, default: { create: () => mockApi } }));

const { ProgressProvider } = require('../src/context/ProgressContext');
const { RolePlay } = require('../src/screens/practice/RolePlay');
const { getTalkFeedback } = require('../src/services/aiService');
const { SafeAreaProvider } = require('react-native-safe-area-context');
const { ROLE_PLAYS } = require('../src/data/rolePlays');

const TALK = { topic: 'My job', transcript: 'I am agree with my friend', seconds: 20, dailyWords: ['agree'] };
const GOOD = { good: 'Clear idea.', fixes: [{ said: 'a', better: 'b', why: 'c' }, { said: 'a' }], tips: ['Add a reason.', 5] };

let app;
beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockApi.get.mockReset().mockResolvedValue({ data: { ready: true } });
  mockApi.post.mockReset();
});
afterEach(async () => {
  if (app) {
    await act(async () => app.unmount());
  }
  app = undefined;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const text = () => {
  const all = n => (typeof n === 'string' ? n : Array.isArray(n) ? n.map(all).join(' ') : n ? all(n.children) : '');
  return all(app.toJSON());
};
const button = label => app.root.findAll(n => n.props.label === label && typeof n.props.onPress === 'function')[0];
const press = label => act(async () => button(label).props.onPress());
const type = words => act(async () => app.root.findAll(n => n.props.accessibilityLabel === 'Your answer' && n.props.onChangeText)[0].props.onChangeText(words));
const open = async () => {
  const goBack = jest.fn();
  await act(async () => {
    app = create(
      <SafeAreaProvider>
        <ProgressProvider>
          <RolePlay route={{ params: { id: 'interview' } }} navigation={{ goBack }} />
        </ProgressProvider>
      </SafeAreaProvider>,
    );
  });
  await act(async () => jest.advanceTimersByTime(100));
  return goBack;
};
const FIRST = ROLE_PLAYS[0].turns[0];

test('AI feedback is used and unreadable parts are dropped', async () => {
  mockApi.post.mockResolvedValue({ data: GOOD });
  const f = await getTalkFeedback(TALK);
  expect(f).toMatchObject({ ai: true, good: 'Clear idea.', tips: ['Add a reason.'], fixes: [{ better: 'b', id: 0 }], count: 6 });
  expect(f.fixes).toHaveLength(1);
  expect(mockApi.post).toHaveBeenCalledWith('/speaking-feedback', { topic: TALK.topic, transcript: TALK.transcript, seconds: 20 }, { headers: undefined });
});

test('built-in feedback takes over when the AI is off, fails or answers badly', async () => {
  const builtIn = f => {
    expect(f.ai).toBeUndefined();
    expect(f.fixes[0].better).toBe('I agree with my friend');
  };
  mockApi.get.mockRejectedValueOnce(new Error('refused'));
  builtIn(await getTalkFeedback(TALK));
  mockApi.get.mockResolvedValueOnce({ data: { ready: false } });
  builtIn(await getTalkFeedback(TALK));
  expect(mockApi.post).not.toHaveBeenCalled();
  mockApi.post.mockRejectedValueOnce(new Error('429'));
  builtIn(await getTalkFeedback(TALK));
  mockApi.post.mockResolvedValueOnce({ data: '<html>' });
  builtIn(await getTalkFeedback(TALK));
});

test('an AI role-play from first answer to goodbye', async () => {
  const goBack = await open();
  expect(text()).toContain(FIRST.line);
  expect(text()).not.toContain(FIRST.replies[0].text);
  expect(button('Send my answer').props.disabled).toBe(true);
  for (let n = 1; n <= 5; n++) {
    mockApi.post.mockResolvedValueOnce({ data: { reply: `Reply ${n}`, note: `Note ${n}`, better: n === 1 ? 'Better words' : null, done: n === 5 } });
    await type(`My answer ${n}`);
    await press('Send my answer');
    expect(text()).toContain(`Reply ${n}`);
    expect(text()).toContain(`Note ${n}`);
    expect(text().includes('Better words')).toBe(n === 1);
  }
  const last = mockApi.post.mock.calls[4][1];
  expect(last.scene).toBe('interview');
  expect(last.lines).toHaveLength(10);
  expect(last.lines.slice(0, 3)).toEqual([FIRST.line, 'My answer 1', 'Reply 1']);
  expect(text()).toMatch(/You gave\s+5\s+answers/);
  await press('Done');
  expect(goBack).toHaveBeenCalled();
});

test('a failed answer is kept, and ready-made replies are one tap away', async () => {
  await open();
  mockApi.post.mockRejectedValueOnce(new Error('502'));
  await type('My answer');
  await press('Send my answer');
  expect(text()).toContain('Your answer is safe');
  expect(button('Send my answer').props.disabled).toBe(false);
  await press('Choose from ready-made replies instead');
  expect(text()).toContain(FIRST.replies[0].text);
});

test('a long spoken answer is sent whole', async () => {
  const { SpeechRecognizer: mic } = require('react-native-nitro-speech');
  await open();
  mockApi.post.mockResolvedValueOnce({ data: { reply: 'Thank you.', note: 'Good.', better: null, done: false } });
  const mine = 'I have worked on many useful projects '.repeat(40).trim();
  await act(async () => button('Tap and answer').props.onPress());
  await act(async () => mic.onReadyForSpeech());
  await act(async () => mic.onResult([mine]));
  await press('Finish');
  await act(async () => mic.onRecordingStopped());
  await press('Send my answer');
  expect(mockApi.post.mock.calls[0][1].lines[1]).toBe(mine);
});

test('without the AI server the ready-made role-play opens', async () => {
  mockApi.get.mockRejectedValue(new Error('refused'));
  await open();
  expect(text()).toContain(FIRST.replies[0].text);
});
