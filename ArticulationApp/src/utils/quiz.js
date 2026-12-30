import { WORDS } from '../data/words';
import { shuffle } from './learning';

export const QUIZ_SIZE = 10;
export const QUESTION_TYPES = ['meaning', 'word', 'blank', 'synonym', 'antonym'];

const capital = s => s[0].toUpperCase() + s.slice(1);
export const blankOut = word => word.example.replace(new RegExp(word.id, 'i'), '_____');

const BUILD = {
  meaning: w => ({
    prompt: `What does “${w.id}” mean?`,
    answer: w.meaning,
    others: x => [x.meaning],
  }),
  word: w => ({ prompt: 'Which word means this?', detail: w.meaning, answer: w.id, others: x => [x.id] }),
  blank: w => ({ prompt: 'Complete the sentence', detail: blankOut(w), answer: w.id, others: x => [x.id] }),
  synonym: w => ({
    prompt: `Which word is closest to “${w.id}”?`,
    answer: w.synonyms[0],
    // Opposites make fair wrong answers; words sharing a synonym do not.
    others: x => [x.synonyms[0]],
  }),
  antonym: w => ({ prompt: `Which is the opposite of “${w.id}”?`, answer: w.antonyms[0], others: x => [x.antonyms[0]] }),
};

const canAsk = (type, w) => (type === 'antonym' ? w.antonyms.length > 0 : type === 'synonym' ? w.synonyms.length > 0 : true);

/** Wrong answers must never be defensible, so anything related to the word is left out. */
const related = (a, b) => {
  const near = w => [w.id, ...w.synonyms];
  const links = [...near(a), ...a.antonyms];
  return [...near(b), ...b.antonyms].some(x => links.includes(x));
};

export function makeQuestion(word, type, random = Math.random) {
  const q = BUILD[type](word);
  const pool = shuffle(WORDS.filter(x => x.id !== word.id && !related(word, x)), random);
  const samePart = pool.filter(x => x.pos === word.pos);
  const wrong = [];
  for (const x of [...samePart, ...pool]) {
    const option = q.others(x)[0];
    if (option && option !== q.answer && !wrong.includes(option)) {
      wrong.push(option);
    }
    if (wrong.length === 3) {
      break;
    }
  }
  const options = shuffle([q.answer, ...wrong], random);
  return {
    word,
    type,
    prompt: q.prompt,
    detail: q.detail,
    options: options.map(capital),
    answer: options.indexOf(q.answer),
    // The meaning is already on screen when it was the answer or the question.
    explanation: ['meaning', 'word'].includes(type) ? `“${word.example}”` : `${capital(word.id)}: ${word.meaning}.`,
  };
}

/** Cycles through every question type, repeating words only when the pool is small. */
export function buildQuiz(pool, size = QUIZ_SIZE, random = Math.random) {
  const words = shuffle(pool, random);
  return Array.from({ length: words.length ? size : 0 }, (_, i) => {
    const word = words[i % words.length];
    const turn = i + Math.floor(i / words.length);
    const type = [0, 1, 2, 3, 4].map(k => QUESTION_TYPES[(turn + k) % 5]).find(t => canAsk(t, word));
    return makeQuestion(word, type, random);
  });
}
