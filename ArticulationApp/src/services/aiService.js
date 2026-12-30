import axios from 'axios';
import { voxy } from '../components/VoxyMascot/VoxyController';
import { AI_URL, API_BASE_URL } from '../constants/config';
import { talkFeedback } from '../utils/speechFeedback';
import { auth } from './firebase';

/**
 * The AI runs on one of two servers in ../mimora-backend, which hold the key: `online`, for signed-in
 * learners, or `ai` on the computer at the end of the USB cable. Without them the app uses its built-in tips.
 */
export const hasAi = !!(AI_URL || API_BASE_URL);
const server = (baseURL, online) => (baseURL ? { api: axios.create({ baseURL, timeout: 15000 }), online } : undefined);
const online = server(AI_URL, true);
const computer = server(API_BASE_URL, false);

const isText = x => typeof x === 'string' && x.trim().length > 0;

const health = async (s, timeout) => {
  try {
    return (await s?.api.get('/health', { timeout }))?.data;
  } catch {
    return undefined;
  }
};

/** The server to ask, or undefined. Both are tried at once, so an unplugged cable costs no time. */
async function findServer() {
  const [far, near] = await Promise.all([auth?.currentUser ? health(online, 4000) : undefined, health(computer, 2000)]);
  return far?.ready === true ? online : near?.ready === true ? computer : undefined;
}

/** Whether an AI server is running and has its key. */
export const aiReady = async () => !!(await findServer());

async function post(chosen, path, body) {
  voxy.begin('thinking');
  try {
    // Shows the online server who is asking. The proof lasts an hour and Firebase renews it.
    const headers = chosen.online ? { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` } : undefined;
    return (await chosen.api.post(path, body, { headers })).data;
  } finally {
    voxy.end('thinking');
  }
}

/** Feedback on a talk. `ai` is true if the AI wrote it; otherwise it is the built-in feedback. */
export async function getTalkFeedback({ topic, transcript, seconds, dailyWords }) {
  const basic = talkFeedback(transcript, seconds, dailyWords);
  const chosen = await findServer();
  if (!chosen) {
    return basic;
  }
  try {
    const data = await post(chosen, '/speaking-feedback', { topic, transcript: transcript.slice(0, 4000), seconds });
    if (!isText(data?.good) || !Array.isArray(data.fixes) || !Array.isArray(data.tips)) {
      return basic;
    }
    const fixes = data.fixes.filter(f => isText(f?.said) && isText(f.better) && isText(f.why)).map((f, id) => ({ ...f, id }));
    const tips = data.tips.filter(isText);
    return { ...basic, good: data.good, fixes, tips: tips.length ? tips : basic.tips, ai: true };
  } catch (e) {
    console.warn('AI feedback is unavailable', e?.message);
    return basic;
  }
}

/** Whether the computer that checks sounds is running. */
export async function soundsReady() {
  return (await health(computer, 2000))?.sounds === true;
}

/** Checks the sounds and stress of a recording, given as base64 text. Throws if it cannot be checked. */
export async function checkSounds(text, audio) {
  const data = await post(computer, '/pronunciation', { text, audio });
  const isPlace = x => Number.isInteger(x) && x >= 0;
  const wordsOk = Array.isArray(data?.words) && data.words.length > 0 && data.words.every(w => isText(w?.word) && Array.isArray(w.sounds) && w.sounds.every(s => isText(s?.hint)));
  if (data?.matched !== false && !wordsOk) {
    throw new Error('Unexpected answer');
  }
  const { stress } = data;
  const stressOk = stress && isPlace(stress.expected) && isPlace(stress.syllables) && (stress.heard === null || isPlace(stress.heard));
  return { matched: data.matched !== false, words: data.words, stress: stressOk ? stress : undefined };
}

/** The partner's next line in a role-play. `lines` starts with the partner and takes turns. Throws if the AI cannot answer. */
export async function getRolePlayReply({ scene, lines }) {
  const chosen = await findServer();
  if (!chosen) {
    throw new Error('No AI server');
  }
  const data = await post(chosen, '/role-play', { scene, lines });
  if (!isText(data?.reply)) {
    throw new Error('No reply');
  }
  return { reply: data.reply, note: isText(data.note) ? data.note : '', better: isText(data.better) ? data.better : undefined, done: data.done === true };
}
