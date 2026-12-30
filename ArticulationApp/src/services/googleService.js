import { GOOGLE_WEB_CLIENT_ID } from '../constants/config';
import NativeGoogleSignIn from '../native/NativeGoogleSignIn';

/** Android only for now: iOS has no Google window in this app yet, so the button stays hidden there. */
export const hasGoogle = Boolean(NativeGoogleSignIn && GOOGLE_WEB_CLIENT_ID);

export const askGoogle = () => NativeGoogleSignIn.signIn(GOOGLE_WEB_CLIENT_ID);

/** Lets the learner choose another Google account next time. */
export const forgetGoogle = async () => {
  try {
    await NativeGoogleSignIn?.signOut();
  } catch (e) {
    console.warn('Could not forget the Google account', e?.message);
  }
};
