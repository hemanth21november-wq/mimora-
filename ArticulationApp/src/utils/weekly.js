import { addDays, daysBetween } from './dates';

/** Any Monday works: weeks are counted from here, so everyone gets the same challenge in the same week. */
const FIRST_MONDAY = '2026-01-05';
const mod = (n, m) => ((n % m) + m) % m;

/** `kind` is an exercise name from the `finish` action, or `words` for new words learned. */
const TASKS = {
  words: { icon: 'words', label: n => `Learn ${n} new words`, screen: 'Words' },
  speaking: { icon: 'chat', label: n => `Give ${n} short talks`, screen: 'Speaking' },
  rolePlay: { icon: 'profile', label: n => `Finish ${n} role-plays`, screen: 'Practice' },
  articulation: { icon: 'mic', label: n => `Say ${n} sentences out loud`, screen: 'Articulation' },
  quiz: { icon: 'quiz', label: n => `Finish ${n} quizzes`, screen: 'Quiz' },
  sentence: { icon: 'blocks', label: n => `Finish ${n} sentence-building rounds`, screen: 'Sentences' },
};

export const CHALLENGES = [
  { id: 'interview', title: 'Interview ready', needs: { rolePlay: 2, speaking: 3, words: 15 } },
  { id: 'words', title: 'Word builder', needs: { words: 25, quiz: 3, sentence: 2 } },
  { id: 'voice', title: 'Clear voice', needs: { articulation: 15, speaking: 2, words: 10 } },
  { id: 'conversation', title: 'Conversation week', needs: { rolePlay: 3, articulation: 10, quiz: 2 } },
  { id: 'story', title: 'Storyteller', needs: { speaking: 4, sentence: 2, words: 15 } },
  { id: 'mix', title: 'A bit of everything', needs: { words: 10, speaking: 2, quiz: 2 } },
];

/** The Monday that a day's week starts on. */
export const weekOf = day => addDays(day, -mod(daysBetween(FIRST_MONDAY, day), 7));

const countsFor = (s, week) => (s.weekly.week === week ? s.weekly.counts : {});
const wordsIn = (cards, week) => {
  const end = addDays(week, 6);
  return Object.values(cards).filter(c => c.learnedOn >= week && c.learnedOn <= end).length;
};

/** This week's challenge and how far along it is. */
export const weeklyChallenge = s => {
  const week = weekOf(s.today);
  const { id, title, needs } = CHALLENGES[mod(daysBetween(FIRST_MONDAY, week) / 7, CHALLENGES.length)];
  const counts = countsFor(s, week);
  const tasks = Object.entries(needs).map(([kind, need]) => {
    const have = Math.min(need, kind === 'words' ? wordsIn(s.cards, week) : counts[kind] ?? 0);
    const { icon, label, screen } = TASKS[kind];
    return { kind, icon, screen, label: label(need), need, have, done: have >= need };
  });
  // Once finished it stays finished, even if the progress behind it changes.
  const done = s.weeksDone.includes(week) || tasks.every(t => t.done);
  return { id, title, week, tasks, done, daysLeft: 7 - daysBetween(week, s.today) };
};

/** Counts one finished exercise towards the week. A new week starts from zero. */
export const countWeekly = (s, kind) => {
  const week = weekOf(s.today);
  const counts = countsFor(s, week);
  return { ...s, weekly: { week, counts: { ...counts, [kind]: (counts[kind] ?? 0) + 1 } } };
};

/** Remembers the week as soon as its challenge is complete. */
export const saveWeek = s => {
  const { done, week } = weeklyChallenge(s);
  return done && !s.weeksDone.includes(week) ? { ...s, weeksDone: [...s.weeksDone, week] } : s;
};

export const weekBadge = week => `weekly-${week}`;
