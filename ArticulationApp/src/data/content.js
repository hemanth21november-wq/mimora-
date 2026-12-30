export const REASONS = [
  { id: 'interview', label: 'Do well in interviews' },
  { id: 'work', label: 'Speak up at work' },
  { id: 'study', label: 'Study in English' },
  { id: 'daily', label: 'Handle daily conversations' },
  { id: 'confidence', label: 'Feel more confident' },
];

export const LEVELS = [
  { id: 1, label: 'Beginner', detail: 'I know simple words and short sentences' },
  { id: 2, label: 'Intermediate', detail: 'I can hold a conversation with some effort' },
  { id: 3, label: 'Advanced', detail: 'I speak well and want to sound polished' },
];

/** Practice time sets the daily word target. */
export const TIMES = [
  { id: 5, label: '5 minutes', detail: 'About 5 words a day', target: 5 },
  { id: 10, label: '10 minutes', detail: 'About 10 words a day', target: 10 },
  { id: 15, label: '15 minutes', detail: '10 words and a quiz', target: 10 },
  { id: 20, label: '20 minutes or more', detail: '10 words, a quiz and speaking', target: 10 },
];

export const TARGETS = [
  { id: 3, label: '3 words' },
  { id: 5, label: '5 words' },
  { id: 10, label: '10 words' },
];

export const PLACEMENT = [
  { word: 'quick', options: ['fast', 'heavy', 'quiet'], answer: 0 },
  { word: 'purchase', options: ['to throw', 'to buy', 'to repair'], answer: 1 },
  { word: 'postpone', options: ['to send by mail', 'to finish early', 'to delay'], answer: 2 },
  { word: 'thrive', options: ['to do very well', 'to argue', 'to travel far'], answer: 0 },
  { word: 'candid', options: ['sweet', 'open and honest', 'well hidden'], answer: 1 },
];

/** The speaking part of the level test. `pass` is a share of the words to read, or a number of words to say. */
export const SPEAKING_TEST = [
  { ask: 'Now your voice! Please read this out loud.', text: 'I like to drink tea with my family in the evening.', pass: 0.8 },
  { ask: 'Lovely. This one is a little longer.', text: 'Although the train was delayed, we managed to arrive before the meeting started.', pass: 0.8 },
  { ask: 'Last one! Tell me a little about yourself.', points: ['Your name and where you are from', 'What you do or study', 'Something you enjoy, and why'], pass: 20 },
];

export const SENTENCES = [
  { text: 'I would like to improve my communication skills.', tip: 'Link “like to” smoothly, and lean on “prove” in improve.' },
  { text: 'Could you please repeat the question?', tip: 'Let your voice rise a little at the end.' },
  { text: 'Thank you for giving me this opportunity.', tip: 'Put your tongue lightly between your teeth for “th” in thank.' },
  { text: 'We should discuss the schedule before Friday.', tip: 'Keep the final “s” sounds soft and short.' },
  { text: 'I have three years of experience in customer support.', tip: '“Three” starts with “thr”: tongue forward, then curl back.' },
  { text: 'She is responsible for planning the weekly meeting.', tip: 'Stress “spon” in responsible.' },
  { text: 'The weather is very pleasant this evening.', tip: 'Touch your top teeth to your lower lip for “v” in very.' },
  { text: 'Let me explain the main idea in simple words.', tip: 'Pause very slightly after “idea”.' },
  { text: 'I agree with your point, but I see one problem.', tip: 'Pause at the comma, then stress “one”.' },
  { text: 'My favourite part of the project was working with the team.', tip: 'Keep an even pace. There is no rush.' },
];

/** `kind` groups topics for interview practice and everyday conversation; every topic can be the day's topic. */
export const TOPICS = [
  { id: 'introduce', kind: 'conversation', title: 'Introduce yourself', points: ['Your name and where you are from', 'What you do or study', 'One thing you enjoy'] },
  { id: 'routine', kind: 'conversation', title: 'Talk about your daily routine', points: ['How your morning starts', 'The busiest part of your day', 'How you relax'] },
  { id: 'place', title: 'Describe your favourite place', points: ['Name the place', 'What you see and hear there', 'Why it matters to you'] },
  { id: 'career', kind: 'interview', title: 'Explain your career goals', points: ['Where you are now', 'Where you want to be', 'Your next step'] },
  { id: 'technology', title: 'Talk about technology', points: ['One tool you use every day', 'How it helps you', 'One thing you would change'] },
  { id: 'interview', kind: 'interview', title: 'Job interview practice', points: ['Your strongest skill', 'A short example that proves it', 'Why you want this job'] },
  { id: 'skill', title: 'A skill everyone should learn', points: ['Name the skill', 'Give one reason it matters', 'Share a short example'] },
  { id: 'person', title: 'A person who changed your thinking', points: ['Say who they are', 'Describe one moment', 'Explain what changed'] },
  { id: 'home', title: 'Is working from home better?', points: ['State your opinion', 'Give one point for each side', 'Finish with your choice'] },
  { id: 'visitor', title: 'A place you would show a visitor', points: ['Name the place', 'Describe what they would see', 'Say why it is special'] },
  { id: 'strength', kind: 'interview', title: 'Your main strength', points: ['Name one strength', 'Say when you used it', 'What happened because of it'] },
  { id: 'challenge', kind: 'interview', title: 'A challenge you solved', points: ['What the problem was', 'What you did', 'What you learned'] },
  { id: 'whyyou', kind: 'interview', title: 'Why should we choose you?', points: ['What the job needs', 'How you fit it', 'What you would bring first'] },
  { id: 'weekend', kind: 'conversation', title: 'Chat about your weekend', points: ['What you did', 'Who you were with', 'Ask a question back'] },
  { id: 'food', kind: 'conversation', title: 'Recommend a place to eat', points: ['Where it is', 'What to order', 'Why you like it'] },
  { id: 'directions', kind: 'conversation', title: 'Give directions to your home', points: ['Where to start', 'Two or three turns', 'How to spot the building'] },
];
