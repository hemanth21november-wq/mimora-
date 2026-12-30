const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { checkPronunciation, file, hasFiles } = require('.');
const { likelihood, timing } = require('./align');
const { SOUNDS, accepted, parse } = require('./sounds');

test('matching finds the right sounds, their order and their timing', () => {
  const frames = 'a.bb..c.'.split('');
  const row = x => frames.map(f => Math.log(f === x ? 0.9 : 0.02));
  const blank = row('.');
  const [a, b, c] = ['a', 'b', 'c'].map(row);
  assert.ok(likelihood(blank, [a, b, c]) > likelihood(blank, [a, c, b]) + 3);
  assert.ok(likelihood(blank, [a, b, c]) > likelihood(blank, [a, c]) + 3);
  const at = timing(blank, [a, b, c]);
  assert.deepEqual([at[0], at[2]], [0, 6]);
  assert.ok([2, 3].includes(at[1]));
});

test('every sound has a hint, and an accepted sound is never also a mistake', () => {
  for (const [name, s] of Object.entries(SOUNDS)) {
    assert.ok(s.hint && s.as.length, name);
    s.mix.forEach(m => assert.ok(SOUNDS[m].as.some(x => !s.as.includes(x)), `${name} and ${m}`));
  }
  assert.deepEqual(parse('EH1'), { name: 'EH', vowel: true, stress: 1 });
  assert.ok(accepted(parse('AE0')).includes('ə') && !accepted(parse('AE1')).includes('ə'));
});

// These use Windows' own voice, so they run only on a computer that has the files.
const real = { skip: !hasFiles() && 'the pronunciation files are missing' };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mimora-test-'));
const SAY = {
  right: 'She is responsible for planning the weekly meeting.',
  wrong: 'See is responsible for planning the weekly meeting.',
  other: 'Bananas are yellow and I eat them on Sundays with cold milk.',
  computer: 'computer',
};
before(() => {
  if (!hasFiles()) return;
  const lines = Object.entries(SAY).map(([n, t]) => `$s.SetOutputToWaveFile('${path.join(dir, n)}.wav'); $s.Speak('${t}')`);
  execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; ${lines.join('; ')}; $s.Dispose()`]);
  Object.keys(SAY).forEach(n => execFileSync(file('ffmpeg.exe'), ['-v', 'error', '-i', path.join(dir, `${n}.wav`), '-b:a', '96k', path.join(dir, `${n}.m4a`)]));
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const check = (name, text) => checkPronunciation({ text, audio: fs.readFileSync(path.join(dir, `${name}.m4a`)).toString('base64') });
const wrong = r => r.words.flatMap(w => w.sounds.filter(s => !s.ok).map(s => [w.word, s.heard]));

test('correct speech passes, and "see" for "she" is caught', real, async () => {
  assert.deepEqual(wrong(await check('right', SAY.right)), []);
  assert.deepEqual(wrong(await check('wrong', SAY.right)), [['she', 's in sun']]);
});

test('stress is found in a single word, and different words are not scored', real, async () => {
  const r = await check('computer', 'Computer!');
  assert.deepEqual(r.stress, { syllables: 3, expected: 1, heard: 1 });
  assert.equal((await check('right', SAY.right)).stress, undefined);
  assert.deepEqual(await check('other', SAY.right), { matched: false });
});

test('bad requests are refused, and no recording is left behind', real, async () => {
  const status = input => checkPronunciation(input).then(() => 200, e => e.status);
  assert.equal(await status({}), 400);
  assert.equal(await status({ text: '123', audio: 'AAAA' }), 400);
  assert.equal(await status({ text: 'zzqx', audio: 'AAAA' }), 422);
  assert.equal(await status({ text: 'hello', audio: Buffer.from('#EXTM3U\nfile:///C:/x').toString('base64') }), 400);
  assert.deepEqual(fs.readdirSync(os.tmpdir()).filter(f => /^mimora-[0-9a-f-]{36}\.m4a$/.test(f)), []);
});
