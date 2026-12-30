/** Runs the online server on this computer, with a made-up Google that signs proofs for made-up learners. */
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { unstable_dev } from 'wrangler';

const pair = () => crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const google = pair();
const stranger = pair();
const PROJECT = 'mimora-b7a85';
const part = x => Buffer.from(JSON.stringify(x)).toString('base64url');

export const proof = (claims = {}, { head = {}, forged = false } = {}) => {
  const now = Math.floor(Date.now() / 1000);
  const text = `${part({ alg: 'RS256', kid: 'k1', ...head })}.${part({
    aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, sub: 'asha', iat: now - 5, auth_time: now - 5, exp: now + 3600, ...claims,
  })}`;
  return `Bearer ${text}.${crypto.sign('sha256', Buffer.from(text), (forged ? stranger : google).privateKey).toString('base64url')}`;
};

export const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));

export async function start(vars) {
  const asked = { keys: 0 };
  const keys = http.createServer((req, res) => {
    asked.keys++;
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' });
    res.end(JSON.stringify({ keys: [{ ...google.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] }));
  });
  const here = import.meta.dirname;
  const worker = await unstable_dev(path.join(here, 'worker.mjs'), {
    config: path.join(here, 'wrangler.jsonc'),
    vars: { TEST_KEYS_URL: await listen(keys), ...vars },
    ip: '127.0.0.1',
    persist: false,
    logLevel: 'none',
    experimental: { disableExperimentalWarning: true, disableDevRegistry: true, testMode: true },
  });
  const post = async (url, data, authorization, type = 'application/json') => {
    const r = await worker.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': type, ...(authorization && { Authorization: authorization }) },
      body: typeof data === 'string' ? data : JSON.stringify(data),
    });
    return { status: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json()) };
  };
  const stop = async () => {
    await worker.stop();
    keys.close();
  };
  return { worker, post, stop, asked };
}
