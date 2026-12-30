import React from 'react';
import { Text } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import { FadeIn } from '../src/components/FadeIn';
import { Press } from '../src/components/Press';
import { Screen } from '../src/components/Screen';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const show = async element => {
  let view;
  await act(async () => {
    view = Renderer.create(element);
  });
  return view;
};

test('a page brings its blocks in one by one, and later ones without waiting', async () => {
  const page = more => (
    <Screen>
      <Text>one</Text>
      <>
        <Text>two</Text>
        {more ? <Text>feedback</Text> : null}
      </>
    </Screen>
  );
  const view = await show(page(false));
  const delays = () => view.root.findAllByType(FadeIn).map(f => f.props.delay);
  expect(delays()).toEqual([0, 45]);
  await act(async () => view.update(page(true)));
  expect(delays()).toEqual([0, 0, 0]);
  expect(JSON.stringify(view.toJSON())).toContain('feedback');
  await act(async () => view.unmount());
});

test('a button that is disabled while held returns to full size', async () => {
  const button = disabled => (
    <Press accessibilityLabel="Go" disabled={disabled} onPress={() => {}}>
      <Text>Go</Text>
    </Press>
  );
  const view = await show(button(false));
  const inner = () => view.root.findAll(n => n.props.onPressIn && n.props.accessibilityLabel === 'Go')[0];
  await act(async () => {
    inner().props.onPressIn();
    jest.advanceTimersByTime(400);
  });
  await act(async () => view.update(button(true)));
  expect(JSON.stringify(view.toJSON())).toContain('"scale":1}');
  await act(async () => view.unmount());
});
