import { TRANSLATIONS, LANGUAGES } from '../src/data/translations';
import { WORDS } from '../src/data/words';
import { addDays, daysBetween } from '../src/utils/dates';
import { CHALLENGE_DAYS, DAILY_WORDS, dailyTarget, longestStreak, newCard, nextMilestone, pickDaily, reviewCard, streak, testLevel, wasAway } from '../src/utils/learning';
import { initialState, mergeProgress, reducer, upgrade } from '../src/utils/progress';
import { blankOut, buildQuiz, makeQuestion, QUESTION_TYPES } from '../src/utils/quiz';

const DAY = '2026-12-29';
test('the level test: words lead, speaking moves it one step at most, skipping changes nothing', () => {
  expect([0, 3, 5].map(n => testLevel(n))).toEqual([1, 2, 3]);
  expect([0, 1, 2, 3].map(n => testLevel(0, n))).toEqual([1, 1, 1, 2]);
  expect([0, 1, 2, 3].map(n => testLevel(3, n))).toEqual([2, 2, 2, 2]);
  expect([0, 1, 2, 3].map(n => testLevel(5, n))).toEqual([2, 2, 3, 3]);
});

const start = () => reducer(initialState(DAY), { type: 'onboard', prefs: { language: 'ta', level: 1, minutes: 10, reason: 'work', target: 10 } }, DAY);
const run = (s, ...actions) => actions.reduce((x, a) => reducer(x, a, DAY), s);

test('every word is complete and translated', () => {
  expect(new Set(WORDS.map(w => w.id)).size).toBe(WORDS.length);
  WORDS.forEach(w => {
    expect(w.syllables[w.stress]).toBeTruthy();
    expect(w.synonyms.length).toBeGreaterThan(0);
    expect(blankOut(w)).toContain('_____');
    LANGUAGES.forEach(l => expect(TRANSLATIONS[w.id][l.id]).toBeTruthy());
  });
});

test('there are enough words for the 30-day challenge, with care over each one', () => {
  expect(WORDS.length).toBeGreaterThanOrEqual(CHALLENGE_DAYS * DAILY_WORDS);
  [1, 2, 3].forEach(l => expect(WORDS.filter(w => w.level === l).length).toBeGreaterThanOrEqual(100));
  const vowels = /aɪə|aʊə|eɪ|aɪ|ɔɪ|əʊ|aʊ|ɪə|eə|ʊə|iː|ɑː|ɔː|uː|ɜː|[æeɪɒʌʊəiu]/g;
  const scripts = { hi: /^[\u0900-\u097F ,-]+$/, ta: /^[\u0B80-\u0BFF ,]+$/, ml: /^[\u0D00-\u0D7F ,\u200c\u200d]+$/, te: /^[\u0C00-\u0C7F ,\u200c\u200d]+$/ };
  const problems = WORDS.flatMap(w => {
    const before = w.ipa.split('ˈ')[0].match(vowels)?.length ?? 0;
    return [
      w.example.match(new RegExp(`\\b${w.id}\\b`, 'gi'))?.length !== 1 && 'example needs the word once',
      w.syllables.length > 1 && before !== w.stress && 'stress and pronunciation disagree',
      new RegExp(`\\b${w.id}\\b`, 'i').test(w.meaning) && 'meaning gives the word away',
      w.synonyms.some(x => w.antonyms.includes(x)) && 'same word is a synonym and an antonym',
      ...Object.keys(scripts).map(l => !scripts[l].test(TRANSLATIONS[w.id][l]) && `${l} is in the wrong script`),
    ].filter(Boolean).map(p => `${w.id}: ${p}`);
  });
  expect(problems).toEqual([]);
  expect(Object.keys(TRANSLATIONS).sort()).toEqual(WORDS.map(w => w.id).sort());
});

test('a learner at any level meets ten new words on each of 30 days', () => {
  [1, 2, 3].forEach(level => {
    const cards = {};
    for (let i = 0; i < CHALLENGE_DAYS; i++) {
      const day = addDays(DAY, i);
      const ids = pickDaily(cards, level, day);
      expect(ids).toHaveLength(DAILY_WORDS);
      ids.forEach(id => {
        expect(cards[id]).toBeUndefined();
        cards[id] = newCard(day);
      });
    }
  });
});

test('dates cross months and years', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(daysBetween('2026-02-27', '2026-03-01')).toBe(2);
});

test('ten words are dealt daily and learned ones stay for the day', () => {
  let s = start();
  expect(s.daily).toHaveLength(10);
  s = run(s, { type: 'learn', id: s.daily[0] });
  expect(pickDaily(s.cards, 1, DAY)).toHaveLength(10);
  const next = reducer(s, { type: 'newDay' }, '2026-12-30');
  expect(next.daily).toHaveLength(10);
  expect(next.daily).not.toContain(s.daily[0]);
});

test('reviews lengthen only when due, and forgetting brings a word back tomorrow', () => {
  const card = { box: 2, due: DAY, learnedOn: '2026-12-20', seenOn: '2026-12-25' };
  const kept = reviewCard(card, true, DAY);
  expect(kept).toMatchObject({ box: 3, due: '2027-01-06' });
  expect(reviewCard(kept, true, DAY)).toBe(kept);
  expect(reviewCard(kept, false, DAY)).toMatchObject({ box: 0, due: '2026-12-30' });
});

test('streaks', () => {
  const activity = { '2026-12-01': 1, '2026-12-02': 1, '2026-12-03': 2, '2026-12-28': 1 };
  expect(streak(activity, DAY)).toBe(1);
  expect(longestStreak(activity)).toBe(3);
  expect(wasAway(activity, DAY)).toBe(false);
  expect(wasAway({ '2026-12-20': 1 }, DAY)).toBe(true);
});

test('an easier day lowers the goal for today only', () => {
  let s = start();
  expect(dailyTarget(s)).toBe(10);
  s = run(s, { type: 'easyDay', on: true });
  expect(dailyTarget(s)).toBe(3);
  expect(dailyTarget(reducer(s, { type: 'newDay' }, '2026-12-30'))).toBe(10);
});

test('milestones are celebrated once', () => {
  let s = start();
  s = run(s, ...s.daily.map(id => ({ type: 'learn', id })));
  expect(nextMilestone(s)).toMatchObject({ id: 'words-10', n: 10 });
  expect(nextMilestone(run(s, { type: 'celebrated', ids: ['words-10'] }))).toBeUndefined();
});

test('quiz answers count, and a miss brings the word back', () => {
  let s = start();
  const id = s.daily[0];
  s = run(s, { type: 'learn', id });
  s = reducer(s, { type: 'quizAnswer', id, correct: false }, '2027-01-05');
  expect(s.quiz).toEqual({ asked: 1, correct: 0 });
  expect(s.cards[id].due).toBe('2027-01-06');
});

test('progress saved by the first version is kept', () => {
  const old = { onboarded: true, today: DAY, prefs: { goal: 'work', language: 'te', dailyCount: 5, level: 2 }, cards: { improve: { box: 1, due: DAY, learnedOn: '2026-12-28' } }, activity: { '2026-12-28': 4 }, counts: { talk: 2 } };
  const s = upgrade(old);
  expect(s).toMatchObject({ onboarded: false, prefs: { language: 'te', level: 2, target: 10 }, counts: { talk: 2 }, quiz: { asked: 0 } });
  expect(s.cards.improve.box).toBe(1);
});

test('merging two devices loses nothing', () => {
  const a = run(start(), { type: 'learn', id: 'improve' }, { type: 'finish', exercise: 'quiz' });
  const b = run(start(), { type: 'learn', id: 'polite' });
  const m = mergeProgress(a, b);
  expect(Object.keys(m.cards).sort()).toEqual(['improve', 'polite']);
  expect(m.activity[DAY]).toBe(2);
  expect(m.counts.quiz).toBe(1);
  const fresh = mergeProgress(initialState(DAY), a);
  expect(fresh.onboarded).toBe(true);
  expect(fresh.cards.improve).toBeTruthy();
});

test('the newest settings win a merge, whichever phone they come from', () => {
  const at = (s, action, time) => reducer(s, action, DAY, time);
  const base = at(start(), { type: 'prefs', prefs: { target: 5 } }, 1000);
  const old = { ...base, settingsAt: 1000 };
  const changed = at(base, { type: 'prefs', prefs: { target: 20 } }, 2000);
  expect(mergeProgress(old, changed).prefs.target).toBe(20);
  expect(mergeProgress(changed, old).prefs.target).toBe(20);
});

test('progress deleted by starting over does not come back from another phone', () => {
  const other = run(start(), { type: 'learn', id: 'improve' });
  const cleared = reducer(other, { type: 'reset' }, DAY, 5000);
  expect(mergeProgress(cleared, other).cards).toEqual({});
  expect(mergeProgress(other, cleared).cards).toEqual({});
  const again = run(cleared, { type: 'learn', id: 'polite' });
  expect(Object.keys(mergeProgress(cleared, again).cards)).toEqual(['polite']);
});

test('a merge settles, and leaves today\'s words in their order', () => {
  const a = run(start(), { type: 'learn', id: start().daily[4] });
  expect(mergeProgress(a, a)).toEqual(a);
  const b = run(start(), { type: 'learn', id: start().daily[1] });
  const m = mergeProgress(a, b);
  expect(m.daily).toEqual(a.daily);
  expect(mergeProgress(m, m)).toEqual(m);
  expect(mergeProgress(m, { ...m, today: addDays(DAY, 1) }).today).toBe(DAY);
});

test('every question of every kind has four fair options', () => {
  WORDS.forEach(w =>
    QUESTION_TYPES.filter(t => t !== 'antonym' || w.antonyms.length).forEach(t => {
      const q = makeQuestion(w, t);
      expect(new Set(q.options.map(o => o.toLowerCase())).size).toBe(4);
      const right = q.options[q.answer].toLowerCase();
      const expected = { meaning: w.meaning, word: w.id, blank: w.id, synonym: w.synonyms[0], antonym: w.antonyms[0] }[t];
      expect(right).toBe(expected.toLowerCase());
      if (t === 'synonym' || t === 'antonym') {
        const alsoRight = (t === 'synonym' ? w.synonyms : w.antonyms).map(x => x.toLowerCase());
        expect(q.options.filter(o => alsoRight.includes(o.toLowerCase()))).toHaveLength(1);
      }
    }),
  );
});

test('a quiz has ten questions and uses all five kinds', () => {
  const quiz = buildQuiz(WORDS.slice(0, 10));
  expect(quiz).toHaveLength(10);
  expect(new Set(buildQuiz(WORDS.filter(w => w.antonyms.length)).map(q => q.type)).size).toBe(5);
  expect(buildQuiz([])).toHaveLength(0);
});
