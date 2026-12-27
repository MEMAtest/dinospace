import {
  COLOURS,
  ENDINGS,
  FEELINGS,
  HEROES,
  PLACES,
  SIZES,
  TROUBLES,
  VERBS,
  capital,
  endingOf,
  isName,
  named,
  textOf,
  wordOf,
} from './storyPlan.js';

export const SAY = Object.freeze({
  hello: 'Let’s make a film! You write it, and it comes alive!',
  action: 'Press the big full stop. Action!',
  own: 'Now write your very own part! Type any words you like.',
  premiere: 'Your film is ready! Press play to watch it!',
  end: 'The end! What a brilliant story!',
  shelf: 'Your film shelf is full. Throw one away first!',
  unfinished: 'You have not finished this story! Carry on, or tap again to start a new one.',
  sure: 'Throw this film away? Tap the bin again.',
});
export const ASK = Object.freeze({
  hero: 'Who is your story about?',
  colour: 'What colour?',
  size: 'Big, or tiny?',
  place: 'Where did they go?',
  verb: 'What could they do?',
  friend: 'Who did they meet?',
  feel: 'How did they feel?',
  trouble: 'Oh no! Who is coming?',
  ending: 'How does it end?',
});
export const spellLine = (id) => `Now write ${wordOf(id)}!`;
export const SLOT_WORD = Object.freeze({
  hero: 'Who',
  colour: 'Colour',
  size: 'Size',
  place: 'Place',
  verb: 'What it does',
  friend: 'Friend',
  feel: 'Feeling',
  trouble: 'Trouble',
  ending: 'Ending',
});
export const TELL = Object.freeze({
  words: { word: 'Story', line: 'This is your sentence. Tap a word to change it.' },
  tray: { word: 'Pictures', line: 'Tap a picture to put it in your story.' },
  keys: { word: 'Letters', line: 'Tap the letters to write the word.' },
  action: { word: 'Action!', line: 'The full stop ends your sentence, and starts the film!' },
  shelf: { word: 'My films', line: 'All the films you made are here.' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});

// ---- the storyteller. Each page is a few recorded pieces, joined while it plays ------
export function piecesOf(pageId, story) {
  const all = textOf(pageId, story),
    who = story.hero;
  if (pageId === 'who') return [`Once there was a ${story.size} ${story.colour}`, capital(wordOf(who))];
  if (pageId === 'title') return [`The ${story.size} ${story.colour}`, capital(wordOf(who))];
  if (pageId === 'where') return [`${capital(named(who))} went to the`, capital(story.place)];
  if (pageId === 'can') return [`${capital(named(who))} could`, capital(story.verb)];
  if (pageId === 'met')
    return [
      `Then ${named(who)} met`,
      capital(isName(story.friend) ? story.feel : `a ${story.feel}`),
      capital(wordOf(story.friend)),
    ];
  return [all];
}
export const wordsIn = (text) => text.split(/\s+/).filter(Boolean);
const PAIRS = SIZES.flatMap((size) => COLOURS.map((colour) => ({ size, colour })));
const lines = [
  ...PAIRS.map((one) => piecesOf('who', { ...one, hero: 'cat' })[0]),
  ...HEROES.map((id) => capital(wordOf(id))),
  ...PAIRS.map(({ size, colour }) => `The ${size} ${colour}`),
  ...HEROES.flatMap((hero) => [
    piecesOf('where', { hero, place: 'sea' })[0],
    piecesOf('can', { hero, verb: 'fly' })[0],
    piecesOf('met', { hero, friend: 'dog', feel: 'sad' })[0],
  ]),
  ...FEELINGS.map((feel) => `A ${feel}`),
  ...TROUBLES.map((trouble) => textOf('oh', { trouble })),
  ...ENDINGS.map((ending) => textOf('end', { ending })),
  // What he hears as he picks each word.
  ...[...SIZES, ...COLOURS, ...PLACES, ...VERBS, ...FEELINGS, ...TROUBLES].map(capital),
  ...ENDINGS.map((id) => `${capital(endingOf(id))}!`),
  ...HEROES.map(spellLine),
  ...[...PLACES, ...VERBS, ...TROUBLES].map(spellLine),
];
export const GUIDE_SAYS = Object.freeze([
  ...new Set([...Object.values(SAY), ...Object.values(ASK), ...Object.values(TELL).map(({ line }) => line)]),
]);
export const STORY_LINES = Object.freeze([...new Set([...GUIDE_SAYS, ...lines])]);
export const pickLine = (slot, id) => (slot === 'ending' ? `${capital(endingOf(id))}!` : capital(wordOf(id)));
