import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteDoc, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { mergeProgress } from '../utils/progress';
import { db } from './firebase';

const GUEST_KEY = 'articulation/state/v1';
const keyFor = uid => (uid ? `${GUEST_KEY}/${uid}` : GUEST_KEY);

export const loadLocal = async uid => {
  try {
    const raw = await AsyncStorage.getItem(keyFor(uid));
    return raw ? JSON.parse(raw) : undefined;
  } catch (e) {
    console.warn('Could not load saved progress', e);
    return undefined;
  }
};

export const saveLocal = (uid, state) =>
  AsyncStorage.setItem(keyFor(uid), JSON.stringify(state)).catch(e => console.warn('Could not save progress', e));

export const clearLocal = uid => AsyncStorage.removeItem(keyFor(uid)).catch(() => {});

const LOOK_KEY = 'articulation/voxy';
/** The robot's look is also kept on its own, so the opening screen has it before any progress is loaded. */
export const loadLook = () => AsyncStorage.getItem(LOOK_KEY).catch(() => null);
export const saveLook = id => AsyncStorage.setItem(LOOK_KEY, id).catch(() => {});

const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error('Timed out'), { code: 'unavailable' })), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });

// Accounts being deleted, so that a save already on its way cannot bring their record back.
const closing = new Set();

// Firestore returns map keys in its own order.
const sorted = x =>
  Array.isArray(x)
    ? x.map(sorted)
    : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => [k, sorted(x[k])]))
    : x;
export const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

/**
 * Joins this phone's progress with the account's copy in one step, so two phones in use at the same
 * time never overwrite each other. Resolves to the joined progress, or to undefined when neither side
 * has any. Rejects when offline.
 */
export const syncRemote = (uid, local) => {
  if (closing.has(uid)) {
    return Promise.reject(new Error('This account is being deleted'));
  }
  const ref = doc(db, 'users', uid);
  const work = runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const remote = snap.exists() ? snap.data().progress : undefined;
    const joined = local && remote ? mergeProgress(local, remote) : local ?? remote;
    if (closing.has(uid)) {
      throw new Error('This account is being deleted');
    }
    if (joined && !same(joined, remote)) {
      tx.set(ref, { progress: joined, updatedAt: serverTimestamp() });
    }
    return joined;
  });
  return withTimeout(work, 8000);
};

/** Runs `finish` once the account's record is gone. Saving starts again if either step fails. */
export const deleteRemote = async (uid, finish) => {
  closing.add(uid);
  try {
    await withTimeout(deleteDoc(doc(db, 'users', uid)), 10000);
    await finish();
  } catch (e) {
    closing.delete(uid);
    throw e;
  }
};
