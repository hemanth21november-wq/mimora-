import axios from 'axios';
import { voxy } from '../components/VoxyMascot/VoxyController';
import { readEntry } from '../utils/dictionary';

/** A free dictionary with no key, built from Wiktionary. Only the word being looked up is sent. */
const api = axios.create({ baseURL: 'https://freedictionaryapi.com/api/v1/entries/en/', timeout: 12000 });
const found = new Map();

/** "children" borrows its meanings from "child". */
const withBase = async entry => {
  if (!entry?.formOnly || !entry.base || entry.base === entry.word) {
    return entry;
  }
  const base = await fetchWord(entry.base);
  if (!base || base.formOnly) {
    return entry;
  }
  const ipa = entry.ipa ?? (entry.spelling ? base.ipa : undefined);
  return { ...base, word: entry.word, ipa, base: entry.base, note: entry.kinds[0].meanings[0].meaning, url: entry.url };
};

const fetchWord = async word => readEntry((await api.get(encodeURIComponent(word))).data);

/** Returns the entry, or undefined if there is no such word. Throws if the dictionary cannot be reached. */
export async function lookUp(query) {
  const word = query.trim().toLowerCase();
  if (found.has(word)) {
    return found.get(word);
  }
  voxy.begin('thinking');
  try {
    // Names such as "Monday" are listed with a capital letter.
    const entry = await withBase((await fetchWord(word)) ?? (await fetchWord(word[0].toUpperCase() + word.slice(1))));
    found.set(word, entry);
    return entry;
  } finally {
    voxy.end('thinking');
  }
}
