import React from 'react';
import { SpeechRecognizer as mic } from 'react-native-nitro-speech';
import Renderer, { act } from 'react-test-renderer';
import App from '../App';
import { voxy as mascot } from '../src/components/VoxyMascot';
import { TOPICS } from '../src/data/content';

let app;
const wait = ms => act(async () => jest.advanceTimersByTime(ms));
const text = () => JSON.stringify(app.toJSON());
const find = label =>
  app.root.findAll(n => (n.props.label === label || n.props.accessibilityLabel === label || n.props.title === label) && typeof n.props.onPress === 'function');
const press = async label => {
  const hits = find(label);
  if (!hits.length) {
    throw new Error(`No control labelled "${label}"`);
  }
  const hit = hits[hits.length - 1];
  if (hit.props.disabled) {
    throw new Error(`"${label}" is disabled`);
  }
  await act(async () => hit.props.onPress());
  await wait(600);
};
/** Voxy's expression on the screen in front. */
const voxy = () => app.root.findAll(n => typeof n.type === 'string' && /^Voxy, /.test(n.props.accessibilityLabel)).pop().props.accessibilityLabel.slice(6);
const type = (label, value) =>
  act(async () => app.root.findAll(n => n.props.accessibilityLabel === label && n.props.onChangeText)[0].props.onChangeText(value));

beforeAll(async () => {
  jest.useFakeTimers();
  await act(async () => {
    app = Renderer.create(<App />);
  });
});
afterAll(async () => {
  await act(async () => app.unmount());
  jest.useRealTimers();
});

test('splash, then login', async () => {
  expect(text()).toContain('Find your voice');
  expect(voxy()).toBe('welcome');
  await wait(2000);
  expect(text()).toContain('Welcome!');
});

test('Voxy looks away while a password is typed', async () => {
  const field = label => app.root.findAll(n => n.props.accessibilityLabel === label && n.props.onFocus && n.props.onChangeText)[0].props;
  await wait(3000);
  expect(voxy()).toBe('welcome');
  await act(async () => field('Password').onFocus());
  expect(voxy()).toBe('shy');
  await act(async () => field('Password').onBlur());
  await act(async () => field('Email').onFocus());
  expect(voxy()).toBe('welcome');
  await act(async () => field('Email').onBlur());
});

test('forms explain mistakes and say when accounts are off', async () => {
  await press('Log in');
  expect(text()).toContain('full email address');
  await type('Email', 'learner@example.com');
  await type('Password', 'practice-1');
  await press('Log in');
  expect(text()).toContain('Accounts are not switched on yet');
  await press('Create an account');
  await type('Password', 'short');
  await press('Register');
  expect(text()).toContain('at least 8 characters');
});

test('onboarding with a level check', async () => {
  await press('Continue without an account');
  await press('Get started');
  await press('Not sure? Take a 2-minute test');
  for (const a of ['fast', 'to buy', 'to delay', 'to argue', 'sweet']) {
    await press(a);
  }
  // The microphone is refused, so the learner skips speaking and still gets a level.
  await press('Tap and speak');
  await act(async () => mic.onPermissionDenied());
  expect(text()).toContain('I need the microphone');
  await press('Skip the speaking part');
  expect(text()).toContain('based on words only');
  await press('Use Intermediate');
  expect(text()).toContain('Intermediate looks like a good fit');
  await press('Continue');
  await press('Tamil (தமிழ்)');
  await press('Continue');
  await press('Speak up at work');
  await press('Continue');
  await press('10 minutes');
  await press('Continue');
  await press('Start learning');
  expect(text()).toContain('Ready to improve your English today?');
});

test('learning a word updates the goal, and an easier day shrinks it', async () => {
  await press('Need an easier day?');
  expect(text()).toContain('Even one word makes progress!');
  await press('Start learning');
  await press('Mark as Learned');
  expect(text()).toContain('Another word is yours');
  await press('Next word');
  await press('Mark as Learned');
  await press('Next word');
  await press('Mark as Learned');
  expect(app.root.findAll(n => n.props.accessibilityLabel === 'Voxy, celebrating').length).toBeGreaterThan(0);
  expect(text()).toContain('Next word');
});

const back = async () => {
  const { navigation } = app.root.findAll(n => n.props.navigation?.goBack && n.props.route).pop().props;
  await act(async () => navigation.popToTop());
  await wait(600);
};

test('a whole quiz ends in a result and can be retried', async () => {
  await back();
  await press('Practice');
  await press('Quiz');
  for (let i = 0; i < 10; i++) {
    const options = app.root.findAll(n => n.props.label && 'tone' in n.props && typeof n.props.onPress === 'function' && 'disabled' in n.props);
    await act(async () => options[0].props.onPress());
    await wait(300);
    expect(text()).toMatch(/Excellent!|That's okay!/);
    expect(voxy()).toBe(text().includes('Excellent!') ? 'correct' : 'encouraging');
    await press(i === 9 ? 'See my result' : 'Next question');
  }
  expect(text()).toContain('Retry quiz');
  expect(voxy()).toBe('celebrating');
  await press('Retry quiz');
  await back();
});

test('flashcards flip and mark', async () => {
  await press('Practice');
  await press('Flashcards');
  await press('Known');
  await press('Need practice');
  await press('Previous card');
  expect(text()).toContain('Practising');
  await back();
});

test('articulation shows what was missed', async () => {
  await press('Practice');
  await press('Articulation');
  await press('Tap and speak');
  await act(async () => mic.onReadyForSpeech());
  expect(voxy()).toBe('listening');
  await act(async () => mic.onResult(['hello']));
  await act(async () => mic.onRecordingStopped());
  await wait(500);
  expect(text()).toContain('What your phone heard');
  expect(text()).toContain('Thanks for giving it a go!');
  await back();
});

test('a one-minute talk ends by itself with feedback', async () => {
  await press('Practice');
  await press('One-minute talk');
  expect(TOPICS.some(t => text().includes(t.title))).toBe(true);
  await press('Prepare for 30 seconds');
  await press("I'm ready to speak");
  await act(async () => mic.onReadyForSpeech());
  await act(async () => mic.onResult(['I enjoy learning because it helps me at work']));
  await wait(61_000);
  await act(async () => mic.onRecordingStopped?.());
  await wait(500);
  expect(text()).toContain('A full minute in English!');
  expect(voxy()).toBe('correct');
  expect(text()).toContain('For next time');
  await back();
});

test('progress, profile and settings', async () => {
  await press('Progress');
  expect(text()).toContain('30-day challenge');
  await press('New words');
  await press('Profile');
  expect(text()).toContain('Guest learner');
  await press('Settings');
  await press('Street Voxy');
  const looks = app.root.findAll(n => n.props.accessibilityRole === 'button' && n.props.accessibilityState?.selected && / Voxy$/.test(n.props.accessibilityLabel));
  expect(new Set(looks.map(n => n.props.accessibilityLabel))).toEqual(new Set(['Street Voxy']));
  expect(mascot.robot()).toBe('street'); // Every other screen follows the choice.
  await press('5 words');
  await press('Take the level test');
  for (const a of ['heavy', 'to throw', 'to delay', 'to argue', 'sweet']) {
    await press(a);
  }
  const speak = async words => {
    await press('Tap and speak');
    await act(async () => mic.onReadyForSpeech());
    await act(async () => mic.onResult([words]));
    await press('Tap to stop');
    await act(async () => mic.onRecordingStopped());
  };
  await speak('I like to drink tea with my family in the evening');
  expect(text()).toContain('I caught 11 of 11 words.');
  await press('Next');
  await speak('although the train was delayed we managed to arrive before the meeting started');
  await press('Next');
  await speak('I am Asha from Madurai and I study computer science because I enjoy building apps that help people in my town');
  await press('See my level');
  expect(app.root.findAll(n => n.type === 'View' && n.props.accessibilityLabel === 'Speaking')[0].props.accessibilityValue).toMatchObject({ now: 3, max: 3 });
  await press('Use Intermediate'); // Words alone would say Beginner.
  expect(text()).toContain('Daily target');
  await back();
  expect(text()).toContain('5 words');
});
