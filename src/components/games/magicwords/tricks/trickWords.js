// Everything the word tricks say. Every line is recorded.
import { CARD, PAINTS, RHYMES, SHORT, SIZES, STARTS, changed, phrase } from './trickPlan.js';

const THE = new Set(['sun', 'moon']),
  a = (id) => (THE.has(id) ? `the ${id}` : `${/^[aeiou]/.test(id) ? 'an' : 'a'} ${id}`),
  up = (text) => text[0].toUpperCase() + text.slice(1);
export const turnInto = (from, to) => `Turn the ${from} into ${a(to)}!`;
export const nowItIs = (id) => `Ta-da! It’s ${a(id)}!`;
export const rhymeWith = (id) => `Feed me something that rhymes with ${id}!`;
export const startLike = (id) => `Feed me something that starts like ${id}!`;
export const yum = (id) => `Yum! The ${id}!`;
export const yuck = (id) => `Yuck! Not the ${id}!`;
export const called = (one) => `${up(phrase(one))}!`;
export const TRICK_SAY = Object.freeze({
  swapFind: 'Which letter has to change?',
  swapStay: 'That letter can stay! Try another one.',
  swapPick: 'Which letter goes there now?',
  swapNo: 'Not that letter! Try another one.',
  hop: 'Hop over the water, letter by letter!',
  hopNo: 'Splash! Not that one.',
  feed: 'I am a hungry monster!',
  more: 'One more! I am still hungry!',
  read: 'Read the card. Can you find it?',
  listen: 'Listen! Can you find it?',
  cardNo: 'Not that one. Look again!',
  done: 'You are a word wizard!',
});
export const TRICK_PIC = Object.freeze({ swap: '🪄', hop: '🐸', feed: '👾', card: '💌' });
const pairs = (list) => list.flatMap((from) => list.filter((to) => changed(from, to) >= 0).map((to) => turnInto(from, to)));
export const TRICK_LINES = Object.freeze([
  ...new Set([
    ...Object.values(TRICK_SAY),
    ...pairs(SHORT),
    ...SHORT.map(nowItIs),
    ...RHYMES.flat().map(rhymeWith),
    ...STARTS.flat().map(startLike),
    ...[...RHYMES, ...STARTS].flat().flatMap((id) => [yum(id), yuck(id)]),
    ...CARD.flatMap((id) => PAINTS.flatMap((tint) => [null, ...SIZES].map((size) => called({ size, tint, id })))),
  ]),
]);
