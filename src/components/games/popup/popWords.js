// Everything the pop-up books say out loud.
import { TALES } from './popPlan.js';

export const COUNT = Object.freeze(['One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!']);
export const SAY = Object.freeze({
  mouse: 'You found Dot the mouse!',
  hello: 'Dot the mouse is hiding in this book. Can you find her?',
  end: 'The end!',
  all: 'You found every ending! What a brilliant reader!',
  peep: 'Not there! Try again.',
});
export const TELL = Object.freeze({
  words: { word: 'Story', line: 'These are the words of the story. Tap them to hear them again.' },
  next: { word: 'Next page', line: 'Tap the big arrow to turn the page.' },
  picks: { word: 'Choose', line: 'Tap a picture to choose what happens next.' },
  mice: { word: 'Dot', line: 'Dot the mouse hides in the book. Tap where you see her!' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const taleLines = (tale) => [
  `${tale.title}.`,
  ...Object.values(tale.pages).flatMap(({ words, job, then, ask, end }) => [
    ...words,
    ...(job ? [job.line] : []),
    ...(then ? [then] : []),
    ...(ask ?? []).map(({ word }) => word),
    ...(end ? [`${end}.`] : []),
  ]),
];
export const POP_LINES = Object.freeze([
  ...new Set([...Object.values(SAY), ...COUNT, ...Object.values(TELL).map(({ line }) => line), ...TALES.flatMap(taleLines)]),
]);
