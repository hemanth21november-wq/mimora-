import { SENTENCES, TOPICS } from '../data/content';
import { daysBetween } from './dates';

const dayNumber = today => Math.abs(daysBetween('2026-01-01', today));

/** A different topic each day, the same all day. */
export const topicOfDay = today => dayNumber(today) % TOPICS.length;

/** Five sentences, moving on each day. */
export const sentencesOfDay = (today, n = 5) =>
  Array.from({ length: n }, (_, i) => SENTENCES[(dayNumber(today) * n + i) % SENTENCES.length]);
