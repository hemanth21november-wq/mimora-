/**
 * Paste the web app settings from Firebase console > Project settings > Your apps.
 * These identify the project and are not secrets; access is controlled by ../mimora-backend/firestore.rules.
 * Never put service account keys or AI provider keys in this app.
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCw3mK51McEZbGiRNgx38MeqaZYPCiUUEI',
  authDomain: 'mimora-b7a85.firebaseapp.com',
  projectId: 'mimora-b7a85',
  storageBucket: 'mimora-b7a85.firebasestorage.app',
  messagingSenderId: '13549966595',
  appId: '1:13549966595:web:73939840f385436b3a8536',
};

/** From Firebase > Authentication > Google > Web SDK configuration. Not a secret; the client secret next to it is. */
export const GOOGLE_WEB_CLIENT_ID = '13549966595-crk0bk00g8764pfuhqh8sjjjgge1o1e6.apps.googleusercontent.com';

/**
 * The online AI server in ../mimora-backend/online, for signed-in learners, such as
 * 'https://mimora-ai.NAME.workers.dev'. Leave empty to turn it off. The AI key lives there, never here.
 */
export const AI_URL = 'https://mimora-ai.mimora123.workers.dev';

/**
 * The AI server in ../mimora-backend/ai, reached through the USB cable. The AI key lives there, never here.
 * It also checks sounds. If neither server answers, the app uses its built-in tips and role-plays.
 */
export const API_BASE_URL = 'http://127.0.0.1:8787';
