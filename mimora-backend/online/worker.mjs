/**
 * Mimora's AI server on Cloudflare: talk feedback and role-plays without the laptop or the cable. It uses
 * the same coach as ../ai. Only signed-in learners may ask, each a limited number of times. It keeps the
 * Groq key out of the app, and never saves or prints what was said. Sounds are still checked by ../ai.
 */
import { DurableObject } from 'cloudflare:workers';
import coach from '../ai/coach.js';
import groq from '../ai/groq.js';
import { learnerOf } from './learner.mjs';

const { AiError } = groq;
const MAX_BODY = 40000;
const ROUTES = { '/speaking-feedback': coach.speakingFeedback, '/role-play': coach.rolePlay };
const MINUTE = 60000;
const DAY = 24 * 60 * MINUTE;

/** Counts one learner's requests. The count is deleted when the learner has been away for a day. */
export class Allowance extends DurableObject {
  async take(perMinute, perDay) {
    const now = Date.now();
    const used = ((await this.ctx.storage.get('used')) ?? []).filter(t => t > now - DAY);
    if (used.length >= perDay || used.filter(t => t > now - MINUTE).length >= perMinute) {
      return false;
    }
    await this.ctx.storage.put('used', [...used, now]);
    await this.ctx.storage.setAlarm(now + DAY);
    return true;
  }
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

async function body(request) {
  if (!/^application\/json\b/.test(request.headers.get('content-type') ?? '')) {
    throw new AiError(415, 'Send JSON.');
  }
  let raw = '';
  const decoder = new TextDecoder();
  for await (const part of request.body ?? []) {
    raw += decoder.decode(part, { stream: true });
    if (raw.length > MAX_BODY) {
      throw new AiError(413, 'Too long.');
    }
  }
  try {
    return JSON.parse(raw + decoder.decode()) ?? {};
  } catch {
    throw new AiError(400, 'Bad request: not JSON');
  }
}

async function answer(request, env) {
  const { pathname } = new URL(request.url);
  if (request.method === 'GET' && pathname === '/health') {
    return { ready: !!env.GROQ_API_KEY, sounds: false };
  }
  if (request.method !== 'POST' || !Object.hasOwn(ROUTES, pathname)) {
    throw new AiError(404, 'Not found');
  }
  const learner = await learnerOf(request.headers.get('authorization'), env.FIREBASE_PROJECT, env.TEST_KEYS_URL);
  if (!learner) {
    throw new AiError(401, 'Please log in.');
  }
  if (!env.GROQ_API_KEY) {
    throw new AiError(503, 'The AI is not set up yet.');
  }
  const input = await body(request);
  if (!(await env.ALLOWANCE.getByName(learner).take(env.PER_MINUTE, env.PER_DAY))) {
    throw new AiError(429, 'You have used the AI a lot. Please try again later.');
  }
  return ROUTES[pathname](input);
}

export default {
  async fetch(request, env) {
    const send = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
    try {
      return send(200, await answer(request, env));
    } catch (e) {
      const known = e instanceof AiError;
      console.error(known ? e.message : 'Unexpected answer or error'); // Never what was said.
      return send(known ? e.status : 500, { error: known ? e.message : 'Something went wrong.' });
    }
  },
};
