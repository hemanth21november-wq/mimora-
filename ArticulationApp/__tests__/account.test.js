import React from 'react';
import { Text } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import { ProgressProvider, useProgress } from '../src/context/ProgressContext';
import { WordCard } from '../src/components/WordCard';
import { Vocabulary } from '../src/screens/vocabulary/Vocabulary';
import { Login } from '../src/screens/auth/Login';
import { Register } from '../src/screens/auth/Register';
import { DeleteAccount } from '../src/screens/profile/DeleteAccount';
import { Profile } from '../src/screens/profile/Profile';
import * as service from '../src/services/progressService';
import { dayKey } from '../src/utils/dates';
import { initialState, mergeProgress, reducer } from '../src/utils/progress';

const mockAuth = {};
jest.mock('../src/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../src/services/firebase', () => ({ isConfigured: true }));
jest.mock('../src/services/googleService', () => ({ hasGoogle: true, askGoogle: jest.fn(), forgetGoogle: jest.fn() }));
jest.mock('../src/services/progressService', () => ({ ...jest.requireActual('../src/services/progressService'), syncRemote: jest.fn() }));

// Stands in for the account's record; the real one is covered by backend-tests.
let cloud;
let online;
const phone = (...actions) => actions.reduce((s, a) => reducer(s, a), reducer(initialState(), { type: 'onboard', prefs: { level: 1, language: 'ta', target: 10 } }));
let app;
let now;
const Probe = () => {
  now = useProgress();
  return null;
};
// In small steps, because React only responds between them.
const later = async ms => {
  for (let t = 0; t <= ms; t += 500) {
    await act(async () => jest.advanceTimersByTimeAsync(t ? 500 : 0));
  }
};
const open = async (uid, ui = <Probe />) => {
  await act(async () => {
    app = Renderer.create(<ProgressProvider uid={uid} loading={<Text>loading</Text>}>{ui}</ProgressProvider>);
  });
  await later(0);
};
const text = () => JSON.stringify(app.toJSON());

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  cloud = undefined;
  online = true;
  service.syncRemote.mockReset().mockImplementation(async (uid, local) => {
    if (!online) {
      throw new Error('offline');
    }
    cloud = local && cloud ? mergeProgress(local, cloud) : local ?? cloud;
    return cloud;
  });
});
afterEach(async () => {
  await act(async () => app.unmount());
  jest.useRealTimers();
});

test('a new account takes over what a guest learned', async () => {
  await service.saveLocal(undefined, phone({ type: 'learn', id: 'improve' }));
  await open('new');
  expect(now.state.cards.improve).toBeTruthy();
  expect(now.state.onboarded).toBe(true);
  await later(3000);
  expect(cloud.cards.improve).toBeTruthy();
  expect(now.sync).toBe('saved');
  expect(await service.loadLocal()).toBeUndefined();
});

test('an existing account keeps its own progress and leaves the guest alone', async () => {
  await service.saveLocal(undefined, phone({ type: 'learn', id: 'improve' }));
  cloud = phone({ type: 'learn', id: 'polite' });
  await open('old');
  expect(Object.keys(now.state.cards)).toEqual(['polite']);
  expect((await service.loadLocal()).cards.improve).toBeTruthy();
  await service.clearLocal();
});

test('words learned offline are saved by themselves once back online', async () => {
  cloud = phone();
  online = false;
  await open('away');
  await act(async () => now.dispatch({ type: 'onboard', prefs: {} }));
  await act(async () => now.dispatch({ type: 'learn', id: 'improve' }));
  await later(3000);
  expect(now.sync).toBe('offline');
  expect((await service.loadLocal('away')).cards.improve).toBeTruthy();
  online = true;
  await later(34000);
  expect(cloud.cards.improve).toBeTruthy();
  expect(now.sync).toBe('saved');
});

test('a phone with its own copy opens at once, then joins the account', async () => {
  await service.saveLocal('back', phone({ type: 'learn', id: 'improve' }));
  cloud = phone({ type: 'learn', id: 'polite' });
  service.syncRemote.mockImplementationOnce(() => new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000)));
  await open('back');
  expect(Object.keys(now.state.cards)).toEqual(['improve']);
  await later(50000);
  expect(Object.keys(now.state.cards).sort()).toEqual(['improve', 'polite']);
  expect(now.sync).toBe('saved');
});

test('words from another phone arrive with the next save, and saving then rests', async () => {
  cloud = phone();
  await open('two');
  await later(3000);
  cloud = reducer(cloud, { type: 'learn', id: 'polite' });
  await act(async () => now.dispatch({ type: 'learn', id: 'improve' }));
  await later(10000);
  expect(Object.keys(now.state.cards).sort()).toEqual(['improve', 'polite']);
  expect(now.state.today).toBe(dayKey());
  const calls = service.syncRemote.mock.calls.length;
  await later(120000);
  expect(service.syncRemote.mock.calls.length).toBe(calls);
});

const find = label => app.root.findAll(n => n.props.label === label && typeof n.props.onPress === 'function')[0];
const press = label => act(async () => find(label).props.onPress());

test('the profile asks for a confirmed email until there is one', async () => {
  Object.assign(mockAuth, {
    user: { uid: 'a', name: 'Asha', email: 'asha@example.com', verified: false },
    refreshUser: jest.fn(async () => ({ verified: false })),
    resendVerification: jest.fn(async () => {}),
  });
  await open('a', <Profile navigation={{ navigate: jest.fn() }} />);
  await press("I've confirmed it");
  expect(text()).toContain('Not confirmed yet');
  await press('Send the email again');
  expect(mockAuth.resendVerification).toHaveBeenCalled();
  mockAuth.user = { ...mockAuth.user, verified: true };
  await act(async () => app.update(<ProgressProvider uid="a"><Profile navigation={{}} /></ProgressProvider>));
  expect(text()).not.toContain('Confirm your email');
});

test('deleting an account needs a password and explains a wrong one', async () => {
  mockAuth.deleteAccount = jest.fn(async () => {
    throw new Error('That password is not right. Nothing was deleted.');
  });
  await open('b', <DeleteAccount navigation={{ goBack: jest.fn() }} />);
  await press('Delete my account');
  expect(mockAuth.deleteAccount).not.toHaveBeenCalled();
  const field = app.root.findAll(n => n.props.accessibilityLabel === 'Password' && n.props.onChangeText)[0];
  await act(async () => field.props.onChangeText('wrong'));
  await press('Delete my account');
  expect(mockAuth.deleteAccount).toHaveBeenCalledWith('wrong');
  expect(text()).toContain('Nothing was deleted');
});

test('someone who uses Google deletes their account with Google, not a password', async () => {
  mockAuth.user = { uid: 'g', email: 'ravi@example.com', hasPassword: false };
  mockAuth.deleteAccount = jest.fn(async () => {});
  await open('g', <DeleteAccount navigation={{ goBack: jest.fn() }} />);
  expect(app.root.findAll(n => n.props.accessibilityLabel === 'Password')).toHaveLength(0);
  await press('Confirm with Google and delete');
  expect(mockAuth.deleteAccount).toHaveBeenCalled();
});

test('the login page offers Google and explains a problem', async () => {
  mockAuth.loginWithGoogle = jest.fn(async () => {
    throw new Error('No Google account was found on this phone.');
  });
  await open(undefined, <Login navigation={{ navigate: jest.fn() }} />);
  await press('Continue with Google');
  expect(text()).toContain('No Google account was found');
});

test('learners need an account: neither page offers a way around it', async () => {
  for (const [Page, action] of [[Login, 'Log in'], [Register, 'Register']]) {
    await open(undefined, <Page navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(text()).toContain(action);
    expect(text()).not.toContain('without an account');
  }
});

test('the full word list is drawn in parts', async () => {
  await open(undefined, <Vocabulary navigation={{ navigate: jest.fn() }} />);
  await act(async () => app.root.findAll(n => n.props.accessibilityLabel === 'All' && n.props.onPress)[0].props.onPress());
  const cards = () => app.root.findAll(n => n.type === WordCard).length;
  expect(cards()).toBe(30);
  await press('Show more words');
  expect(cards()).toBe(60);
});
