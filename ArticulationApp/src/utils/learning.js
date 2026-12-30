import { WORDS, WORDS_BY_ID } from '../data/words';
import { addDays } from './dates';

/** Days until the next review, by how many times a word has been remembered. */
export const INTERVALS = [1, 2, 4, 8, 16, 30];
export const DAILY_WORDS = 10;
export const CHALLENGE_DAYS = 30;
export const EASY_TARGET = 3;

export const newCard = today => ({ box: 0, due: addDays(today, INTERVALS[0]), learnedOn: today, seenOn: today });

/** Remembering a word early leaves its plan alone; forgetting it always brings it back tomorrow. */
export const reviewCard = (card, remembered, today) => {
  if (remembered && card.due > today) {
    return card;
  }
  const box = remembered ? Math.min(card.box + 1, INTERVALS.length - 1) : 0;
  return { ...card, box, due: addDays(today, INTERVALS[box]), seenOn: today };
};

export const dueIds = (cards, today) => Object.keys(cards).filter(id => WORDS_BY_ID[id] && cards[id].due <= today);
export const learnedOn = (cards, day) => Object.keys(cards).filter(id => cards[id].learnedOn === day).length;

/** Consecutive active days. Today does not break the streak until it is over. */
export const streak = (activity, today) => {
  let day = activity[today] ? today : addDays(today, -1);
  let n = 0;
  while (activity[day]) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
};

export const longestStreak = activity =>
  Object.keys(activity).reduce((best, day) => {
    if (activity[addDays(day, 1)]) {
      return best; // Only count from the last day of each run.
    }
    return Math.max(best, streak(activity, day));
  }, 0);

/** Active days in the challenge. Missed days are never subtracted. */
export const challengeDays = activity => Math.min(CHALLENGE_DAYS, Object.keys(activity).length);

/** Words learned today stay in the set; the rest are unseen words nearest the learner's level. */
export const pickDaily = (cards, level, today, count = DAILY_WORDS) => {
  const done = Object.keys(cards).filter(id => cards[id].learnedOn === today && WORDS_BY_ID[id]);
  const distance = x => Math.abs(x.level - level);
  const unseen = WORDS.filter(x => !cards[x.id]).sort((a, b) => distance(a) - distance(b));
  return [...done, ...unseen.slice(0, Math.max(0, count - done.length)).map(x => x.id)];
};

export const dailyTarget = s => Math.min(s.daily.length, s.easyDay === s.today ? EASY_TARGET : s.prefs.target);

export const placementLevel = correct => (correct >= 5 ? 3 : correct >= 3 ? 2 : 1);

/**
 * The level from the test. Vocabulary matters most, because the level decides which words come up, and
 * phones mishear people. Speaking moves it by one, only when the two are far apart. Skipping changes nothing.
 */
export const testLevel = (correct, spoken) => {
  const words = placementLevel(correct);
  return spoken === undefined ? words : words + Math.trunc((Math.max(1, spoken) - words) / 2);
};

/** Returning after a gap is when a smaller goal helps most. */
export const wasAway = (activity, today) =>
  Object.keys(activity).length > 0 && !activity[today] && !activity[addDays(today, -1)];

export const MILESTONE_SIZES = { words: [10, 25, 50, 75, 100, 200, 300], streak: [3, 7, 14, 30] };

/** The biggest milestone reached that has not been celebrated yet. */
export const nextMilestone = s => {
  const words = Object.keys(s.cards).length;
  const days = streak(s.activity, s.today);
  const reached = [
    ...MILESTONE_SIZES.streak.filter(n => days >= n).map(n => ({ id: `streak-${n}`, kind: 'streak', n })),
    ...MILESTONE_SIZES.words.filter(n => words >= n).map(n => ({ id: `words-${n}`, kind: 'words', n })),
  ];
  return reached.filter(m => !s.celebrated.includes(m.id)).pop();
};

export const shuffle = (items, random = Math.random) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
