import { useProgress } from '../context/ProgressContext';
import { allWords } from '../services/wordService';

/** Learned words first, topped up with today's words so practice always has enough to show. */
export function usePool(min) {
  const { state } = useProgress();
  const known = allWords().filter(w => state.cards[w.id]);
  const rank = w => (state.daily.includes(w.id) ? 0 : 1);
  const extra = allWords().filter(w => !state.cards[w.id]).sort((a, b) => rank(a) - rank(b));
  return known.length >= min ? known : [...known, ...extra.slice(0, min - known.length)];
}
