/**
 * Checks the sounds and stress of a recording, on this computer. A speech model
 * (wav2vec2-lv-60-espeak, Apache 2.0) writes down the sounds it hears, and the CMU Pronouncing Dictionary
 * says which ones to expect. Recordings are deleted straight after being read and are never sent anywhere.
 */
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { AiError } = require('../groq');
const { likelihood, timing } = require('./align');
const { SOUNDS, accepted, parse } = require('./sounds');
const { syllableStress } = require('./stress');

const file = name => path.join(__dirname, 'files', name);
const NEEDED = ['model_int8.onnx', 'vocab.json', 'cmudict.dict', 'ffmpeg.exe'];
const RATE = 16000;
const MAX_SECONDS = 20;
const MAX_WORDS = 25;
/**
 * How much better a mistake must explain the recording before it is reported. Higher reports fewer. Chosen on
 * computer voices so that correct speech is rarely marked. A single word gives the model less to go on.
 */
const SURE = { sentence: { swapped: 1, vowel: 3, missing: 4 }, word: { swapped: 2, vowel: 5, missing: 5 } };
/** Silence added around a recording, because the model needs a moment before and after a short word. */
const QUIET = RATE * 0.4;
/** Below this, per sound, the recording is probably of different words. */
const OTHER_WORDS = -4;

/** Recordings are deleted at once; this removes one left behind if the computer stopped halfway. */
const LEFT = /^mimora-[0-9a-f-]{36}\.m4a$/;
const tidy = () => fs.readdirSync(os.tmpdir()).filter(f => LEFT.test(f)).forEach(f => fs.rmSync(path.join(os.tmpdir(), f), { force: true }));

const hasFiles = () => NEEDED.every(n => fs.existsSync(file(n)));

let ready;
const load = () => {
  ready ??= (async () => {
    tidy();
    const ort = require('onnxruntime-node');
    const session = await ort.InferenceSession.create(file('model_int8.onnx'), { intraOpNumThreads: 4 });
    const vocab = JSON.parse(fs.readFileSync(file('vocab.json'), 'utf8'));
    const words = new Map();
    for (const line of fs.readFileSync(file('cmudict.dict'), 'utf8').split('\n')) {
      const [head, ...codes] = line.split(' #')[0].trim().split(' ');
      if (head && codes.length) {
        const word = head.replace(/\(\d+\)$/, '');
        words.set(word, [...(words.get(word) ?? []), codes]);
      }
    }
    return { ort, session, vocab, words };
  })();
  ready.catch(() => {
    ready = undefined;
  });
  return ready;
};

/** British spellings are missing from the dictionary, which is American. */
const respell = w => [w, w.replace(/our/g, 'or'), w.replace(/is(e|es|ed|ing|ation)$/, 'iz$1'), w.replace(/ll(ed|ing|er)$/, 'l$1'), w.replace(/re$/, 'er'), w.replace(/nce$/, 'nse')];
const lookUp = (words, w) => respell(w).map(x => words.get(x)).find(Boolean);

const present = list => list.flat().filter(s => !s.absent);

async function decode(audio) {
  const from = path.join(os.tmpdir(), `mimora-${crypto.randomUUID()}.m4a`);
  await fs.promises.writeFile(from, audio);
  try {
    const args = ['-v', 'error', '-protocol_whitelist', 'file,pipe', '-f', 'mov', '-i', from, '-t', String(MAX_SECONDS), '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'];
    const out = await new Promise((resolve, reject) => {
      execFile(file('ffmpeg.exe'), args, { encoding: 'buffer', maxBuffer: 4 * RATE * (MAX_SECONDS + 1), timeout: 15000, windowsHide: true }, (e, stdout) =>
        e ? reject(new AiError(400, 'The recording could not be read.')) : resolve(stdout),
      );
    });
    return new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + out.length - (out.length % 4)));
  } finally {
    await fs.promises.rm(from, { force: true });
  }
}

/** For every frame, the log probability of each symbol. */
async function listen({ ort, session }, samples) {
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const spread = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length + 1e-7);
  const input = new ort.Tensor('float32', samples.map(x => (x - mean) / spread), [1, samples.length]);
  const out = Object.values(await session.run({ [session.inputNames[0]]: input }))[0];
  const [, frames, size] = out.dims;
  return Array.from({ length: frames }, (_, t) => {
    const row = out.data.subarray(t * size, (t + 1) * size);
    const top = row.reduce((a, b) => Math.max(a, b), -Infinity);
    const total = row.reduce((a, b) => a + Math.exp(b - top), 0);
    return Float64Array.from(row, x => Math.exp(x - top) / total);
  });
}

/** How full a vowel sounds. Unstressed vowels in English fade towards the "a" in "about". */
const FADED = ['ə', 'ɐ', 'ᵻ', 'ɚ', 'əl', 'ɨ'];
const FULL = Object.values(SOUNDS).flatMap(s => (s.as.includes('ə') ? [] : s.as)).concat('ɜː', 'ʌ', 'ʊ', 'ɪ').filter(x => /[aeiouɑɒɔɛæʌʊɪɜ]/.test(x));
const clearVowel = (heard, at, vocab) => {
  const sum = list => [...new Set(list)].reduce((a, s) => a + (heard[at][vocab[s]] ?? 0), 1e-3);
  return Math.log(sum(FULL.filter(s => !FADED.includes(s))) / sum(FADED));
};

async function checkPronunciation({ text, audio }) {
  if (typeof text !== 'string' || typeof audio !== 'string' || !audio) {
    throw new AiError(400, 'Bad request: text and audio are needed.');
  }
  const said = text.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z']+/g) ?? [];
  if (!said.length || said.length > MAX_WORDS) {
    throw new AiError(400, `Bad request: send 1 to ${MAX_WORDS} words.`);
  }
  const engine = await load();
  const options = said.map(w => lookUp(engine.words, w));
  const unknown = said.filter((_, i) => !options[i]);
  if (unknown.length) {
    throw new AiError(422, 'A word is not in the sound list.');
  }
  const recorded = await decode(Buffer.from(audio, 'base64'));
  if (recorded.length < RATE * 0.3) {
    throw new AiError(400, 'The recording is too short.');
  }
  const samples = new Float32Array(recorded.length + 2 * QUIET);
  samples.set(recorded, QUIET);
  const heard = await listen(engine, samples);

  const log = p => Math.log(Math.max(p, 1e-7));
  const blank = heard.map(f => log(f[0]));
  const cache = new Map();
  const row = (symbols, except = []) => {
    const ids = symbols.filter(s => !except.includes(s)).map(s => engine.vocab[s]).filter(x => x !== undefined);
    const key = ids.join();
    if (!cache.has(key)) {
      cache.set(key, heard.map(f => log(ids.reduce((sum, id) => sum + f[id], 0))));
    }
    return cache.get(key);
  };

  // Words like "the" have several correct forms, so take the one that fits the recording best.
  const chosen = options.map(o => o[0].map(parse));
  const rowsOf = list => list.flat().map(s => row(accepted(s)));
  let best = likelihood(blank, rowsOf(chosen));
  options.forEach((o, i) => {
    o.slice(1, 5).forEach(codes => {
      const was = chosen[i];
      chosen[i] = codes.map(parse);
      const p = likelihood(blank, rowsOf(chosen));
      if (p > best) {
        best = p;
      } else {
        chosen[i] = was;
      }
    });
  });

  // "R" after a vowel and "l" after a weak one often blend into it as one sound, so they may be absent.
  chosen.forEach(sounds =>
    sounds.forEach((s, i) => {
      const before = sounds[i - 1];
      if (before?.vowel && (s.name === 'R' || (s.name === 'L' && before.stress === 0))) {
        s.absent = true;
        const p = likelihood(blank, present(chosen).map(x => row(accepted(x))));
        if (p > best) {
          best = p;
        } else {
          s.absent = false;
        }
      }
    }),
  );

  const kept = present(chosen);
  const rows = kept.map(s => row(accepted(s)));
  const free = heard.reduce((sum, f) => sum + log(f.reduce((a, b) => Math.max(a, b), 0)), 0);
  const fit = (best - free) / rows.length;
  if (fit < OTHER_WORDS) {
    return { matched: false };
  }

  const sure = said.length > 1 ? SURE.sentence : SURE.word;
  const at = timing(blank, rows);
  const words = chosen.map((sounds, w) => ({
    word: said[w],
    sounds: sounds.map((s, i) => {
      const about = { hint: SOUNDS[s.name].hint, vowel: s.vowel, stress: s.stress };
      if (s.absent) {
        return { ...about, ok: true };
      }
      const n = kept.indexOf(s);
      const swap = r => likelihood(blank, [...rows.slice(0, n), ...r, ...rows.slice(n + 1)]) - best;
      const others = SOUNDS[s.name].mix.map(m => ({ as: m, gain: swap([row(SOUNDS[m].as, accepted(s))]) }));
      // Many accents drop "r" after a vowel, and nobody pronounces every "t", "d" or "h" in fast speech.
      const soft = (s.name === 'R' && i > 0 && sounds[i - 1].vowel) || (['T', 'D', 'HH'].includes(s.name) && (i === sounds.length - 1 || said.length > 1));
      const weak = s.vowel && s.stress === 0;
      const swapped = others.reduce((a, b) => (b.gain > a.gain ? b : a), { gain: -Infinity });
      const missing = soft || weak ? -Infinity : swap([]);
      const found = weak ? undefined : missing >= sure.missing && missing > swapped.gain ? 'missing' : swapped.gain >= (s.vowel ? sure.vowel : sure.swapped) ? 'swapped' : undefined;
      return {
        ...about,
        ok: !found,
        ...(found && { heard: found === 'swapped' ? SOUNDS[swapped.as].hint : null }),
        at: at[n],
        clear: s.vowel ? clearVowel(heard, at[n], engine.vocab) : undefined,
      };
    }),
  }));
  // Sentences move the stress around for meaning, so it is only judged in a single word.
  const stress = said.length === 1 ? syllableStress(samples, words[0].sounds, samples.length / heard.length) : undefined;
  const shown = words.map(w => ({ word: w.word, sounds: w.sounds.map(({ hint, ok, heard: instead }) => ({ hint, ok, ...(!ok && { heard: instead }) })) }));
  return { matched: true, words: shown, stress };
}

module.exports = { checkPronunciation, file, hasFiles, load };
