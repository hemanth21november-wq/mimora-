import { findFixes } from './speechFixes';

/**
 * Compares words, not sounds. Speech recognition guesses what was meant, so these results
 * say nothing about phonemes, stress or accent, and the messages must not suggest they do.
 */
const SHORT = [
  [/\bcan't\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/n't\b/g, ' not'],
  [/\bi'm\b/g, 'i am'],
  [/'re\b/g, ' are'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
  [/\b(i|you|he|she|we|they)'d\b/g, '$1 would'],
  [/\b(he|she|it|that|there|what|who)'s\b/g, '$1 is'],
  [/\blet's\b/g, 'let us'],
];
const SPELLINGS = { favorite: 'favourite', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '10': 'ten' };

export const toWords = text => {
  let s = text.toLowerCase().replace(/[’‘]/g, "'");
  SHORT.forEach(([from, to]) => {
    s = s.replace(from, to);
  });
  return s
    .replace(/can not/g, 'cannot')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(x => SPELLINGS[x] ?? x);
};

/** Lines up the two word lists and returns the expected words, each marked as heard or not, plus extras. */
export function compareSpeech(expected, recognized) {
  const a = toWords(expected);
  const b = toWords(recognized);
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  const words = [];
  const extra = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      words.push({ word: a[i], heard: true });
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1])) {
      words.push({ word: a[i], heard: false });
      i += 1;
    } else {
      extra.push(b[j]);
      j += 1;
    }
  }
  const missed = words.filter(w => !w.heard).map(w => w.word);
  return { words, missed, extra, share: a.length ? (a.length - missed.length) / a.length : 0 };
}

const quote = list => {
  const q = list.map(w => `“${w}”`);
  return q.length < 2 ? q[0] : `${q.slice(0, -1).join(', ')} and ${q[q.length - 1]}`;
};

export function sentenceFeedback({ missed, extra, share }) {
  if (!missed.length && !extra.length) {
    return { tone: 'good', title: 'Every word came through!', detail: 'Lovely, clear speaking. Try it once more with feeling, or move on.' };
  }
  if (!missed.length) {
    return { tone: 'good', title: 'Every word came through!', detail: `I also heard ${quote(extra.slice(0, 3))}. That is fine in real conversation.` };
  }
  if (share >= 0.5) {
    const swapped = extra.length > 0;
    return {
      tone: 'gentle',
      title: 'Good attempt!',
      detail: swapped
        ? `I heard ${quote(extra.slice(0, 3))} around ${quote(missed.slice(0, 3))}. Try again, a little slower.`
        : `You missed the word${missed.length > 1 ? 's' : ''} ${quote(missed.slice(0, 3))}. Try again.`,
    };
  }
  return { tone: 'gentle', title: 'Thanks for giving it a go!', detail: 'I only caught part of that. Listen once, then say it in small pieces. Take your time.' };
}

const FILLERS = /\b(um+|uh+|er+|you know|basically|actually|i mean|kind of|sort of)\b/gi;

const TIRED = {
  good: 'helpful, enjoyable or excellent',
  nice: 'friendly, pleasant or lovely',
  bad: 'difficult, harmful or disappointing',
  things: 'the exact name, such as “tasks” or “ideas”',
  very: 'a stronger word, such as “excellent” for “very good”',
  like: '“enjoy”, “prefer” or “love”',
};
const LINKS = /\b(however|although|for example|for instance|so that|therefore|first of all|finally|but|then|after that)\b/i;

/** One true thing to be proud of, taken from what was said. */
function strength(transcript, words, said, used) {
  if (used.length) {
    return `You used ${quote(used)} from today's words. Wonderful!`;
  }
  if (/\bfor (example|instance)\b/i.test(transcript)) {
    return 'You gave an example. That makes your idea easy to picture.';
  }
  if (said.has('because')) {
    return 'You gave a reason with “because”. That makes your point stronger.';
  }
  const link = transcript.match(LINKS);
  if (link) {
    return `You joined your ideas with “${link[0].toLowerCase()}”. That helps listeners follow you.`;
  }
  return words.length >= 60 ? `You kept going for ${words.length} words. That takes real confidence.` : undefined;
}

/** Encouraging, countable observations about a free talk. */
export function talkFeedback(transcript, seconds, dailyWords = []) {
  const words = toWords(transcript);
  const said = new Set(words);
  const fillers = transcript.match(FILLERS)?.length ?? 0;
  const pace = seconds >= 5 ? Math.round((words.length / seconds) * 60) : 0;
  const used = dailyWords.filter(w => said.has(w));
  const tips = [];
  const tired = Object.keys(TIRED).find(t => words.filter(w => w === t).length >= 4);
  if (words.length < 20) {
    tips.push(
      said.has('because')
        ? 'You gave a reason with “because”. Lovely! Next time, add an example to say a little more.'
        : 'You made a start, and that is the hardest part. Next time, add one “because” to say a little more.',
    );
  } else if (pace > 170) {
    tips.push('You have plenty to say! A short pause between ideas will help listeners keep up.');
  } else if (pace && pace < 80) {
    tips.push('A calm pace is easy to follow. Joining two short ideas with “and” or “so” will help it flow.');
  } else {
    tips.push('Your pace was comfortable to follow.');
  }
  if (fillers >= 3) {
    tips.push('I noticed a few filler phrases. Try a silent pause instead; it sounds confident.');
  }
  if (tired) {
    tips.push(`You said “${tired}” often. For variety, try ${TIRED[tired]}.`);
  }
  return { count: words.length, pace, fillers, used, tips, good: strength(transcript, words, said, used), fixes: findFixes(transcript) };
}
