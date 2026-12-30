import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isConfigured } from './firebase';
import { askGoogle, forgetGoogle } from './googleService';
import { clearLocal, deleteRemote } from './progressService';

const FRIENDLY = {
  'auth/invalid-credential': 'That email and password do not match. Please check them and try again.',
  'auth/wrong-password': 'That email and password do not match. Please check them and try again.',
  'auth/user-not-found': 'That email and password do not match. Please check them and try again.',
  'auth/email-already-in-use': 'You already have an account with this email. Try logging in.',
  'auth/invalid-email': 'That email address does not look complete.',
  'auth/weak-password': 'Please choose a longer password.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'You seem to be offline. Please check your connection and try again.',
  unavailable: 'You seem to be offline. Please check your connection and try again.',
  'auth/operation-not-allowed': 'Email login is not switched on in Firebase yet.',
};

export const NOT_CONFIGURED =
  'Accounts are not switched on yet. You can continue without one, and your progress will stay on this phone.';

export const friendlyError = e => FRIENDLY[e?.code] ?? 'Something went wrong. Please try again in a moment.';

class Friendly extends Error {}
const WRONG = ['auth/invalid-credential', 'auth/wrong-password'];

const run = async work => {
  if (!isConfigured) {
    throw new Error(NOT_CONFIGURED);
  }
  try {
    return await work();
  } catch (e) {
    throw e instanceof Friendly ? e : new Error(friendlyError(e));
  }
};

const usesPassword = u => u.providerData.some(p => p.providerId === 'password');
const toUser = u =>
  u ? { uid: u.uid, name: u.displayName ?? '', email: u.email ?? '', verified: u.emailVerified, hasPassword: usesPassword(u) } : null;

const GOOGLE = {
  unavailable: 'No Google account was found on this phone. Add one in the phone settings, or use your email.',
  'auth/user-mismatch': 'That is a different Google account. Nothing was deleted.',
  'auth/network-request-failed': FRIENDLY['auth/network-request-failed'],
  'auth/user-disabled': 'This account has been switched off.',
};
/** Hands Google's answer to `work`. Resolves to undefined when the learner closes the window. */
const withGoogle = async work => {
  try {
    return await work(GoogleAuthProvider.credential(await askGoogle()));
  } catch (e) {
    if (e?.code === 'cancelled') {
      return undefined;
    }
    console.warn('Google sign-in:', e?.code, e?.message);
    throw new Friendly(GOOGLE[e?.code] ?? 'Google sign-in did not work. Please try again, or use your email.');
  }
};

export const watchUser = onChange => {
  if (!isConfigured) {
    onChange(null);
    return () => {};
  }
  return onAuthStateChanged(auth, u => onChange(toUser(u)));
};

export const login = (email, password) => run(() => signInWithEmailAndPassword(auth, email.trim(), password));

/** Also creates the account the first time. An account with the same email is joined, not doubled. */
export const loginWithGoogle = () => run(() => withGoogle(credential => signInWithCredential(auth, credential)));

/** Resolves to the finished user, because Firebase announces the new account before its name is saved. */
export const register = (name, email, password) =>
  run(async () => {
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(user, { displayName: name.trim() }).catch(e => console.warn('Could not save the name', e));
    // Not worth stopping for: the learner can ask for it again from their profile.
    await sendEmailVerification(user).catch(e => console.warn('Could not send the confirmation email', e?.code));
    return toUser(user);
  });

export const resendVerification = () => run(() => sendEmailVerification(auth.currentUser));

/** Asks Firebase for the latest account details, since it does not announce a confirmed email by itself. */
export const refreshUser = () =>
  run(async () => {
    await reload(auth.currentUser);
    return toUser(auth.currentUser);
  });

/**
 * Permanently removes the account, its saved progress and this phone's copy. Someone without a
 * password confirms in Google's window instead. Resolves to false when they close it.
 */
export const deleteAccount = password =>
  run(async () => {
    const user = auth.currentUser;
    if (usesPassword(user)) {
      try {
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
      } catch (e) {
        throw WRONG.includes(e?.code) ? new Friendly('That password is not right. Nothing was deleted.') : e;
      }
    } else if (!(await withGoogle(credential => reauthenticateWithCredential(user, credential)))) {
      return false;
    }
    await deleteRemote(user.uid, () => deleteUser(user));
    await clearLocal(user.uid);
    await forgetGoogle();
    return true;
  });

export const resetPassword = email =>
  run(async () => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (e) {
      // Saying "no such account" would reveal who has registered.
      if (e?.code !== 'auth/user-not-found') {
        throw e;
      }
    }
  });

export const logout = () =>
  run(async () => {
    await signOut(auth);
    await forgetGoogle();
  });
