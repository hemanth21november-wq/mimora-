import { compareSpeech, sentenceFeedback, talkFeedback } from '../src/utils/speechFeedback';

const SENTENCE = 'I would like to improve my communication skills.';

test('names the missing word', () => {
  const r = compareSpeech(SENTENCE, 'I would like improve my communication skills');
  expect(r.missed).toEqual(['to']);
  expect(sentenceFeedback(r)).toMatchObject({ tone: 'gentle', title: 'Good attempt!', detail: 'You missed the word “to”. Try again.' });
});

test('case, punctuation and contractions do not count as mistakes', () => {
  expect(compareSpeech(SENTENCE, "i'd like to improve my communication skills").missed).toEqual([]);
  expect(compareSpeech('It is fine, I cannot go.', "It's fine I can't go").missed).toEqual([]);
});

test('swapped and extra words', () => {
  const r = compareSpeech('We must decide before Friday.', 'We must decide before Friday okay');
  expect(r).toMatchObject({ missed: [], extra: ['okay'] });
  const s = compareSpeech('The weather is very pleasant', 'The feather is very pleasant');
  expect(s).toMatchObject({ missed: ['weather'], extra: ['feather'] });
  expect(sentenceFeedback(s).detail).toContain('“feather”');
});

test('nothing or something unrelated stays kind', () => {
  const f = sentenceFeedback(compareSpeech(SENTENCE, 'banana'));
  expect(f).toMatchObject({ tone: 'gentle', title: 'Thanks for giving it a go!' });
});

test('talk feedback counts words, pace, fillers and daily words', () => {
  const talk = `${'I work with people every day and '.repeat(8)} basically you know I basically improve`;
  const f = talkFeedback(talk, 30, ['improve', 'polite']);
  expect(f).toMatchObject({ fillers: 3, used: ['improve'] });
  expect(f.pace).toBe(f.count * 2);
  expect(talkFeedback('Hello there', 6).tips[0]).toContain('add one “because”');
  expect(talkFeedback('I like it because it helps', 6).tips[0]).toContain('add an example');
});
