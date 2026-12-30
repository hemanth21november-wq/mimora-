import React from 'react';
import { Linking } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import { Dictionary } from '../src/screens/vocabulary/Dictionary';
import { isWord, readEntry } from '../src/utils/dictionary';

jest.useFakeTimers();
const mockGet = jest.fn();
jest.mock('axios', () => ({ __esModule: true, default: { create: () => ({ get: (...a) => mockGet(...a) }) } }));

const sense = (definition, more = {}) => ({ definition, tags: [], examples: [], synonyms: [], antonyms: [], ...more });
const reply = (word, ...entries) => ({
  word,
  entries: entries.map(([partOfSpeech, ...senses]) => ({ partOfSpeech, pronunciations: [{ type: 'ipa', text: `/${word}-ipa/`, tags: ['US'] }], senses })),
  source: { url: `https://en.wiktionary.org/wiki/${word}` },
});
const CHILD = reply('child', ['noun', sense('(countable) A young person.', { examples: ['The child ran.'], synonyms: ['kid'], antonyms: ['adult'] })]);
const WORDS = {
  child: CHILD,
  children: reply('children', ['noun', sense('plural of child', { tags: ['form of', 'plural'] })]),
  Monday: reply('Monday', ['noun', sense('The first day of the working week.')]),
};
const serve = () => mockGet.mockImplementation(async path => ({ data: WORDS[decodeURIComponent(path)] ?? { word: path, entries: [] } }));

let app;
const navigation = { goBack: jest.fn(), navigate: jest.fn(), push: jest.fn() };
const open = async word => {
  await act(async () => {
    app = Renderer.create(<Dictionary route={{ params: { word } }} navigation={navigation} />);
  });
};
const text = () => JSON.stringify(app.toJSON());
const press = label => act(async () => app.root.findAll(n => n.props.label === label && n.props.onPress)[0].props.onPress());
beforeEach(() => {
  jest.clearAllMocks();
  serve();
});
afterEach(async () => act(async () => app?.unmount()));

test('shows the meaning, example and related words, says where they are from, and practises the word', async () => {
  await open('Child ');
  ['A young person.', 'The child ran.', 'kid', 'adult', 'child-ipa', 'Wiktionary', 'CC BY-SA 4.0'].forEach(x => expect(text()).toContain(x));
  expect(text()).not.toContain('countable');
  await press('Practise saying it');
  expect(navigation.navigate).toHaveBeenCalledWith('Articulation', { text: 'child' });
  const link = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  await press('See the full entry');
  expect(link).toHaveBeenCalledWith('https://en.wiktionary.org/wiki/child');
});

test('another form shows the main meaning, and names are found with a capital', async () => {
  await open('children');
  expect(text()).toContain('plural of child');
  expect(text()).toContain('A young person.');
  await open('monday');
  expect(text()).toContain('working week');
});

test('an unknown word and no internet are explained differently, and trying again works', async () => {
  await open('zzqx');
  expect(text()).toContain("couldn't find");
  mockGet.mockRejectedValue(new Error('Network Error'));
  await open('tablet');
  expect(text()).toContain('needs the internet');
  WORDS.tablet = reply('tablet', ['noun', sense('A flat computer.')]);
  serve();
  await press('Try again');
  expect(text()).toContain('A flat computer.');
});

test('rude, old and odd entries are left out, and unexpected answers are safe', () => {
  const e = readEntry(reply('x', ['noun', sense('Bad.', { tags: ['vulgar'] }), sense('Old.', { tags: ['obsolete'] }), sense('Good.')], ['verb', sense('Slur.', { tags: ['offensive'] })]));
  expect(e.kinds).toEqual([expect.objectContaining({ pos: 'noun', meanings: [expect.objectContaining({ meaning: 'Good.' })] })]);
  [undefined, {}, { entries: 'no' }, { entries: [{}, null] }, reply('x', ['noun', sense('Slur.', { tags: ['slur'] })])].forEach(x => expect(readEntry(x)).toBeUndefined());
  expect(readEntry({ ...CHILD, source: { url: 'http://other.example/' } }).url).toBe('https://en.wiktionary.org/');
  expect(['ice cream', "don't", 'café', 'well-known'].every(isWord)).toBe(true);
  expect(['', '  ', '../x', 'a?b=c', '123', 'a'.repeat(50)].some(isWord)).toBe(false);
});
