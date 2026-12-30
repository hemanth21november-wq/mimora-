import Speech from '@mhpdev/react-native-speech';
import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { DEFAULT_ROBOT, EXPRESSIONS, ROBOTS, Voxy, VoxyMascot, voxy } from '../src/components/VoxyMascot';
import { initialState, upgrade } from '../src/utils/progress';
import { createVoxyController, IDLE_MS, REACTIONS } from '../src/components/VoxyMascot/VoxyController';
import { blend, SHAPES } from '../src/components/VoxyMascot/VoxyExpressions';
import { stopSpeaking } from '../src/services/speechService';

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  voxy.stop();
  jest.useRealTimers();
});

describe('controller', () => {
  test('a reaction shows for a moment, then the screen has its own mood back', () => {
    const c = createVoxyController();
    c.react('answerCorrect');
    expect(c.expression('thinking')).toBe('correct');
    jest.advanceTimersByTime(REACTIONS.answerCorrect.ms);
    expect(c.expression('thinking')).toBe('thinking');
    c.stop();
  });

  test('a new reaction replaces the last and gets its full time', () => {
    const c = createVoxyController();
    c.react('answerCorrect');
    jest.advanceTimersByTime(2000);
    c.react('answerWrong');
    jest.advanceTimersByTime(2000);
    expect(c.expression('happy')).toBe('encouraging');
    c.settle();
    expect(c.expression('happy')).toBe('happy');
    c.stop();
  });

  test('listening comes before speaking, and both before reactions', () => {
    const c = createVoxyController();
    c.react('lessonCompleted');
    c.begin('speaking');
    expect(c.expression('happy')).toBe('speaking');
    c.begin('listening');
    expect(c.expression('happy')).toBe('listening');
    c.end('listening');
    c.end('speaking');
    c.end('speaking'); // An extra end must not break the next start.
    expect(c.expression('happy')).toBe('celebrating');
    c.begin('speaking');
    expect(c.expression('happy')).toBe('speaking');
    c.stop();
  });

  test('sleeps when nobody is there and wakes on a touch', () => {
    const c = createVoxyController();
    const heard = jest.fn();
    c.subscribe(heard);
    c.touch();
    jest.advanceTimersByTime(IDLE_MS);
    expect(c.expression('happy')).toBe('idle');
    c.touch();
    expect(c.expression('happy')).toBe('happy');
    expect(heard).toHaveBeenCalledTimes(2);
    c.stop();
  });

  test('every reaction has an expression that exists', () => {
    Object.values(REACTIONS).forEach(r => expect(EXPRESSIONS[r.expression]).toBeDefined());
  });
});

test('every robot can be worn, and an unknown one falls back', () => {
  const c = createVoxyController();
  const heard = jest.fn();
  c.subscribe(heard);
  expect(c.robot()).toBe(DEFAULT_ROBOT);
  ROBOTS.forEach(r => {
    c.wear(r.id);
    expect(c.robot()).toBe(r.id);
  });
  expect(heard).toHaveBeenCalledTimes(ROBOTS.length - 1); // Wearing the same look again is not a change.
  c.wear('removed-robot');
  expect(c.robot()).toBe(DEFAULT_ROBOT);
  c.wear(undefined);
  expect(c.robot()).toBe(DEFAULT_ROBOT);
  c.stop();
});

test('any two expressions can blend', () => {
  const names = Object.keys(SHAPES);
  expect(names).toHaveLength(11);
  names.forEach(a =>
    names.forEach(b => {
      expect(blend(SHAPES[a], SHAPES[b], 1)).toEqual(SHAPES[b]);
      expect(JSON.stringify(blend(SHAPES[a], SHAPES[b], 0.5))).not.toMatch(/NaN|null/);
    }),
  );
});

test('the phone voice starts and stops the speaking face', async () => {
  const { send } = Speech;
  send.onStart({ id: 'a' });
  expect(voxy.expression('happy')).toBe('speaking');
  // A new sentence starts before the old one reports its end.
  send.onStart({ id: 'b' });
  send.onStopped({ id: 'a' });
  expect(voxy.expression('happy')).toBe('speaking');
  send.onFinish({ id: 'b' });
  expect(voxy.expression('happy')).toBe('happy');
  send.onStart({ id: 'c' });
  stopSpeaking();
  await Promise.resolve();
  await Promise.resolve();
  expect(voxy.expression('happy')).toBe('happy');
});

describe('mascot', () => {
  const show = async props => {
    let view;
    await act(async () => {
      view = Renderer.create(<VoxyMascot {...props} />);
    });
    return view;
  };
  const label = view => view.toJSON().props.accessibilityLabel;

  test('changes expression and reports when the change is complete', async () => {
    const done = jest.fn();
    const view = await show({ expression: 'happy', size: 180, onAnimationComplete: done });
    for (const expression of Object.keys(EXPRESSIONS).filter(e => e !== 'happy')) {
      done.mockClear();
      await act(async () => view.update(<VoxyMascot expression={expression} size={180} onAnimationComplete={done} />));
      await act(async () => jest.advanceTimersByTime(1500));
      expect(label(view)).toBe(`Voxy, ${expression}`);
      expect(done.mock.calls).toEqual([[expression]]);
    }
    await act(async () => view.unmount());
  });

  test('all robots show in every expression, as a head and as a whole figure', async () => {
    for (const { id, head, body } of ROBOTS) {
      for (const size of [96, 220]) {
        const view = await show({ expression: 'happy', size, robot: id });
        for (const expression of Object.keys(EXPRESSIONS)) {
          await act(async () => view.update(<VoxyMascot expression={expression} size={size} robot={id} />));
          await act(async () => jest.advanceTimersByTime(400));
          expect(label(view)).toBe(`Voxy, ${expression}`);
        }
        const pictures = view.root.findAll(n => typeof n.type === 'string' && n.props.source).map(n => n.props.source);
        expect(pictures).toContain(head);
        expect(pictures.includes(body)).toBe(size === 220);
        await act(async () => view.unmount());
      }
    }
  });

  test('a tap makes it laugh for a moment', async () => {
    let view;
    await act(async () => {
      view = Renderer.create(<Voxy mood="thinking" />);
    });
    const face = () => view.root.findByType(VoxyMascot).props;
    expect(face().expression).toBe('thinking');
    await act(async () => view.root.findAll(n => n.props.onPress)[0].props.onPress());
    expect(face()).toMatchObject({ expression: 'correct', pokes: 1 });
    await act(async () => jest.advanceTimersByTime(REACTIONS.tapped.ms));
    expect(face().expression).toBe('thinking');
    await act(async () => view.unmount());
  });

  test('stays still when not animated, and an unknown expression falls back', async () => {
    const view = await show({ expression: 'supportive', animated: false });
    expect(label(view)).toBe('Voxy, happy');
    const before = JSON.stringify(view.toJSON());
    await act(async () => jest.advanceTimersByTime(20_000));
    expect(JSON.stringify(view.toJSON())).toBe(before);
    await act(async () => view.unmount());
  });
});

test('new learners meet the robot on the app icon, and a saved choice is kept', () => {
  expect(DEFAULT_ROBOT).toBe('space');
  expect(initialState('2026-12-30').prefs.voxy).toBe(DEFAULT_ROBOT);
  const saved = initialState('2026-12-30');
  expect(upgrade({ ...saved, prefs: { ...saved.prefs, voxy: 'coach' } }).prefs.voxy).toBe('coach');
});
