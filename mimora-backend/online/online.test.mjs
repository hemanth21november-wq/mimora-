import assert from 'node:assert';
import http from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import { listen, proof, start } from './testing.mjs';

// A pretend Groq: it records each request and gives the answer the test chose.
let asked, answer, server;
const groq = http.createServer(async (req, res) => {
  let raw = '';
  for await (const p of req) raw += p;
  asked.push({ auth: req.headers.authorization, body: JSON.parse(raw) });
  res.writeHead(answer.status ?? 200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer.content) } }] }));
});
before(async () => {
  server = await start({ GROQ_URL: await listen(groq), GROQ_API_KEY: 'made-up-key' });
});
after(async () => {
  await server?.stop();
  groq.close();
});
beforeEach(() => {
  asked = [];
  answer = { content: { good: 'Clear.', fixes: [{ said: 'I am agree', better: 'I agree', why: 'Grammar.' }], tips: ['Add a reason.'] } };
});
const TALK = { topic: 'My job', transcript: 'I am agree with him', seconds: 20 };
const now = () => Math.floor(Date.now() / 1000);

test('says it is ready, and that it cannot check sounds', async () => {
  const r = await server.worker.fetch('/health');
  assert.deepEqual(await r.json(), { ready: true, sounds: false });
});

test('a signed-in learner gets feedback and role-play from the same coach', async () => {
  const r = await server.post('/speaking-feedback', TALK, proof({ sub: 'one' }));
  assert.equal(r.status, 200);
  assert.equal(r.fixes[0].better, 'I agree');
  assert.equal(r.cors, null);
  assert.equal(asked[0].auth, 'Bearer made-up-key');
  answer.content = { reply: 'Nice. Why?', note: 'Good.', better: null };
  const talk = await server.post('/role-play', { scene: 'interview', lines: ['Hello?', 'Hi there'] }, proof({ sub: 'one' }));
  assert.deepEqual([talk.status, talk.reply, talk.done], [200, 'Nice. Why?', false]);
});

test('nobody else reaches Groq', async () => {
  const none = part => Buffer.from(JSON.stringify(part)).toString('base64url');
  const real = proof().split('.');
  const bad = {
    missing: undefined,
    rubbish: 'Bearer abc',
    'not signed by Google': proof({}, { forged: true }),
    'another app': proof({ aud: 'other', iss: 'https://securetoken.google.com/other' }),
    'another issuer': proof({ iss: 'https://example.com' }),
    'too old': proof({ exp: now() - 3600 }),
    'from the future': proof({ iat: now() + 3600 }),
    'no learner': proof({ sub: '' }),
    'unknown key': proof({}, { head: { kid: 'k2' } }),
    'no signing': `Bearer ${none({ alg: 'none', kid: 'k1' })}.${real[1]}.AA`,
    'changed afterwards': `${real[0]}.${none({ ...JSON.parse(Buffer.from(real[1], 'base64url')), sub: 'someone' })}.${real[2]}`,
  };
  for (const [why, authorization] of Object.entries(bad)) {
    assert.equal((await server.post('/speaking-feedback', TALK, authorization)).status, 401, why);
  }
  assert.equal(asked.length, 0);
  assert.ok(server.asked.keys <= 2, `Google was asked ${server.asked.keys} times`);
});

test('bad requests are refused', async () => {
  const as = proof({ sub: 'two' });
  assert.equal((await server.post('/speaking-feedback', '{', as)).status, 400);
  assert.equal((await server.post('/speaking-feedback', TALK, as, 'text/plain')).status, 415);
  assert.equal((await server.post('/speaking-feedback', 'a'.repeat(50000), as)).status, 413);
  assert.equal((await server.post('/speaking-feedback', { ...TALK, topic: 5 }, as)).status, 400);
  assert.equal((await server.post('/pronunciation', {}, as)).status, 404);
  assert.equal((await server.worker.fetch('/speaking-feedback')).status, 404);
  assert.equal(asked.length, 0);
});

test('one learner cannot use up the AI, and others are not held back', async () => {
  const many = await Promise.all(Array.from({ length: 9 }, () => server.post('/speaking-feedback', TALK, proof({ sub: 'busy' }))));
  assert.deepEqual(many.map(r => r.status).sort(), [...Array(6).fill(200), ...Array(3).fill(429)]);
  assert.equal(asked.length, 6);
  assert.equal((await server.post('/speaking-feedback', TALK, proof({ sub: 'calm' }))).status, 200);
});

test('when the free limit is used up, the app is told', async () => {
  answer.status = 429;
  const r = await server.post('/speaking-feedback', TALK, proof({ sub: 'three' }));
  assert.equal(r.status, 429);
  assert.ok(!JSON.stringify(r).includes('made-up-key'));
});

test('the daily limit works, and without a key the AI is off', async () => {
  const small = await start({ GROQ_URL: 'http://127.0.0.1:1', GROQ_API_KEY: 'made-up-key', PER_DAY: 2 });
  const got = [];
  for (let i = 0; i < 3; i++) {
    got.push((await small.post('/speaking-feedback', TALK, proof())).status);
  }
  await small.stop();
  assert.deepEqual(got, [502, 502, 429]);
  const off = await start({ GROQ_API_KEY: '' });
  const health = await (await off.worker.fetch('/health')).json();
  const { status } = await off.post('/speaking-feedback', TALK, proof());
  await off.stop();
  assert.deepEqual([health.ready, status], [false, 503]);
});
