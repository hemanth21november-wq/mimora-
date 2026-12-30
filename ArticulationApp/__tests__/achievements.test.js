import { achievements, speakingSessions } from '../src/utils/achievements';
import { initialState } from '../src/utils/progress';

const badge = (state, id) => achievements(state).find(b => b.id === id);

test('nothing is earned at the start', () => {
  expect(achievements(initialState('2026-03-10')).some(b => b.earned)).toBe(false);
});

test('badges come from saved progress and are kept after a gap', () => {
  const state = {
    ...initialState('2026-03-20'),
    cards: { arrive: {}, borrow: {} },
    counts: { talk: 2, speaking: 3, perfectQuiz: 1 },
    activity: { '2026-03-01': 1, '2026-03-02': 2, '2026-03-03': 1 },
  };
  expect(speakingSessions(state)).toBe(5);
  expect(badge(state, 'first-word').earned).toBe(true);
  expect(badge(state, 'ten-words')).toMatchObject({ earned: false, have: 2, need: 10 });
  expect(badge(state, 'first-quiz').earned).toBe(true);
  expect(badge(state, 'brave-voice').earned).toBe(true);
  expect(badge(state, 'three-days').earned).toBe(true);
  expect(badge(state, 'week')).toMatchObject({ earned: false, have: 3 });
});
