import { COLOURS, NAMES, PARTS, SKY } from './campPlan.js';

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), // prettier-ignore
  TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const word = (n) =>
  n < 20 ? ONES[n] : n === 100 ? 'one hundred' : n % 10 ? `${TENS[Math.floor(n / 10)]}-${ONES[n % 10]}` : TENS[n / 10];
const upper = (text) => text[0].toUpperCase() + text.slice(1);
const ONE = { eyes: 'eye', legs: 'leg', horns: 'horn' };
export const needs = (n, part) => `He needs ${word(n)} ${n === 1 ? ONE[part] : part}!`;
export const aloudNumber = (n) => `${upper(word(n))}!`;
export const findNumber = (n) => `Find number ${word(n)}!`;
export const itIs = (id) => `Look, it is a ${id}!`;
export const whereIsName = (name) => `Where is ${upper(name)}?`;
export const asks = (one, by) =>
  by === 'name'
    ? whereIsName(one.name)
    : by === 'colour'
      ? `Who is ${one.colour}?`
      : by === 'eyes'
        ? `Who has ${word(one.eyes)} ${one.eyes === 1 ? 'eye' : 'eyes'}?`
        : `Who is the ${by}?`;

export const CAMP_SAY = Object.freeze({
  see: 'Look, somebody lives here! Let’s go and say hello.',
  make: 'Can you make an alien friend?',
  makeNext: 'Now his brother!',
  makeNo: 'Not that many. Count again!',
  makeDone: 'He is alive! He likes you!',
  dots: 'Can you join the stars?',
  dotsNext: 'Here is another one!',
  dotsDone: 'What lovely pictures in the sky!',
  light: 'Turn the mirrors! The light has to reach the crystal.',
  lightNext: 'Now this one!',
  lightDone: 'All the crystals are shining!',
  who: 'The aliens want to say hello.',
  whoDone: 'Now you know them all!',
});
export const CAMP_ASK = Object.freeze({ light: 'Touch a mirror to turn it.' });
// The numbers that may stand in the sky.
const SEEN = [...new Set([...Array.from({ length: 21 }, (_, i) => i + 1), ...[22, 24, 26, 28], ...Array.from({ length: 10 }, (_, i) => (i + 1) * 5), ...Array.from({ length: 10 }, (_, i) => (i + 1) * 10)])]; // prettier-ignore
export const CAMP_LINES = Object.freeze([
  ...new Set([
    ...Object.values(CAMP_SAY),
    ...Object.values(CAMP_ASK),
    ...PARTS.flatMap((part) => Array.from({ length: 10 }, (_, i) => needs(i + 1, part))),
    ...Array.from({ length: 10 }, (_, i) => aloudNumber(i + 1)),
    ...SEEN.map(findNumber),
    ...Object.keys(SKY).map(itIs),
    ...NAMES.flat(2).map(whereIsName),
    ...COLOURS.map((colour) => asks({ colour }, 'colour')),
    ...[1, 2, 3, 4].map((eyes) => asks({ eyes }, 'eyes')),
    asks({}, 'biggest'),
    asks({}, 'smallest'),
  ]),
]);
