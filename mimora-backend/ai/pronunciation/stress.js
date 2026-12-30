/**
 * Which syllable stood out in a single word. Stressed vowels are longer, higher and clearer. The weights were
 * fitted on Mimora's own words read by two computer voices; on words left out of the fitting it agreed with the
 * dictionary 88% of the time. The last syllable naturally falls and stretches, so it needs more to stand out.
 */
const WEIGHTS = { long: 0.4, high: 0.82, clear: 0.7, last: -1.3, first: -0.95 };
/** Only say that the stress was wrong when this sure; otherwise say that it was unclear. */
const SURE = 0.8;
const RATE = 16000;
const STEP = 160;

const loudness = (x, at, size = 400) => {
  let sum = 0;
  for (let i = at; i < at + size; i++) sum += (x[i] ?? 0) ** 2;
  return 10 * Math.log10(sum / size + 1e-9);
};

/** The pitch around one moment, in semitones, or undefined if there is no clear voice. */
const pitch = (x, at) => {
  const size = 800;
  const a = Math.max(0, at - size);
  let best = 0;
  let lag = 0;
  let zero = 0;
  for (let i = a; i < a + size; i++) zero += (x[i] ?? 0) ** 2;
  for (let l = Math.floor(RATE / 400); l < RATE / 70; l++) {
    let sum = 0;
    let other = 0;
    for (let i = a; i < a + size; i++) {
      sum += (x[i] ?? 0) * (x[i + l] ?? 0);
      other += (x[i + l] ?? 0) ** 2;
    }
    const r = sum / (Math.sqrt(zero * other) + 1e-9);
    if (r > best) {
      best = r;
      lag = l;
    }
  }
  return best > 0.6 ? 12 * Math.log2(RATE / lag) : undefined;
};

function syllableStress(samples, sounds, perFrame) {
  const vowels = sounds.map((s, i) => ({ ...s, i })).filter(s => s.vowel);
  if (vowels.length < 2) {
    return undefined;
  }
  const centre = s => Math.round((s.at + 0.5) * perFrame);
  const measured = vowels.map(v => {
    const from = v.i ? (centre(sounds[v.i - 1]) + centre(v)) / 2 : Math.max(0, centre(v) - 1600);
    const to = v.i < sounds.length - 1 ? (centre(v) + centre(sounds[v.i + 1])) / 2 : Math.min(samples.length, centre(v) + 1600);
    let loud = -90;
    let where = centre(v);
    for (let p = Math.round(from); p < to; p += STEP) {
      const db = loudness(samples, p);
      if (db > loud) {
        loud = db;
        where = p;
      }
    }
    let long = 0;
    for (let p = Math.max(0, where - 4800); p < where + 4800; p += STEP) {
      const inside = p > centre(sounds[v.i - 1] ?? { at: -20 }) && p < centre(sounds[v.i + 1] ?? { at: 1e6 });
      if (inside && loudness(samples, p) > loud - 8) long += STEP / RATE;
    }
    return { long, high: pitch(samples, where + 200), clear: v.clear };
  });
  const pitches = measured.map(m => m.high).filter(x => x !== undefined).sort((x, y) => x - y);
  const n = pitches.length;
  const middle = n ? (pitches[Math.floor((n - 1) / 2)] + pitches[Math.floor(n / 2)]) / 2 : 0;
  const lengths = measured.map(m => Math.log(Math.max(m.long, 0.02)));
  const average = list => list.reduce((x, y) => x + y, 0) / list.length;
  const clarity = average(measured.map(m => m.clear));
  const scores = measured.map((m, i) =>
    WEIGHTS.long * (lengths[i] - average(lengths)) +
    WEIGHTS.high * Math.max(-4, Math.min(4, (m.high ?? middle) - middle)) +
    WEIGHTS.clear * (m.clear - clarity) +
    (i === measured.length - 1 ? WEIGHTS.last : 0) +
    (i === 0 ? WEIGHTS.first : 0),
  );
  const top = Math.max(...scores);
  const total = scores.reduce((x, y) => x + Math.exp(y - top), 0);
  const chance = scores.map(x => Math.exp(x - top) / total);
  const expected = vowels.findIndex(v => v.stress === 1);
  const strongest = scores.indexOf(top);
  const sure = strongest === expected || (chance[strongest] >= SURE && chance[expected] <= 1 - SURE);
  return { syllables: vowels.length, expected, heard: sure ? strongest : null };
}

module.exports = { syllableStress };
