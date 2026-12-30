const quote = s => `“${s}”`;
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const MAX_TIPS = 3;

/** Turns the checked sounds into one title and a few tips. `word` is given when a single Mimora word was practised. */
export function soundFeedback({ matched, words = [], stress }, word) {
  if (!matched) {
    return { tone: 'gentle', title: "Let's try that again", tips: ["I couldn't match that to these words. Speak close to the phone, and say only what is on the card."], words: [] };
  }
  const tips = words.flatMap(w =>
    w.sounds
      .filter(s => !s.ok)
      .map(s => (s.heard ? `${quote(w.word)}: I heard ${s.heard}. Aim for ${s.hint}.` : `${quote(w.word)}: I couldn't hear the sound of ${s.hint}.`)),
  );
  const marked = words.map(w => ({ word: w.word, ok: w.sounds.every(s => s.ok) }));
  const clear = marked.filter(w => w.ok).length;
  // Mimora's own words come with their stress; other words use the one from the sound list.
  const known = stress && word?.syllables.length === stress.syllables;
  const expected = known ? word.stress : stress?.expected;
  const name = at => (known ? quote(word.syllables[at]) : `the ${PLACES[at] ?? 'right'} part`);
  let stressTip;
  if (stress) {
    stressTip =
      stress.heard === null
        ? `I couldn't tell which part was strongest. Make ${name(expected)} longer and louder.`
        : stress.heard === expected
          ? `Your stress was right, on ${name(expected)}.`
          : `You stressed ${name(stress.heard)}. Make ${name(expected)} the longest and loudest.`;
  }
  const stressOk = !stress || stress.heard === null || stress.heard === expected;
  const good = !tips.length && stressOk;
  return {
    tone: good ? 'good' : 'gentle',
    title: good ? 'Your sounds were clear!' : tips.length ? (marked.length > 1 ? `${clear} of ${marked.length} words clear` : 'Nearly there!') : 'Clear sounds! Now the stress',
    tips: tips.slice(0, MAX_TIPS),
    stressTip,
    words: marked,
  };
}
