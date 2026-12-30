/**
 * The sounds of English, as listed in the CMU Pronouncing Dictionary, next to the symbols the speech model
 * writes for them. Each lists every way of saying it that listeners accept, including British, American and
 * Indian ones, so that an accent is never marked as a mistake. `mix` lists the sounds it is often swapped with.
 */
const SOUNDS = {
  P: { as: ['p', 'pʰ', 'ph'], hint: 'p in pen', mix: ['B', 'F'] },
  B: { as: ['b', 'bʰ'], hint: 'b in bag', mix: ['P', 'V'] },
  T: { as: ['t', 'tʰ', 'th', 'ʈ', 'ʈʰ', 't̪', 'ɾ', 'ʔ', 'd'], hint: 't in tea', mix: ['CH', 'TH', 'S'] },
  D: { as: ['d', 'dʰ', 'ɖ', 'ɖʰ', 'ɾ', 'ɽ', 't'], hint: 'd in day', mix: ['JH', 'Z', 'N'] },
  K: { as: ['k', 'kʰ', 'kh', 'q'], hint: 'k in key', mix: ['G', 'T', 'CH'] },
  G: { as: ['ɡ', 'ɡʰ', 'ɣ'], hint: 'g in go', mix: ['K', 'JH', 'D'] },
  CH: { as: ['tʃ', 'tɕ', 'tʃʰ', 'tɕh'], hint: 'ch in chair', mix: ['SH', 'S', 'JH', 'T'] },
  JH: { as: ['dʒ', 'dʑ', 'ɟ'], hint: 'j in job', mix: ['Z', 'CH', 'Y', 'G'] },
  F: { as: ['f', 'ɸ', 'pf'], hint: 'f in fan', mix: ['P', 'V', 'TH'] },
  V: { as: ['v', 'ʋ', 'β', 'w'], hint: 'v in very', mix: ['B', 'F'] },
  TH: { as: ['θ', 't̪', 'tʰ', 'th'], hint: 'th in think', mix: ['T', 'S', 'F', 'D'] },
  DH: { as: ['ð', 'd', 'ɖ', 'θ'], hint: 'th in this', mix: ['Z', 'V', 'L'] },
  S: { as: ['s', 's̪', 'z'], hint: 's in sun', mix: ['SH', 'TH', 'CH'] },
  Z: { as: ['z', 's'], hint: 'z in zoo', mix: ['JH', 'SH', 'D'] },
  SH: { as: ['ʃ', 'ɕ', 'ʂ'], hint: 'sh in she', mix: ['S', 'CH', 'ZH'] },
  ZH: { as: ['ʒ', 'ʑ', 'ʐ', 'dʒ', 'ʃ'], hint: 's in measure', mix: ['Z', 'S', 'Y'] },
  HH: { as: ['h', 'ɦ', 'x', 'ç', 'χ'], hint: 'h in hat', mix: [] },
  M: { as: ['m'], hint: 'm in man', mix: ['N', 'B'] },
  N: { as: ['n', 'n̩', 'ɲ', 'ɳ', 'ŋ'], hint: 'n in no', mix: ['M', 'L'] },
  NG: { as: ['ŋ', 'n'], hint: 'ng in sing', mix: ['M'] },
  L: { as: ['l', 'l̩', 'ɫ', 'ɭ', 'əl'], hint: 'l in leg', mix: ['R', 'N', 'W'] },
  R: { as: ['ɹ', 'r', 'ɾ', 'ɻ', 'ɽ', 'ɚ', 'ʁ', 'ɑːɹ', 'ɔːɹ', 'oːɹ', 'ɛɹ', 'ɪɹ', 'ʊɹ', 'aɪɚ'], hint: 'r in red', mix: ['L', 'W'] },
  W: { as: ['w', 'ʋ', 'v', 'β'], hint: 'w in we', mix: ['B', 'R'] },
  Y: { as: ['j', 'i', 'ju'], hint: 'y in yes', mix: ['JH', 'Z'] },
  IY: { as: ['iː', 'i', 'iːː', 'y', 'ᵻ', 'ɪɹ', 'iə'], hint: 'ee in see', mix: ['IH', 'EH', 'EY'] },
  IH: { as: ['ɪ', 'ᵻ', 'ɨ', 'i', 'ə', 'ɪɹ', 'iə', 'ɪː'], hint: 'i in sit', mix: ['EH', 'AY', 'IY'] },
  EH: { as: ['ɛ', 'e', 'ɛː', 'ɛɹ', 'eə', 'e̞'], hint: 'e in bed', mix: ['IY', 'AY', 'AE', 'IH'] },
  EY: { as: ['eɪ', 'eː', 'e', 'ɛɪ', 'ei5', 'ee', 'ɛː'], hint: 'ay in day', mix: ['AE', 'AY', 'IY', 'AH'] },
  AE: { as: ['æ', 'a', 'æː', 'aː', 'ɐ', 'ä'], hint: 'a in cat', mix: ['EH', 'EY', 'AA'] },
  AA: { as: ['ɑː', 'ɑ', 'ɒ', 'ɔ', 'ɔː', 'a', 'aː', 'ɑːɹ', 'o', 'ɐ'], hint: 'o in hot', mix: ['OW', 'AH', 'EH', 'UW'] },
  AO: { as: ['ɔː', 'ɔ', 'ɒ', 'ɑː', 'ɑ', 'ɔːɹ', 'oːɹ', 'oː', 'o', 'oʊ'], hint: 'aw in saw', mix: ['AW', 'UW', 'AH'] },
  AH: { as: ['ʌ', 'ə', 'ɐ', 'a', 'ɜ', 'ɑ', 'ᵻ', 'ɚ'], hint: 'u in cup', mix: ['UW', 'OW', 'EH', 'IY'] },
  UH: { as: ['ʊ', 'u', 'ʊɹ', 'ʊə', 'ɵ', 'ə', 'uː'], hint: 'oo in book', mix: ['AH', 'OW'] },
  UW: { as: ['uː', 'u', 'ʉ', 'yː', 'ju', 'ɯ', 'ʊ'], hint: 'oo in food', mix: ['OW', 'AH', 'AW'] },
  OW: { as: ['oʊ', 'oː', 'o', 'əʊ', 'ɔ', 'eʊ', 'oːɹ', 'o̞'], hint: 'o in go', mix: ['AW', 'AA', 'UW'] },
  AW: { as: ['aʊ', 'æ', 'au', 'ɑʊ'], hint: 'ow in now', mix: ['OW', 'AO', 'UW'] },
  AY: { as: ['aɪ', 'ai', 'aɪə', 'aɪɚ', 'ɑɪ'], hint: 'i in my', mix: ['IH', 'EY', 'IY'] },
  OY: { as: ['ɔɪ', 'oɪ', 'ɔø'], hint: 'oy in boy', mix: ['AY', 'OW'] },
  ER: { as: ['ɚ', 'ɜː', 'ɜ', 'ə', 'əː1', 'ɛɹ', 'ɹ', 'r', 'ɐ', 'œ', 'ɔːɹ'], hint: 'ir in bird', mix: ['AA', 'IY', 'EH'] },
};
/** An unstressed vowel is short and unclear in natural speech, so nearly any short vowel is accepted. */
const WEAK = ['ə', 'ɐ', 'ʌ', 'ᵻ', 'ɪ', 'ɨ', 'ɚ', 'i', 'ɛ', 'æ', 'e', 'a', 'ɜ', 'ʊ', 'o', 'ɔ'];
const VOWEL = /^[AEIOU]/;

/** One sound of a word: its name, whether it is a vowel, and its stress (0 none, 1 main, 2 lighter). */
const parse = code => {
  const name = code.replace(/\d/, '');
  return { name, vowel: VOWEL.test(name), stress: Number(code.match(/\d/)?.[0] ?? 0) };
};
const accepted = s => (s.vowel && s.stress === 0 ? [...new Set([...SOUNDS[s.name].as, ...WEAK])] : SOUNDS[s.name].as);

module.exports = { SOUNDS, accepted, parse };
