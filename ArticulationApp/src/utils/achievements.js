import { CHALLENGE_DAYS, longestStreak } from './learning';

const count = (s, ...kinds) => kinds.reduce((n, k) => n + (s.counts[k] ?? 0), 0);
export const quizzesDone = s => count(s, 'quiz', 'perfectQuiz');
/** Includes the exercise names used by the first version. */
export const speakingSessions = s => count(s, 'speaking', 'articulation', 'rolePlay', 'talk', 'shortTalk', 'pronounce');
const words = s => Object.keys(s.cards).length;
const best = s => longestStreak(s.activity);
const weeks = s => s.weeksDone.length;
const days = s => Object.keys(s.activity).length;

const BADGES = [
  { id: 'first-word', icon: 'words', title: 'First word', need: 1, of: words },
  { id: 'ten-words', icon: 'star', title: '10 words', need: 10, of: words },
  { id: 'fifty-words', icon: 'star', title: '50 words', need: 50, of: words },
  { id: 'hundred-words', icon: 'star', title: '100 words', need: 100, of: words },
  { id: 'all-words', icon: 'star', title: '300 words', need: 300, of: words },
  { id: 'first-quiz', icon: 'quiz', title: 'First quiz', need: 1, of: quizzesDone },
  { id: 'brave-voice', icon: 'mic', title: '5 speaking sessions', need: 5, of: speakingSessions },
  { id: 'three-days', icon: 'flame', title: '3 days in a row', need: 3, of: best },
  { id: 'week', icon: 'flame', title: '7 days in a row', need: 7, of: best },
  { id: 'challenge', icon: 'check', title: '30-day challenge', need: CHALLENGE_DAYS, of: days },
  { id: 'first-weekly', icon: 'check', title: 'Weekly challenge', need: 1, of: weeks },
  { id: 'four-weekly', icon: 'star', title: '4 weekly challenges', need: 4, of: weeks },
];

/** Every badge with how far along it is. Badges come from saved progress, so nothing extra is stored. */
export const achievements = s =>
  BADGES.map(({ of, ...b }) => {
    const have = Math.min(b.need, of(s));
    return { ...b, have, earned: have >= b.need };
  });
