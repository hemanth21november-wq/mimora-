import { dayKey } from './dates';
import { learnedOn, newCard, pickDaily, reviewCard } from './learning';
import { countWeekly, saveWeek } from './weekly';

const VERSION = 2;

/** All learner data. Dates are local `YYYY-MM-DD` keys. */
export const initialState = (today = dayKey()) => ({
  version: VERSION,
  onboarded: false,
  avatar: 'happy',
  prefs: { reason: 'daily', language: 'hi', minutes: 10, target: 10, level: 1, voxy: 'space' }, // `voxy` is the robot's look.
  startedOn: today,
  today,
  daily: [],
  cards: {}, // Learned words by id.
  needs: [], // Words the learner asked to practise more.
  activity: {}, // Exercises finished per day.
  counts: {}, // Times each kind of exercise was finished.
  quiz: { asked: 0, correct: 0 },
  weekly: { week: '', counts: {} }, // Exercises finished in the current week, which is named by its Monday.
  weeksDone: [], // Weeks whose challenge was completed.
  easyDay: null,
  celebrated: [],
  settingsAt: 0, // When settings last changed, and when the learner last started over, in ms.
  resetAt: 0,
});

/** Fills in fields added since the state was saved. Version 1 users see the new onboarding once. */
export const upgrade = saved => {
  const base = initialState(saved.today);
  const old = saved.version !== VERSION;
  return {
    ...base,
    ...saved,
    version: VERSION,
    onboarded: old ? false : saved.onboarded,
    prefs: { ...base.prefs, ...(old ? { language: saved.prefs?.language ?? 'hi', level: saved.prefs?.level ?? 1 } : saved.prefs) },
    quiz: { ...base.quiz, ...saved.quiz },
    weekly: { ...base.weekly, ...saved.weekly },
  };
};

const redeal = s => ({ ...s, daily: pickDaily(s.cards, s.prefs.level, s.today) });
const log = s => ({ ...s, activity: { ...s.activity, [s.today]: (s.activity[s.today] ?? 0) + 1 } });
const without = (list, id) => list.filter(x => x !== id);

export const reducer = (prev, action, now = dayKey(), time = Date.now()) => {
  if (action.type === 'reset') {
    return { ...initialState(now), avatar: prev.avatar, settingsAt: time, resetAt: time };
  }
  const loaded = action.type === 'hydrate' ? upgrade(action.state) : prev;
  // Any action after midnight first rolls the app over to the new day.
  const s = loaded.today === now ? loaded : redeal({ ...loaded, today: now });
  switch (action.type) {
    case 'hydrate':
      return s.onboarded && !s.daily.length ? redeal(s) : s;
    case 'newDay':
      return s;
    case 'onboard':
      return redeal({ ...s, onboarded: true, settingsAt: time, prefs: { ...s.prefs, ...action.prefs } });
    case 'learn':
      return s.cards[action.id]
        ? s
        : saveWeek(log({ ...s, cards: { ...s.cards, [action.id]: newCard(now) }, needs: without(s.needs, action.id) }));
    case 'review': {
      const card = s.cards[action.id];
      const needs = action.remembered ? without(s.needs, action.id) : [...without(s.needs, action.id), action.id];
      const cards = card ? { ...s.cards, [action.id]: reviewCard(card, action.remembered, now) } : s.cards;
      return log({ ...s, cards, needs });
    }
    case 'quizAnswer': {
      const card = s.cards[action.id];
      return {
        ...s,
        quiz: { asked: s.quiz.asked + 1, correct: s.quiz.correct + (action.correct ? 1 : 0) },
        cards: card && !action.correct ? { ...s.cards, [action.id]: reviewCard(card, false, now) } : s.cards,
      };
    }
    case 'finish':
      return saveWeek(countWeekly(log({ ...s, counts: { ...s.counts, [action.exercise]: (s.counts[action.exercise] ?? 0) + 1 } }), action.exercise));
    case 'prefs': {
      const next = { ...s, settingsAt: time, prefs: { ...s.prefs, ...action.prefs } };
      return action.prefs.level && action.prefs.level !== s.prefs.level ? redeal(next) : next;
    }
    case 'avatar':
      return { ...s, avatar: action.avatar, settingsAt: time };
    case 'easyDay':
      return { ...s, easyDay: action.on ? now : null };
    case 'celebrated':
      return { ...s, celebrated: [...new Set([...s.celebrated, ...action.ids])] };
    default:
      return s;
  }
};

export const hasProgress = s => Object.keys(s.cards).length > 0 || Object.keys(s.activity).length > 0;

const mergeMax = (a, b) => {
  const out = { ...a };
  Object.keys(b).forEach(k => {
    out[k] = Math.max(out[k] ?? 0, b[k]);
  });
  return out;
};
const mergeWeek = (a, b) => (a.week === b.week ? { week: a.week, counts: mergeMax(a.counts, b.counts) } : a.week > b.week ? a : b);
const newerCard = (a, b) => {
  if (!a || !b) {
    return a ?? b;
  }
  const seen = c => c.seenOn ?? c.learnedOn;
  return seen(a) === seen(b) ? (a.box >= b.box ? a : b) : seen(a) > seen(b) ? a : b;
};

/** Today's words after a merge, without moving the ones already on screen. */
const keepOrder = (before, after) => [...before.filter(id => after.includes(id)), ...after.filter(id => !before.includes(id))];

/**
 * Combines progress from two devices without losing anything. The newest settings win. After starting
 * over, what was saved before that moment is left out, so deleted progress does not come back.
 */
export const mergeProgress = (local, remote) => {
  const a = upgrade(local);
  const b = upgrade(remote);
  if (a.resetAt !== b.resetAt) {
    return a.resetAt > b.resetAt ? a : b;
  }
  const newer = b.settingsAt > a.settingsAt ? b : a;
  const main = a.onboarded === b.onboarded ? newer : a.onboarded ? a : b;
  const other = main === a ? b : a;
  const cards = {};
  [...Object.keys(a.cards), ...Object.keys(b.cards)].forEach(id => {
    cards[id] = newerCard(a.cards[id], b.cards[id]);
  });
  return saveWeek({
    ...main,
    today: a.today, // Phones in different time zones each keep their own day.
    startedOn: a.startedOn < b.startedOn ? a.startedOn : b.startedOn,
    daily: main.onboarded ? keepOrder(main.daily, pickDaily(cards, main.prefs.level, a.today)) : main.daily,
    cards,
    needs: [...new Set([...main.needs, ...other.needs])],
    activity: mergeMax(a.activity, b.activity),
    counts: mergeMax(a.counts, b.counts),
    quiz: a.quiz.asked >= b.quiz.asked ? a.quiz : b.quiz,
    weekly: mergeWeek(a.weekly, b.weekly),
    weeksDone: [...new Set([...a.weeksDone, ...b.weeksDone])].sort(),
    celebrated: [...new Set([...a.celebrated, ...b.celebrated])],
  });
};

export const learnedToday = s => learnedOn(s.cards, s.today);
