/**
 * Finds common spoken-English mistakes without AI. The text comes from speech recognition, which
 * can mishear, so a rule belongs here only if it is almost never right to say it that way.
 */
const S_FORMS = { go: 'goes', do: 'does', have: 'has', study: 'studies', try: 'tries', teach: 'teaches', watch: 'watches', wash: 'washes' };
const PLAIN = 'want|like|need|work|live|know|think|make|take|come|give|play|help|say|speak|love|look|feel|eat|sleep|drive|cook|start|stay';
const PAST = {
  went: 'go', came: 'come', saw: 'see', told: 'tell', got: 'get', gave: 'give', took: 'take', knew: 'know', bought: 'buy', ate: 'eat',
  made: 'make', had: 'have', said: 'say', spoke: 'speak', wrote: 'write', thought: 'think', found: 'find', felt: 'feel', did: 'do',
};
const DONE = { went: 'gone', came: 'come', saw: 'seen', did: 'done', ate: 'eaten', wrote: 'written', spoke: 'spoken', gave: 'given', took: 'taken', knew: 'known' };
const STRONG = {
  good: 'excellent', bad: 'terrible', big: 'huge', small: 'tiny', happy: 'delighted', tired: 'exhausted', important: 'essential',
  hot: 'boiling', cold: 'freezing', difficult: 'extremely hard', beautiful: 'gorgeous', interesting: 'fascinating', hungry: 'starving', nice: 'lovely',
};
const PLURAL = { friend: 'friends', teacher: 'teachers', brother: 'brothers', sister: 'sisters', cousin: 'cousins', student: 'students', colleague: 'colleagues', reason: 'reasons', problem: 'problems', hobby: 'hobbies' };
const UNCOUNTED = { informations: 'information', advices: 'advice', equipments: 'equipment', furnitures: 'furniture', homeworks: 'homework', knowledges: 'knowledge', luggages: 'luggage' };
const MAKE = { do: 'make', does: 'makes', did: 'made', doing: 'making', done: 'made' };
const any = map => Object.keys(map).join('|');
const low = s => s.toLowerCase();

// After these words the plain verb is right: "does she like", "can he play", "I suggest he go", "you and he go".
const BEFORE_HE = "(?<!\\b(?:do|does|did|can|could|will|would|shall|should|may|might|must|let|or|than|rather|(?:you|I|me|he|she|they|brother|sister|friend|wife|husband|mother|father) and|suggest|recommend|insist|demand|that|don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't) )";

/** In order of how much they help a learner. `to` gets the match and its groups. */
const RULES = [
  { id: 'agree', find: /\b(I am|I'm|we are|we're|they are|they're) (not )?agree\b/, to: (_, who, no) => `${who.split(/ |'/)[0]} ${no ? "don't " : ''}agree`, why: '“Agree” is already an action, so it needs no “am” or “are”.' },
  { id: 'dont', find: new RegExp(`${BEFORE_HE}\\b(he|she) (?:don't|do not)\\b`), to: (_, who) => `${who} doesn't`, why: 'With “he” or “she”, use “doesn\'t”.' },
  { id: 's', find: new RegExp(`${BEFORE_HE}\\b(he|she) (${PLAIN}|go|have|study|try|teach|watch|wash)\\b(?!')`), to: (_, who, verb) => `${who} ${S_FORMS[low(verb)] ?? `${low(verb)}s`}`, why: 'With “he” or “she”, the action word changes: “I go”, but “he goes”.' },
  { id: 'was', find: /\b(we|they) was\b/, to: (_, who) => `${who} were`, why: 'With “we” or “they”, use “were”.' },
  { id: 'did', find: new RegExp(`\\b(didn't|did not) (${any(PAST)})\\b`), to: (_, no, verb) => `${low(no)} ${PAST[low(verb)]}`, why: '“Did” already shows the past, so the next word stays simple.' },
  { id: 'have', find: new RegExp(`\\b(I have|I've|we have|we've|they have|they've|he has|she has) (${any(DONE)})\\b`), to: (_, who, verb) => `${who} ${DONE[low(verb)]}`, why: 'After “have” or “has”, this action word takes another form.' },
  { id: 'myself', find: /^((?:(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: everyone| all| friends)?,? )?)myself (?!and\b|or\b|as\b|i\b|included\b)(\w+)/, to: (_, hello, name) => `${hello}my name is ${name}`, why: '“My name is” or “I am” is the natural way to introduce yourself.' },
  { id: 'since', find: /\bsince ((?:last |past )?(?:\d+|two|three|four|five|six|seven|eight|nine|ten|many|several) (?:years|months|weeks|days|hours))\b(?! (?:ago|before|after|earlier))/, to: (_, time) => `for ${time}`, why: 'Use “for” with a length of time, and “since” with a starting point, like “since 2020”.' },
  { id: 'having', find: /\bI(?: am|'m) having ((?:a|one|two|three|four|\d) (?:\w+ )?(?:brothers?|sisters?|children|sons?|daughters?|cars?|bikes?|dogs?|cats?|houses?|degrees?|years?))\b/, to: (_, what) => `I have ${what}`, why: 'For things or family that you have, say “I have”.' },
  { id: 'discuss', find: /\b(discuss|discussed|discussing) about\b/, to: (_, verb) => low(verb), why: '“Discuss” already means “talk about”.' },
  { id: 'explain', find: /\b(explain|explained|explains) (me|us)\b/, to: (_, verb, who) => `${low(verb)} to ${low(who)}`, why: 'We explain something “to” a person.' },
  { id: 'listen', find: /\b(listen|listening|listened) (music|songs|the music|the radio|podcasts)\b/, to: (_, verb, what) => `${low(verb)} to ${low(what)}`, why: 'We listen “to” something.' },
  { id: 'home', find: /\b(go|going|went|come|coming|came) to home\b(?!')/, to: (_, verb) => `${low(verb)} home`, why: '“Home” needs no “to” after “go” or “come”.' },
  { id: 'reach', find: /\b(reach|reached|reaching) to (home|office|school|college|work|the)\b/, to: (_, verb, where) => `${low(verb)} ${low(where)}`, why: 'We reach a place, without “to”.' },
  { id: 'able', find: /\bcan able to\b/, to: () => 'can', why: '“Can” and “able to” mean the same thing, so choose one.' },
  { id: 'mistake', find: /\b(do|does|did|doing|done) ((?:a |many |some |more |this |the same )?mistakes?)\b/, to: (_, verb, what) => `${MAKE[low(verb)]} ${low(what)}`, why: 'We “make” mistakes.' },
  { id: 'better', find: /\bmore (better|easier|faster|bigger|smaller|cheaper|stronger|happier|worse|older|younger)\b/, to: (_, word) => low(word), why: 'The word already means “more”.' },
  { id: 'plural', find: new RegExp(`\\bone of (my|our|his|her|the) (best |good |close )?(${any(PLURAL)})\\b(?!')`), to: (_, whose, kind, who) => `one of ${low(whose)} ${low(kind ?? '')}${PLURAL[low(who)]}`, why: 'After “one of”, name the whole group: “one of my friends”.' },
  { id: 'uncounted', find: new RegExp(`\\b(${any(UNCOUNTED)})\\b`), to: (_, word) => UNCOUNTED[low(word)], why: 'This word has no plural in English.' },
  { id: 'peoples', find: /\b(many|some|all|most|other|those|these|few|lot of) peoples\b/, to: (_, how) => `${low(how)} people`, why: '“People” is already plural.' },
  { id: 'goodat', find: /\b((?:I am|I'm|he is|he's|she is|she's|we are|they are)(?: not)?(?: very| really)? good) in (english|maths|math|science|cricket|football|studies|cooking|speaking|sports|singing|dancing|drawing)\b/, to: (_, start, what) => `${start} at ${what}`, why: 'We are good “at” a skill or subject.' },
  { id: 'cope', find: /\b(cope|coping|coped) up with\b/, to: (_, verb) => `${low(verb)} with`, why: 'The phrase is “cope with”, without “up”.' },
  { id: 'married', find: /\bmarried with (him|her|my)\b/, to: (_, who) => `married to ${low(who)}`, why: 'We are married “to” someone.' },
  { id: 'accordingto', find: /\baccording to me\b/, to: () => 'in my opinion', why: 'Use “according to” for other people, and “in my opinion” for yourself.' },
  { id: 'toomuch', find: /\btoo much (good|nice|beautiful|happy|interesting|tasty|friendly|helpful)\b/, to: (_, word) => `very ${low(word)}`, why: '“Too much” sounds like a problem. “Very” is what you mean here.' },
  { id: 'back', find: /\b(return|returned|revert|reverted) back\b/, to: (_, verb) => low(verb), why: '“Return” already means “go back” or “give back”.' },
  { id: 'veryvery', find: new RegExp(`\\bvery very (${any(STRONG)})\\b`), to: (_, word) => STRONG[low(word)], why: 'One strong word sounds better than “very very”.' },
];

const capital = s => s[0].toUpperCase() + s.slice(1);
const tidy = s => capital(s.trim().replace(/\bi\b/g, 'I').replace(/ +/g, ' '));

/** Up to `most` phrases with a better way to say each, and why. */
export function findFixes(transcript, most = 2) {
  const text = transcript.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const fixes = [];
  const taken = [];
  for (const { id, find, to, why } of RULES) {
    const m = new RegExp(find.source, 'i').exec(text);
    const end = m ? m.index + m[0].length : 0;
    if (!m || taken.some(([a, b]) => m.index < b && end > a)) {
      continue;
    }
    // A few following words make the phrase recognisable, but never past the end of a sentence.
    const after = /^(?: [\w']+){0,3}/.exec(text.slice(end))[0];
    taken.push([m.index, end + after.length]);
    fixes.push({ id, said: tidy(m[0] + after), better: tidy(to(...m) + after), why });
    if (fixes.length === most) {
      break;
    }
  }
  return fixes;
}
