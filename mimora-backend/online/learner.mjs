/** Checks that a request comes from someone signed in to Mimora, using the proof Firebase gives the app. */
const GOOGLE_KEYS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const SKEW = 60; // Seconds by which two clocks may differ.
const WAIT = 60000; // Made-up key names must not make this server ask Google again and again.

let keys = new Map();
let goodUntil = 0;
let askedAt = 0;

async function findKey(kid, url) {
  const now = Date.now();
  if (now > goodUntil || (!keys.has(kid) && now - askedAt > WAIT)) {
    askedAt = now;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      throw new Error('Google keys are unavailable');
    }
    const list = (await res.json()).keys;
    keys = new Map(await Promise.all(list.map(async k => [k.kid, await crypto.subtle.importKey('jwk', k, RSA, false, ['verify'])])));
    goodUntil = now + Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600) * 1000;
  }
  return keys.get(kid);
}

const bytes = part => Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = part => JSON.parse(new TextDecoder().decode(bytes(part)));

/** The learner's id, or undefined if the proof is missing, wrong, too old or for another app. */
export async function learnerOf(authorization, project, keysUrl = GOOGLE_KEYS) {
  const parts = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(authorization ?? '')?.[1].split('.');
  if (!parts || !project) {
    return undefined;
  }
  let head, claims, signature;
  try {
    [head, claims, signature] = [json(parts[0]), json(parts[1]), bytes(parts[2])];
  } catch {
    return undefined;
  }
  const now = Date.now() / 1000;
  const fits =
    head?.alg === 'RS256' &&
    typeof head.kid === 'string' &&
    claims?.aud === project &&
    claims.iss === `https://securetoken.google.com/${project}` &&
    claims.exp > now - SKEW &&
    claims.iat < now + SKEW &&
    claims.auth_time < now + SKEW &&
    typeof claims.sub === 'string' &&
    claims.sub.length > 0 &&
    claims.sub.length <= 128;
  const key = fits ? await findKey(head.kid, keysUrl) : undefined;
  const signed = key && (await crypto.subtle.verify(RSA, key, signature, new TextEncoder().encode(`${parts[0]}.${parts[1]}`)));
  return signed ? claims.sub : undefined;
}
