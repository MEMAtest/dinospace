// Everything Dino Rescue says. Every line is recorded.
import { LIKE, MORE, PHRASES, SENTENCES, SPELL, phraseOf } from './rescueList.js';

export const DINO_NAME = Object.freeze({
  trike: 'Triceratops',
  babyrex: 'baby T-rex',
  stego: 'Stegosaurus',
  para: 'Parasaurolophus',
  ankylo: 'Ankylosaurus',
  raptor: 'Velociraptor',
  brachio: 'Brachiosaurus',
  pachy: 'Pachycephalosaurus',
  spino: 'Spinosaurus',
  ptero: 'Pteranodon',
  trex: 'T-rex',
});
const an = (id) => (/^[AEIOU]/.test(DINO_NAME[id]) ? 'an' : 'a');
export const trapped = (id) => `Oh no! ${an(id) === 'an' ? 'An' : 'A'} ${DINO_NAME[id]} is stuck in a cage! Let’s go and help!`;
export const isFree = (id) => `Hooray! The ${DINO_NAME[id]} is free!`;
// These two said nonsense when they were recorded on their own.
const HELLO = Object.freeze({ ptero: 'Look at me! ', spino: 'Look at me! ' });
export const camper = (id) => `${HELLO[id] ?? ''}I am ${an(id)} ${DINO_NAME[id]}!`;

// The same words as in Dino Park.
export const shadowOf = (id) => `Find the shadow of the ${DINO_NAME[id]}!`;

export const SAY = Object.freeze({
  hello: 'Welcome to Dino Rescue! Press the green arrow.',
  back: 'Somebody needs our help! Press the green arrow.',
  egg: 'Look! A dinosaur egg is stuck in a cage! Let’s go and get it!',
  drive: 'Hold your finger down to drive!',
  start: 'Which way? Find the one that starts with this sound.',
  track: 'Which way? Look for the same footprints.',
  read: 'Read the signs! Find this word.',
  river: 'Oh no, the bridge is broken! Build the word to mend it.',
  little: 'Oh no, the bridge is broken! Put each letter in its place.',
  splash: 'Splash! Try another one.',
  mended: 'You mended the bridge!',
  lockWord: 'Read the word. Then find the right key.',
  lockWords: 'Read it all. Then find the right key.',
  lockLetter: 'Find the key with this letter.',
  again: 'Not that one. Try again!',
  this: 'It is this one!',
  yes: 'Yes!',
  home: 'Let’s drive home!',
  hatch: 'The egg is hatching! It’s a baby!',
  done: 'You are a dinosaur hero! Everyone is safe at home.',
});
export const wordLine = (word) => `${word[0].toUpperCase()}${word.slice(1)}!`;
export const sameAs = (letter) => `Which one starts the same as ${LIKE[letter]}?`;
export const rhymes = (word) => `Which one rhymes with ${word}?`;
export const phraseLine = (id) => {
  const { text } = phraseOf(id);
  return `${text[0].toUpperCase()}${text.slice(1)}${text.endsWith('.') ? '' : '!'}`;
};
export const TELL = Object.freeze({
  ask: { word: 'Again', line: 'Tap this to hear it again.' },
  cards: { word: 'Choose', line: 'Tap the one that you think is right.' },
  planks: { word: 'Letters', line: 'Tap the letters to build the word, or drag them up to the bridge.' },
  go: { word: 'Go', line: 'Tap this to start driving.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const RESCUE_LINES = Object.freeze([
  ...new Set([
    ...Object.values(SAY),
    ...Object.keys(DINO_NAME).flatMap((id) => [trapped(id), isFree(id), camper(id), shadowOf(id)]),
    ...[...SPELL.map(({ word }) => word), ...Object.keys(MORE)].map(wordLine),
    ...Object.keys(LIKE).map(sameAs),
    ...SPELL.filter(({ rhyme }) => rhyme).map(({ word }) => rhymes(word)),
    ...[...PHRASES, ...SENTENCES].map(phraseLine),
    ...Object.values(TELL).map(({ line }) => line),
  ]),
]);
