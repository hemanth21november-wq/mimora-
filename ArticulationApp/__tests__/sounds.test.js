import React from 'react';
import Sound from 'react-native-nitro-sound';
import Renderer, { act } from 'react-test-renderer';
import { ProgressProvider } from '../src/context/ProgressContext';
import { Articulation } from '../src/screens/articulation/Articulation';
import { soundFeedback } from '../src/utils/soundFeedback';

const mockGet = jest.fn();
const mockPost = jest.fn();
jest.mock('../src/constants/config', () => ({ API_BASE_URL: 'http://127.0.0.1:8787', FIREBASE_CONFIG: {} }));
jest.mock('axios', () => ({ __esModule: true, default: { create: () => ({ get: (...a) => mockGet(...a), post: (...a) => mockPost(...a) }) } }));
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ user: undefined }) }));

const ok = hint => ({ hint, ok: true });
const THREE = { matched: true, words: [{ word: 'three', sounds: [{ hint: 'th in think', ok: false, heard: 's in sun' }, ok('r in red')] }, { word: 'men', sounds: [ok('m in man')] }] };
const IMPROVE = { id: 'improve', syllables: ['im', 'prove'], stress: 1 };

test('tips name the sound that was heard and the one to aim for', () => {
  const f = soundFeedback(THREE);
  expect(f).toMatchObject({ tone: 'gentle', title: '1 of 2 words clear', tips: ['“three”: I heard s in sun. Aim for th in think.'] });
  expect(f.words).toEqual([{ word: 'three', ok: false }, { word: 'men', ok: true }]);
  const missing = soundFeedback({ matched: true, words: [{ word: 'have', sounds: [{ hint: 'v in very', ok: false, heard: null }] }] });
  expect(missing.title).toBe('Nearly there!');
  expect(missing.tips[0]).toContain("couldn't hear the sound of v in very");
});

test('stress: right, wrong and unclear, with syllables named only when they line up', () => {
  const words = [{ word: 'improve', sounds: [ok('p in pen')] }];
  const say = (stress, word = IMPROVE) => soundFeedback({ matched: true, words, stress }, word);
  expect(say({ syllables: 2, expected: 1, heard: 1 })).toMatchObject({ tone: 'good', stressTip: 'Your stress was right, on “prove”.' });
  expect(say({ syllables: 2, expected: 1, heard: 0 })).toMatchObject({ tone: 'gentle', stressTip: 'You stressed “im”. Make “prove” the longest and loudest.' });
  expect(say({ syllables: 2, expected: 1, heard: null }).tone).toBe('good');
  expect(say({ syllables: 3, expected: 1, heard: 0 }).stressTip).toContain('the first part');
  expect(soundFeedback({ matched: true, words })).toMatchObject({ tone: 'good', stressTip: undefined });
});

let app;
const text = () => JSON.stringify(app.toJSON());
const press = async label => {
  const hit = app.root.findAll(n => (n.props.label === label || n.props.accessibilityLabel === label) && typeof n.props.onPress === 'function' && !n.props.disabled)[0];
  if (!hit) {
    throw new Error(`No button "${label}"`);
  }
  await act(async () => hit.props.onPress());
};
/** Records two seconds that sound like speech. */
const record = async () => {
  await press('Tap to record');
  const heard = Sound.addRecordBackListener.mock.calls.pop()[0];
  await act(async () => {
    for (let i = 1; i <= 20; i++) {
      heard({ currentPosition: i * 100, currentMetering: i % 4 ? -18 : -55 });
    }
  });
  await press('Tap to stop');
};
beforeEach(async () => {
  jest.clearAllMocks();
  mockGet.mockResolvedValue({ data: { ready: true, sounds: true } });
  await act(async () => {
    app = Renderer.create(
      <ProgressProvider>
        <Articulation route={{ params: { text: 'three men' } }} navigation={{ goBack: jest.fn() }} />
      </ProgressProvider>,
    );
  });
  await press('My sounds');
});
afterEach(async () => act(async () => app.unmount()));

test('a recording is checked and explained', async () => {
  mockPost.mockResolvedValue({ data: THREE });
  await record();
  expect(mockPost).toHaveBeenCalledWith('/pronunciation', { text: 'three men', audio: 'YXVkaW8=' }, { headers: undefined });
  expect(text()).toContain('Aim for th in think');
  expect(text()).toContain('Play my recording');
});

test('without the helper nothing is sent, and other problems are explained', async () => {
  mockGet.mockResolvedValue({ data: { ready: true } }); // An older helper that cannot check sounds.
  await record();
  expect(mockPost).not.toHaveBeenCalled();
  expect(text()).toContain("needs Mimora's helper on your computer");
  await press('My words');
  await press('My sounds');
  mockGet.mockResolvedValue({ data: { sounds: true } });
  mockPost.mockRejectedValue({ response: { status: 422 } });
  await record();
  expect(text()).toContain("don't know how that word should sound");
  await press('My words');
  await press('My sounds');
  mockPost.mockResolvedValue({ data: { matched: true, words: [{ word: 5 }] } });
  await record();
  expect(text()).toContain("couldn't check that recording");
});

test('an answer that arrives after leaving the page is ignored', async () => {
  let answer;
  mockPost.mockReturnValue(new Promise(r => (answer = r)));
  await record();
  expect(text()).toContain('Checking your sounds');
  await act(async () => app.update(<ProgressProvider><></></ProgressProvider>));
  await act(async () => answer({ data: THREE }));
  expect(text() ?? '').not.toContain('Aim for');
});
