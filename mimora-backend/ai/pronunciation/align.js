/**
 * Works on the speech model's output: for every 20 ms of sound, how likely each symbol is. Symbol 0 is a
 * blank. A target is a list of sounds, each a row holding its probability (as a log) in every frame.
 */
const NONE = -1e9;
const add = (a, b) => (a < b ? b + Math.log1p(Math.exp(a - b)) : a <= NONE ? NONE : a + Math.log1p(Math.exp(b - a)));

/** How likely the whole recording is to be exactly these sounds, over every possible timing. */
function likelihood(blank, rows) {
  const n = rows.length * 2 + 1;
  let was = new Float64Array(n).fill(NONE);
  let now = new Float64Array(n);
  was[0] = blank[0];
  if (n > 1) was[1] = rows[0][0];
  for (let t = 1; t < blank.length; t++) {
    for (let s = 0; s < n; s++) {
      let p = was[s];
      if (s > 0) p = add(p, was[s - 1]);
      // Skipping the blank between two sounds is allowed unless they are the same sound.
      if (s > 1 && s % 2 === 1 && rows[(s - 1) / 2] !== rows[(s - 3) / 2]) p = add(p, was[s - 2]);
      now[s] = p + (s % 2 ? rows[(s - 1) / 2][t] : blank[t]);
    }
    [was, now] = [now, was];
  }
  return n > 1 ? add(was[n - 1], was[n - 2]) : was[0];
}

/** The most likely timing: the frame where each sound is clearest. */
function timing(blank, rows) {
  const n = rows.length * 2 + 1;
  const T = blank.length;
  const from = Array.from({ length: T }, () => new Int32Array(n));
  let was = new Float64Array(n).fill(NONE);
  was[0] = blank[0];
  if (n > 1) was[1] = rows[0][0];
  for (let t = 1; t < T; t++) {
    const now = new Float64Array(n);
    for (let s = 0; s < n; s++) {
      let best = s;
      if (s > 0 && was[s - 1] > was[best]) best = s - 1;
      if (s > 1 && s % 2 === 1 && rows[(s - 1) / 2] !== rows[(s - 3) / 2] && was[s - 2] > was[best]) best = s - 2;
      from[t][s] = best;
      now[s] = was[best] + (s % 2 ? rows[(s - 1) / 2][t] : blank[t]);
    }
    was = now;
  }
  let s = was[n - 1] > was[n - 2] ? n - 1 : n - 2;
  const at = new Array(rows.length).fill(0);
  const best = new Array(rows.length).fill(-Infinity);
  for (let t = T - 1; t >= 0; t--) {
    if (s % 2) {
      const i = (s - 1) / 2;
      if (rows[i][t] > best[i]) {
        best[i] = rows[i][t];
        at[i] = t;
      }
    }
    s = from[t][s];
  }
  return at;
}

module.exports = { likelihood, timing };
