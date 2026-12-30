import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { FIREBASE_CONFIG } from '../constants/config';

export const isConfigured = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);

let auth;
let db;

if (isConfigured) {
  const fresh = !getApps().length;
  const app = fresh ? initializeApp(FIREBASE_CONFIG) : getApp();
  // Keeps the learner signed in between launches. After a hot reload the first instance is reused.
  auth = fresh ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }) : getAuth(app);
  db = fresh ? initializeFirestore(app, { ignoreUndefinedProperties: true }) : getFirestore(app);
}

export { auth, db };
