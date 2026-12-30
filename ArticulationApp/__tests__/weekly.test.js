import { WORDS } from '../src/data/words';
import { achievements } from '../src/utils/achievements';
import { addDays } from '../src/utils/dates';
import { initialState, mergeProgress, reducer, upgrade } from '../src/utils/progress';
import { CHALLENGES, weeklyChallenge, weekOf } from '../src/utils/weekly';

const MON = '2026-12-28';
const act = (s, day, ...actions) => actions.reduce((x, a) => reducer(x, a, day, 1), s);
const start = day => act(initialState(day), day, { type: 'onboard', prefs: { level: 1 } });
const finish = (exercise, n) => Array(n).fill({ type: 'finish', exercise });
const learn = (n, from = 0) => WORDS.slice(from, from + n).map(w => ({ type: 'learn', id: w.id }));
/** Everything a week asks for, from its own list. */
const all = s => weeklyChallenge(s).tasks.flatMap(t => (t.kind === 'words' ? learn(t.need) : finish(t.kind, t.need)));

test('weeks run from Monday to Sunday, across the new year and before the first one', () => {
  expect(new Date(2026, 11, 28).getDay()).toBe(1);
  for (let i = 0; i < 7; i++) {
    expect(weekOf(addDays(MON, i))).toBe(MON);
    expect(weeklyChallenge(initialState(addDays(MON, i))).daysLeft).toBe(7 - i);
  }
  expect(weekOf('2027-01-04')).toBe('2027-01-04');
  expect(weekOf('2025-12-31')).toBe('2025-12-29');
  expect(weeklyChallenge(initialState('2025-12-31')).title).toBeTruthy();
});

test('every challenge comes round, never twice in a row, and can be finished', () => {
  const ids = CHALLENGES.map((_, i) => weeklyChallenge(initialState(addDays(MON, i * 7))).id);
  expect(new Set(ids).size).toBe(CHALLENGES.length);
  CHALLENGES.forEach((_, i) => {
    const day = addDays(MON, i * 7 + 2);
    const s = start(day);
    const steps = all(s);
    const almost = act(s, day, ...steps.slice(0, -1));
    expect(weeklyChallenge(almost).done).toBe(false);
    const done = act(almost, day, steps[steps.length - 1]);
    expect(weeklyChallenge(done).done).toBe(true);
    expect(done.weeksDone).toEqual([weekOf(day)]);
    expect(act(done, day, ...finish('quiz', 2)).weeksDone).toHaveLength(1);
  });
});

test('Sunday counts, Monday starts again, and finished weeks earn badges', () => {
  const sunday = addDays(MON, 6);
  let s = start(MON);
  const steps = all(s);
  s = act(act(s, MON, ...steps.slice(0, 5)), sunday, ...steps.slice(5));
  expect(weeklyChallenge(s).done).toBe(true);
  s = act(s, addDays(MON, 7), { type: 'newDay' });
  expect(weeklyChallenge(s).tasks.every(t => t.have === 0)).toBe(true);
  expect(weeklyChallenge(s).done).toBe(false);
  expect(achievements(s).find(b => b.id === 'first-weekly').earned).toBe(true);
  expect(achievements(s).find(b => b.id === 'four-weekly')).toMatchObject({ have: 1, earned: false });
});

test('progress saved before weekly challenges still opens', () => {
  const { weekly, weeksDone, ...old } = start(MON);
  expect(weekly && weeksDone).toBeTruthy();
  expect(weeklyChallenge(upgrade(old)).done).toBe(false);
  expect(act(old, MON, { type: 'hydrate', state: old }, ...finish('quiz', 1)).weekly).toEqual({ week: MON, counts: { quiz: 1 } });
  expect(mergeProgress(old, old).weeksDone).toEqual([]);
});

test('two phones: words add up, a finished week is kept, and an old week never replaces a new one', () => {
  const s = start(MON);
  const a = act(s, MON, ...learn(3), ...finish('speaking', 2));
  const b = act(s, MON, ...learn(4, 3), ...finish('speaking', 1), ...finish('quiz', 1));
  expect(mergeProgress(a, b).weekly.counts).toEqual({ speaking: 2, quiz: 1 });
  expect(Object.keys(mergeProgress(a, b).cards)).toHaveLength(7);
  const won = act(s, MON, ...all(s));
  expect(mergeProgress(s, won).weeksDone).toEqual([MON]);
  const next = act(a, addDays(MON, 7), ...finish('quiz', 1));
  expect(mergeProgress(next, b).weekly).toEqual(next.weekly);
  expect(mergeProgress(b, next).weekly).toEqual(next.weekly);
});

test('starting over clears the week', () => {
  const s = act(start(MON), MON, ...finish('quiz', 2));
  expect(reducer(s, { type: 'reset' }, MON, 5)).toMatchObject({ weekly: { week: '', counts: {} }, weeksDone: [] });
});
