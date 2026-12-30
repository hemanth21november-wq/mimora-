/** Turns a full dictionary entry into something a learner can read: common uses first, nothing old or rude. */
const HIDE = /^(obsolete|archaic|rare|dated|historical|dialectal|nonstandard|proscribed|misspelling|abbreviation|initialism|slang|vulgar|offensive|derogatory|slur|ethnic|euphemistic|childish|ephemeral)$/;
const KINDS = 3;
/** The most used kind of word gets more room than the others. */
const MEANINGS = [3, 2, 1];
const PLAIN = /^(uk|us|received pronunciation|general american|british|canada)$/i;

export const isWord = text => /^[\p{L}][\p{L}' -]{0,39}$/u.test(text.trim());
const list = x => (Array.isArray(x) ? x : []);
const text = x => (typeof x === 'string' ? x.trim() : '');

/** "simple past of go" and "standard spelling of color" both point to another word. */
const pointsTo = sense => {
  const plain = text(sense.definition).replace(/\s*[(“].*?[)”]/g, '').replace(/[.:;,].*$/, '');
  const at = plain.lastIndexOf(' of ');
  const isForm = list(sense.tags).some(t => t === 'form of' || t === 'alt of') || /\b(spelling|form) of\b/.test(plain);
  const word = plain.slice(at + 4).split(' and ')[0].trim();
  return isForm && at > 0 && isWord(word) ? { word, spelling: /\bspelling of\b/.test(plain) } : undefined;
};

const spoken = entry => {
  const all = list(entry.pronunciations).filter(p => p?.type === 'ipa' && text(p.text).startsWith('/'));
  const best = all.find(p => list(p.tags).some(t => PLAIN.test(t))) ?? all.find(p => !list(p.tags).length) ?? all[0];
  return best && text(best.text).replace(/^\/|\/$/g, '');
};

/** Returns undefined if there is nothing suitable to show. */
export function readEntry(data) {
  const kinds = [];
  let ipa;
  list(data?.entries).filter(Boolean).forEach(entry => {
    ipa = ipa ?? spoken(entry);
    const meanings = list(entry.senses)
      .filter(s => text(s?.definition) && !list(s.tags).some(t => HIDE.test(t)) && !/letter-case form/.test(s.definition))
      .map(s => ({
        meaning: text(s.definition).replace(/^(\([^)]*\)\s*)+/, ''),
        example: list(s.examples).map(text).find(e => e && e.length < 140),
        base: pointsTo(s),
        similar: list(s.synonyms).map(text).filter(isWord),
        opposite: list(s.antonyms).map(text).filter(isWord),
      }))
      .filter(m => m.meaning);
    if (!meanings.length) {
      return;
    }
    const same = kinds.find(k => k.pos === text(entry.partOfSpeech));
    if (same) {
      same.meanings.push(...meanings);
    } else {
      kinds.push({ pos: text(entry.partOfSpeech), meanings });
    }
  });
  if (!kinds.length) {
    return undefined;
  }
  const shown = kinds.slice(0, KINDS).map((k, i) => ({ ...k, meanings: k.meanings.slice(0, MEANINGS[i]) }));
  // Later meanings and longer lists have unusual words that would mislead a learner.
  const main = shown[0].meanings.slice(0, 2);
  const few = key => [...new Set(main.flatMap(m => m[key]))].slice(0, 4);
  const { base } = main[0];
  const url = text(data.source?.url);
  return {
    word: text(data.word),
    ipa,
    kinds: shown,
    base: base?.word,
    // Only another form of a word, with no meaning of its own, such as "children" or "colour".
    formOnly: shown.every(k => k.meanings.every(m => m.base)),
    spelling: !!base?.spelling,
    similar: few('similar'),
    opposite: few('opposite'),
    url: url.startsWith('https://en.wiktionary.org/') ? url : 'https://en.wiktionary.org/',
  };
}
