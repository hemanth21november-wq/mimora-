const assert = require('node:assert');
const http = require('node:http');
const { after, before, beforeEach, test } = require('node:test');

// A pretend Groq: it records each request and gives the answer the test chose.
let asked, answer;
const groq = http.createServer(async (req, res) => {
  let raw = '';
  for await (const p of req) raw += p;
  asked.push({ auth: req.headers.authorization, body: JSON.parse(raw) });
  res.writeHead(answer.status ?? 200, { 'Content-Type': 'application/json' });
  res.end(answer.raw ?? JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer.content) } }] }));
});
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
let server, base;
before(async () => {
  process.env.GROQ_URL = await listen(groq);
  ({ server } = require('./server'));
  base = await listen(server);
});
after(() => {
  server.close();
  groq.close();
});
beforeEach(() => {
  asked = [];
  answer = {};
  process.env.GROQ_API_KEY = 'made-up-key';
});
const post = async (url, data, type = 'application/json') => {
  const r = await fetch(base + url, { method: 'POST', headers: { 'Content-Type': type }, body: typeof data === 'string' ? data : JSON.stringify(data) });
  return { status: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json()) };
};
const TALK = { topic: 'My job', transcript: 'I am agree that he go to work daily', seconds: 20 };

test('feedback: real corrections stay, made-up and empty ones go', async () => {
  answer.content = {
    good: 'You were clear.',
    fixes: [
      { said: 'I am agree', better: 'I agree', why: 'Agree is an action.' },
      { said: 'she don’t know', better: 'she does not know', why: 'Never said.' },
      { said: 'he go to work', better: 'He go to work.', why: 'No change.' },
      { said: 'gree that', better: 'agree that', why: 'Part of a word.' },
    ],
    tips: ['Add an example.', '', 'Say why.', 'Third'],
  };
  const r = await post('/speaking-feedback', TALK);
  assert.equal(r.status, 200);
  assert.deepEqual(r.fixes.map(f => f.better), ['I agree']);
  assert.deepEqual(r.tips, ['Add an example.', 'Say why.']);
  const { auth, body } = asked[0];
  assert.equal(auth, 'Bearer made-up-key');
  assert.equal(body.response_format.json_schema.strict, true);
  assert.deepEqual(JSON.parse(body.messages[1].content), TALK);
  assert.ok(!body.messages[0].content.includes(TALK.transcript));
});

test('strict schemas list every field and allow no others', async () => {
  answer.content = { good: 'a', fixes: [], tips: [] };
  await post('/speaking-feedback', TALK);
  answer.content = { reply: 'a', note: 'b', better: null };
  await post('/role-play', { scene: 'daily', lines: ['Hello?', 'Hi'] });
  const check = s => {
    if (s.type === 'object') {
      assert.equal(s.additionalProperties, false);
      assert.deepEqual(s.required, Object.keys(s.properties));
      Object.values(s.properties).forEach(check);
    }
    if (s.items) check(s.items);
  };
  assert.equal(asked.length, 2);
  asked.forEach(a => check(a.body.response_format.json_schema.schema));
});

test('role-play ends after five answers', async () => {
  answer.content = { reply: 'Nice. Why?', note: 'Good.', better: 'hello there' };
  const lines = n => Array.from({ length: n }, (_, i) => (i % 2 ? 'Hello there.' : 'Question?'));
  const first = await post('/role-play', { scene: 'interview', lines: lines(2) });
  assert.equal(first.done, false);
  assert.equal(first.better, null); // The same words are not a better way to say it.
  assert.match(asked[0].body.messages[0].content, /End with one simple question/);
  assert.equal((await post('/role-play', { scene: 'interview', lines: lines(10) })).done, true);
  assert.match(asked[1].body.messages[0].content, /ask nothing/);
  assert.equal((await post('/role-play', { scene: 'interview', lines: lines(12) })).status, 400);
});

test('ten answers of the longest length fit', async () => {
  answer.content = { reply: 'Bye.', note: 'Good.', better: null };
  const r = await post('/role-play', { scene: 'interview', lines: Array.from({ length: 10 }, () => 'a'.repeat(2000)) });
  assert.equal(r.status, 200);
  assert.equal((await post('/role-play', { scene: 'interview', lines: ['a', 'a'.repeat(2001)] })).status, 400);
});

test('bad requests never reach Groq', async () => {
  for (const [url, data, status] of [
    ['/speaking-feedback', {}, 400], ['/speaking-feedback', 'null', 400], ['/speaking-feedback', '{', 400],
    ['/speaking-feedback', { ...TALK, transcript: 'a'.repeat(4001) }, 400], ['/speaking-feedback', { ...TALK, seconds: '9' }, 400],
    ['/speaking-feedback', 'x'.repeat(50000), 413], ['/role-play', { scene: 'toString', lines: ['a', 'b'] }, 400],
    ['/role-play', { scene: 'daily', lines: ['a'] }, 400], ['/role-play', { scene: 'daily', lines: ['a', 5] }, 400], ['/nothing', {}, 404],
  ]) {
    assert.equal((await post(url, data)).status, status, `${url} ${JSON.stringify(data).slice(0, 60)}`);
  }
  const web = await post('/speaking-feedback', TALK, 'text/plain');
  assert.equal(web.status, 415);
  assert.equal(web.cors, null);
  assert.equal(asked.length, 0);
});

test('failures are plain and never show the key', async () => {
  for (const [a, status, words] of [
    [{ status: 429, raw: '{}' }, 429, /free limit/], [{ status: 401, raw: '{"error":"made-up-key"}' }, 502, /refused the key/],
    [{ status: 500, raw: 'oops' }, 502, /error 500/], [{ raw: 'not json' }, 502, /could not be read/], [{ content: { good: 'x' } }, 500, /went wrong/],
  ]) {
    answer = a;
    const r = await post('/speaking-feedback', TALK);
    assert.equal(r.status, status);
    assert.match(r.error, words);
    assert.ok(!JSON.stringify(r).includes('made-up-key'));
  }
});

test('without a key it says so and asks nobody', async () => {
  delete process.env.GROQ_API_KEY;
  assert.deepEqual(await (await fetch(`${base}/health`)).json(), { ready: false, sounds: require('./pronunciation').hasFiles() });
  assert.equal((await post('/speaking-feedback', TALK)).status, 503);
  assert.equal(asked.length, 0);
  process.env.GROQ_API_KEY = 'made-up-key';
  assert.equal((await (await fetch(`${base}/health`)).json()).ready, true);
});

test('pronunciation needs no key, accepts a recording, and refuses one that is too large', async () => {
  delete process.env.GROQ_API_KEY;
  assert.ok([400, 503].includes((await post('/pronunciation', {})).status));
  assert.ok([422, 503].includes((await post('/pronunciation', { text: 'zzqx', audio: 'A'.repeat(300000) })).status));
  assert.equal((await post('/pronunciation', { text: 'hi', audio: 'A'.repeat(1100000) })).status, 413);
  assert.equal(asked.length, 0);
});
