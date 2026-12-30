import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, setLogLevel, terminate } from 'firebase/firestore';
import * as authService from '../src/services/authService';
import { auth, db } from '../src/services/firebase';
import { askGoogle, forgetGoogle } from '../src/services/googleService';
import { loadLocal, saveLocal, syncRemote } from '../src/services/progressService';
import { initialState, reducer } from '../src/utils/progress';

const PROJECT = 'demo-mimora';
const AUTH = 'http://127.0.0.1:9099';
const PASSWORD = 'made-up-pass-1';
const DAY = '2026-12-29';
let n = 0;
const newEmail = () => `learner${Date.now()}x${++n}@example.com`;
const codes = async () => (await (await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes ?? [];
const act = (s, ...actions) => actions.reduce((x, a) => reducer(x, a, DAY, a.at ?? 1000), s);
const start = () => act(initialState(DAY), { type: 'onboard', prefs: { level: 1, language: 'ta', target: 10 } });

// A second phone: its own Firebase connection, signed in separately.
const other = initializeApp({ apiKey: 'demo-key', projectId: PROJECT, appId: 'demo-app' }, 'other');
const otherAuth = getAuth(other);
const otherDb = getFirestore(other);

beforeAll(() => {
  setLogLevel('silent'); // Refused requests are expected here.
  connectAuthEmulator(auth, AUTH, { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectAuthEmulator(otherAuth, AUTH, { disableWarnings: true });
  connectFirestoreEmulator(otherDb, '127.0.0.1', 8080);
});
afterAll(async () => {
  await Promise.all([terminate(db), terminate(otherDb)]);
  await deleteApp(other);
});

const join = async () => {
  const email = newEmail();
  const user = await authService.register(' Asha ', email, PASSWORD);
  return { ...user, email };
};
const record = async uid => (await getDoc(doc(db, 'users', uid))).data()?.progress;

test('register, log out, log in, and friendly mistakes', async () => {
  const me = await join();
  expect(me.name).toBe('Asha');
  expect(me.verified).toBe(false);
  await authService.logout();
  await expect(authService.login(me.email, 'not-the-password')).rejects.toThrow('do not match');
  await expect(authService.register('Asha', me.email, PASSWORD)).rejects.toThrow('already have an account');
  await authService.login(me.email, PASSWORD);
  expect(auth.currentUser.uid).toBe(me.uid);
});

test('the confirmation email is sent, and confirming it shows', async () => {
  const me = await join();
  const mail = (await codes()).filter(c => c.email === me.email && c.requestType === 'VERIFY_EMAIL');
  expect(mail).toHaveLength(1);
  await fetch(mail[0].oobLink);
  expect((await authService.refreshUser()).verified).toBe(true);
});

test('a reset link changes the password and unknown emails are not revealed', async () => {
  const me = await join();
  await authService.resetPassword(me.email);
  const mail = (await codes()).filter(c => c.email === me.email && c.requestType === 'PASSWORD_RESET').pop();
  await fetch(`${mail.oobLink}&newPassword=another-pass-2`);
  await authService.logout();
  await authService.login(me.email, 'another-pass-2');
  await expect(authService.resetPassword('nobody@example.com')).resolves.toBeUndefined();
});

test('progress is saved and read back whole', async () => {
  const { uid } = await join();
  expect(await syncRemote(uid, undefined)).toBeUndefined();
  const mine = act(start(), { type: 'learn', id: 'improve' }, { type: 'finish', exercise: 'quiz' }, { type: 'review', id: 'polite', remembered: false });
  await syncRemote(uid, mine);
  expect(await syncRemote(uid, undefined)).toEqual(mine);
});

test('two phones saving at the same moment both keep their words', async () => {
  const { uid } = await join();
  const words = ['improve', 'polite', 'confident', 'borrow', 'arrive'];
  await Promise.all(words.map(id => syncRemote(uid, act(start(), { type: 'learn', id }))));
  expect(Object.keys((await record(uid)).cards).sort()).toEqual([...words].sort());
});

test('starting over on one phone is not undone by the other', async () => {
  const { uid } = await join();
  const learned = act(start(), { type: 'learn', id: 'improve' });
  await syncRemote(uid, learned);
  await syncRemote(uid, act(learned, { type: 'reset', at: 9000 }));
  expect((await syncRemote(uid, learned)).cards).toEqual({});
  expect((await record(uid)).cards).toEqual({});
});

test('deleting an account needs the password and leaves nothing behind', async () => {
  const me = await join();
  const mine = act(start(), { type: 'learn', id: 'improve' });
  await saveLocal(me.uid, mine);
  await syncRemote(me.uid, mine);
  await expect(authService.deleteAccount('wrong-password')).rejects.toThrow('Nothing was deleted');
  expect(await record(me.uid)).toBeTruthy();

  const late = authService.deleteAccount(PASSWORD);
  await late;
  await expect(syncRemote(me.uid, mine)).rejects.toThrow('being deleted');
  expect(auth.currentUser).toBeNull();
  expect(await loadLocal(me.uid)).toBeUndefined();
  await expect(authService.login(me.email, PASSWORD)).rejects.toThrow('do not match');
  const left = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/users/${me.uid}`, { headers: { Authorization: 'Bearer owner' } });
  expect(left.status).toBe(404);
});

describe('Google', () => {
  // The local Firebase accepts this instead of a token signed by Google.
  const choose = email => askGoogle.mockResolvedValueOnce(JSON.stringify({ sub: `g-${email}`, email, email_verified: true, name: 'Ravi' }));
  const closes = () => askGoogle.mockRejectedValueOnce(Object.assign(new Error('closed'), { code: 'cancelled' }));
  beforeEach(() => authService.logout());

  test('creates an account once, and comes back to it', async () => {
    const email = newEmail();
    choose(email);
    await authService.loginWithGoogle();
    const { uid } = auth.currentUser;
    expect(await authService.refreshUser()).toEqual({ uid, name: 'Ravi', email, verified: true, hasPassword: false });
    await syncRemote(uid, act(start(), { type: 'learn', id: 'improve' }));
    await authService.logout();
    expect(forgetGoogle).toHaveBeenCalled();
    choose(email);
    await authService.loginWithGoogle();
    expect(auth.currentUser.uid).toBe(uid);
    expect((await syncRemote(uid, undefined)).cards.improve).toBeTruthy();
  });

  test('closing the window changes nothing, and problems are explained', async () => {
    closes();
    await expect(authService.loginWithGoogle()).resolves.toBeUndefined();
    expect(auth.currentUser).toBeNull();
    askGoogle.mockRejectedValueOnce(Object.assign(new Error('none'), { code: 'unavailable' }));
    await expect(authService.loginWithGoogle()).rejects.toThrow('No Google account was found');
    askGoogle.mockRejectedValueOnce(Object.assign(new Error('odd'), { code: 'failed' }));
    await expect(authService.loginWithGoogle()).rejects.toThrow('did not work');
  });

  test.each([true, false])('joins the account that has the same email (confirmed: %s)', async confirmed => {
    const me = await join();
    if (confirmed) {
      await fetch((await codes()).filter(c => c.email === me.email).pop().oobLink);
    }
    await syncRemote(me.uid, act(start(), { type: 'learn', id: 'polite' }));
    await authService.logout();
    choose(me.email);
    await authService.loginWithGoogle();
    expect(auth.currentUser.uid).toBe(me.uid);
    expect((await syncRemote(me.uid, undefined)).cards.polite).toBeTruthy();
    // Nobody can prove who set the password of an unconfirmed email, so Firebase drops it.
    expect((await authService.refreshUser()).hasPassword).toBe(confirmed);
  });

  test('deleting asks Google again, and only the same account will do', async () => {
    const email = newEmail();
    choose(email);
    await authService.loginWithGoogle();
    const { uid } = auth.currentUser;
    const mine = act(start(), { type: 'learn', id: 'improve' });
    await syncRemote(uid, mine);
    closes();
    expect(await authService.deleteAccount()).toBe(false);
    choose(newEmail());
    await expect(authService.deleteAccount()).rejects.toThrow('Nothing was deleted');
    expect((await record(uid)).cards.improve).toBeTruthy();
    choose(email);
    expect(await authService.deleteAccount()).toBe(true);
    expect(auth.currentUser).toBeNull();
  });
});

describe('database rules', () => {
  const refused = p => expect(p).rejects.toMatchObject({ code: 'permission-denied' });
  const put = (base, uid, data) => setDoc(doc(base, 'users', uid), data);
  const good = () => ({ progress: start(), updatedAt: serverTimestamp() });

  test('nobody else can read, change, delete or list a record', async () => {
    const victim = await join();
    await syncRemote(victim.uid, start());
    const path = doc(otherDb, 'users', victim.uid);
    const attack = async () => {
      await refused(getDoc(path));
      await refused(put(otherDb, victim.uid, good()));
      await refused(deleteDoc(path));
      await refused(getDocs(collection(otherDb, 'users')));
    };
    await attack(); // Signed out.
    const thief = await join();
    await signInWithEmailAndPassword(otherAuth, thief.email, PASSWORD);
    await attack(); // Signed in as someone else.
  });

  test('a record must look like progress', async () => {
    const { uid } = await join();
    await put(db, uid, good());
    const { cards, ...missing } = start();
    const many = Object.fromEntries(Array.from({ length: 5001 }, (_, i) => [`w${i}`, 1]));
    await refused(put(db, uid, { ...good(), admin: true }));
    await refused(put(db, uid, { ...good(), updatedAt: new Date(0) }));
    await refused(put(db, uid, { progress: 'hello', updatedAt: serverTimestamp() }));
    await refused(put(db, uid, { ...good(), progress: missing }));
    await refused(put(db, uid, { ...good(), progress: { ...start(), cards: many } }));
    await refused(setDoc(doc(db, 'elsewhere', uid), { a: 1 }));
    expect(cards).toEqual({});
  });
});
