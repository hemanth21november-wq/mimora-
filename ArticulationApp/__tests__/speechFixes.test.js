import { SENTENCES, TOPICS } from '../src/data/content';
import { ROLE_PLAYS } from '../src/data/rolePlays';
import { WORDS } from '../src/data/words';
import { talkFeedback } from '../src/utils/speechFeedback';
import { findFixes } from '../src/utils/speechFixes';

const better = text => findFixes(text, 9).map(f => f.better);

test.each([
  ['I am agree with you', 'I agree with you'],
  ["I'm not agree with this", "I don't agree with this"],
  ["she don't like coffee", "She doesn't like coffee"],
  ['my job is far and he go to work daily', 'He goes to work daily'],
  ['every day he go to work', 'He goes to work'],
  ['she have two cats', 'She has two cats'],
  ['he study in Chennai', 'He studies in Chennai'],
  ['they was very happy', 'They were very happy'],
  ["I didn't went to school", "Didn't go to school"],
  ['I have went there before', 'I have gone there before'],
  ['Hello everyone myself Ravi I live here', 'Hello everyone my name is Ravi I live here'],
  ['I work here since 5 years', 'For 5 years'],
  ['I am having two brothers', 'I have two brothers'],
  ['we discussed about the plan', 'Discussed the plan'],
  ['please explain me the rule', 'Explain to me the rule'],
  ['I like to listen music at night', 'Listen to music at night'],
  ['then I went to home', 'Went home'],
  ['we reached to the station', 'Reached the station'],
  ['I can able to do it', 'Can do it'],
  ['I did a mistake yesterday', 'Made a mistake yesterday'],
  ['this one is more better', 'Better'],
  ['one of my best friend is here', 'One of my best friends is here'],
  ['he gave me many informations', 'Information'],
  ['many peoples think so', 'Many people think so'],
  ['I am very good in cricket', 'I am very good at cricket'],
  ['I cannot cope up with stress', 'Cope with stress'],
  ['he is married with my cousin', 'Married to my cousin'],
  ['according to me it is good', 'In my opinion it is good'],
  ['the food was too much tasty', 'Very tasty'],
  ['I will return back tomorrow', 'Return tomorrow'],
  ['the movie was very very good', 'Excellent'],
])('%s', (said, expected) => {
  expect(better(said)).toEqual(expected ? [expected] : []);
});

test('good English is left alone', () => {
  const fine = [
    ...WORDS.map(w => w.example),
    ...SENTENCES.map(s => s.text ?? s),
    ...TOPICS.flatMap(t => [t.title, ...t.points]),
    ...ROLE_PLAYS.flatMap(r => [r.closing, ...r.turns.flatMap(t => [t.line, ...t.replies.map(x => x.text)])]).filter(x => !x.startsWith('Myself Ravi')), // A weak reply on purpose.
    'Does he go to work by bus?', 'Can she speak Tamil?', 'What did he say to you?', "Why doesn't she like it?", 'I suggest he go now.',
    'You and he work well together.', 'My sister and he go to the same school.', 'I like tea and he likes coffee.', 'I have lived here since 2020.', 'We met ten years ago, and since two years ago we work together.',
    'I am having a great time.', 'I am having lunch.', 'I hurt myself playing cricket.', 'I did it myself and I am proud.', 'Myself and my friend came.',
    'He is married with two children.', 'It sounds good in English.', 'According to my doctor I am well.', 'He says he does not mind.', 'Did he have lunch?',
    'I have come home.', 'We had dinner and they had tea.', "I didn't have time.", 'He helps me and she knows it.', 'I made a mistake.', 'She listens to music.',
    "One of my friend's cousins came.", 'There were too much noise and people.', 'He came back home.', 'I went to the home of my uncle.', 'What she wants is rest.',
    'I watched him go and saw her play.', 'I would rather he stay here.', 'It is important that she have rest.', 'They are agreeable people.',
  ];
  expect(fine.length).toBeGreaterThan(300);
  expect(fine.every(x => typeof x === 'string')).toBe(true);
  expect(fine.flatMap(x => findFixes(x, 9).map(f => `${x} -> ${f.better}`))).toEqual([]);
});

test('at most two corrections, never about the same words, and never across sentences', () => {
  const f = findFixes("I am agree. He go to work. She don't like it. They was late.");
  expect(f).toHaveLength(2);
  expect(f[0].better).toBe('I agree');
  expect(new Set(f.map(x => x.id)).size).toBe(2);
  expect(findFixes('')).toEqual([]);
});

test('a talk gets one true strength, and overused words are noticed', () => {
  expect(talkFeedback('I like tea because it is warm', 10).good).toContain('because');
  expect(talkFeedback('I improve daily', 10, ['improve']).good).toContain('“improve”');
  expect(talkFeedback('hello there', 10).good).toBeUndefined();
  const f = talkFeedback('good food and good people and good weather and good music make a good day for my family here', 10);
  expect(f.tips.join(' ')).toContain('You said “good” often');
});
