import { translate } from '../data/translations';
import { WORDS, WORDS_BY_ID } from '../data/words';

/** The only way screens reach word content, so it can move to a server later. */
export const allWords = () => WORDS;
export const getWord = id => WORDS_BY_ID[id];
export const getWords = ids => ids.map(getWord).filter(Boolean);
export const nativeMeaning = (id, language) => translate(id, language);

export const searchWords = (query, language, words = WORDS) => {
  const q = query.trim().toLowerCase();
  return q ? words.filter(w => [w.id, w.meaning, translate(w.id, language)].some(x => x?.toLowerCase().includes(q))) : words;
};
