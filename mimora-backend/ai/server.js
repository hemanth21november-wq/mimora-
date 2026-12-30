/**
 * Mimora's AI server for demos. It runs on this computer and listens only to this computer; a phone
 * on a USB cable reaches it through adb. It keeps the Groq key out of the app and saves nothing.
 * Pronunciation is checked on this computer and needs no key.
 */
const { execFile } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ENV = path.join(__dirname, '..', '.env');
if (fs.existsSync(ENV)) {
  process.loadEnvFile(ENV);
}
const { speakingFeedback, rolePlay } = require('./coach');
const { AiError, MODEL } = require('./groq');
const pronunciation = require('./pronunciation');

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 40000;
const MAX_RECORDING = 1000000; // 20 seconds is about 330,000 letters.
const ROUTES = { '/speaking-feedback': speakingFeedback, '/role-play': rolePlay };
/** One recording at a time, so the computer stays quick. */
let queue = Promise.resolve();
const checkInTurn = input => {
  const mine = queue.then(() => pronunciation.checkPronunciation(input));
  queue = mine.catch(() => {});
  return mine;
};
const hasKey = () => !!process.env.GROQ_API_KEY;

async function body(req, max) {
  // Web pages cannot send this type here without asking first, and this server never says yes.
  if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) {
    throw new AiError(415, 'Send JSON.');
  }
  let raw = '';
  for await (const part of req.setEncoding('utf8')) {
    raw += part;
    if (raw.length > max) {
      throw new AiError(413, 'Too long.');
    }
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new AiError(400, 'Bad request: not JSON');
  }
}

const server = http.createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    if (req.method === 'GET' && req.url === '/health') {
      return send(200, { ready: hasKey(), sounds: pronunciation.hasFiles() });
    }
    const started = Date.now();
    if (req.method === 'POST' && req.url === '/pronunciation') {
      const input = (await body(req, MAX_RECORDING)) ?? {};
      if (!pronunciation.hasFiles()) {
        throw new AiError(503, 'The pronunciation files are missing. See README.md.');
      }
      send(200, await checkInTurn(input));
      console.log(`${req.url} answered in ${Date.now() - started} ms`);
      return undefined;
    }
    const run = req.method === 'POST' && Object.hasOwn(ROUTES, req.url) ? ROUTES[req.url] : undefined;
    if (!run) {
      return send(404, { error: 'Not found' });
    }
    const input = (await body(req, MAX_BODY)) ?? {};
    if (!hasKey()) {
      throw new AiError(503, 'No Groq key yet. Run npm run ai:key first.');
    }
    send(200, await run(input));
    console.log(`${req.url} answered in ${Date.now() - started} ms`); // Never what was said.
  } catch (e) {
    const known = e instanceof AiError;
    console.error(`${req.url} failed: ${known ? e.message : 'unexpected answer or error'}`);
    if (!res.headersSent) {
      send(known ? e.status : 500, { error: known ? e.message : 'Something went wrong.' });
    }
  }
});

/** Lets a phone on a USB cable reach this server, again after each time it is plugged in. */
function linkPhone() {
  const adb = path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk', 'platform-tools', 'adb.exe');
  if (!fs.existsSync(adb)) {
    return;
  }
  let linked;
  const link = () =>
    execFile(adb, ['-d', 'reverse', `tcp:${PORT}`, `tcp:${PORT}`], { timeout: 8000 }, err => {
      if (linked !== !err) {
        linked = !err;
        console.log(linked ? 'Phone connected.' : 'No phone found. Plug it in with USB debugging on.');
      }
    });
  link();
  setInterval(link, 10000).unref();
}

if (require.main === module) {
  server.on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? 'The AI server is already running in another window.' : e.message);
    process.exit(1);
  });
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Mimora AI is running with ${MODEL}. Keep this window open; press Ctrl+C to stop.`);
    if (!hasKey()) {
      console.log('There is no Groq key yet, so Mimora uses its built-in tips. Run: npm run ai:key');
    }
    if (pronunciation.hasFiles()) {
      pronunciation.load().then(
        () => console.log('Pronunciation checking is ready.'),
        () => console.error('Pronunciation checking could not start.'),
      );
    } else {
      console.log('Pronunciation checking is off: its files are missing. See README.md.');
    }
    linkPhone();
  });
}

module.exports = { server };
