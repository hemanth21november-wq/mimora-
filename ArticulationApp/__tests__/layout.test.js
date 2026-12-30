import React from 'react';
import { Dimensions, TextInput } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import { Field } from '../src/components/Inputs';
import { Screen } from '../src/components/Screen';
import { T } from '../src/components/Text';
import { layoutOf } from '../src/hooks/useLayout';
import { Login } from '../src/screens/auth/Login';

jest.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ login: jest.fn() }) }));

const kind = (width, height) => {
  const l = layoutOf({ width, height });
  return ['sideways', 'tablet', 'small'].filter(k => l[k]).join() || 'phone';
};

test('every screen is one kind of layout', () => {
  expect(kind(393, 873)).toBe('phone');
  expect(kind(320, 568)).toBe('small');
  expect(kind(873, 393)).toBe('sideways');
  expect(kind(568, 320)).toBe('sideways');
  expect(kind(800, 1280)).toBe('tablet');
  expect(kind(1280, 800)).toBe('tablet');
  expect(kind(673, 841)).toBe('phone'); // An open foldable.
  expect(kind(400, 380)).toBe('small'); // Half of a split screen.
});

describe('turning the phone', () => {
  const turn = (width, height) => {
    const size = { width, height, scale: 2, fontScale: 1 };
    return act(async () => Dimensions.set({ window: size, screen: size }));
  };
  const SIZES = [[873, 393], [800, 1280], [320, 568], [393, 873]];
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const keeps = async (ui, words) => {
    await turn(393, 873);
    let view;
    await act(async () => {
      view = Renderer.create(ui);
    });
    const box = () => view.root.findAllByType(TextInput)[0];
    const first = box().instance ?? box();
    await act(async () => box().props.onChangeText?.('asha@example.com'));
    for (const [w, h] of SIZES) {
      await turn(w, h);
      expect(box().instance ?? box()).toBe(first); // The very same box, not a new empty one.
      expect(JSON.stringify(view.toJSON())).toContain(words);
    }
    const value = box().props.value;
    await act(async () => view.unmount());
    return value;
  };

  test('keeps what was typed on the login page', async () => {
    expect(await keeps(<Login navigation={{ navigate: jest.fn() }} />, 'Welcome!')).toBe('asha@example.com');
  });

  test('keeps the content of pages with a header, a footer or both', async () => {
    const box = <Field label="Email" />;
    await keeps(<Screen tab title="Words" hero={<T>hero</T>}>{box}</Screen>, 'hero');
    await keeps(<Screen footer={<T>foot</T>}>{box}</Screen>, 'foot');
    await keeps(<Screen full hero={<T>hero</T>} footer={<T>foot</T>}>{box}</Screen>, 'foot');
  });
});
