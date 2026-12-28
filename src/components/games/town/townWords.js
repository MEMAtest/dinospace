import { FOLK, KINDS, TOP } from './townPlan.js';
import { ADDS, MOST_HOMES, TAKES } from './jobs/jobPlan.js';

// Everything said on the building site. Short, spoken and true.
const COUNT = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];
const big = (text) => text[0].toUpperCase() + text.slice(1),
  floors = (n) => `${COUNT[n]} floor${n === 1 ? '' : 's'}`;
export const NUMBER = Object.freeze(COUNT.map((word) => `${big(word)}!`));
export const KIND_WORD = Object.freeze({
  bakery: 'A bakery',
  toys: 'A toy shop',
  school: 'A school',
  hotel: 'A hotel',
  music: 'A music hall',
  clinic: 'A clinic',
  library: 'A library',
  flats: 'Some flats',
});
export const ROOF_WORD = Object.freeze({
  point: 'A pointy roof',
  dome: 'A round dome',
  garden: 'A roof garden',
  rocket: 'A rocket roof',
  star: 'A star on top',
  castle: 'A castle roof',
});
export const FOLK_WORD = Object.freeze({
  fox: 'fox',
  dog: 'dog',
  hedgehog: 'hedgehog',
  penguin: 'penguin',
  monkey: 'monkey',
  cub: 'lion cub',
  squirrel: 'squirrel',
  parrot: 'parrot',
  sheep: 'sheep',
  elephant: 'baby elephant',
  jaguar: 'baby jaguar',
  frog: 'frog',
});
export const SAY = Object.freeze({
  hello: 'Welcome to your town! You are the crane driver.',
  go: 'Let’s build something new!',
  on: 'Let’s finish your building!',
  choose: 'What shall we build?',
  drag: 'Pick up a floor, and put it on top!',
  more: 'How many more do we need?',
  tooTall: 'Oh dear, it is too tall!',
  offAsk: 'How many shall we take off?',
  off: 'Lift them off the top!',
  up: 'How many floors up is that?',
  down: 'How many floors down is that?',
  ride: 'Press the arrow to move the lift.',
  door: 'Open the door!',
  here: 'Hooray, I am home!',
  night: 'It is getting dark.',
  dark: 'Tap the dark windows!',
  all: 'We need them all to be bright.',
  fives: 'There are five windows on each floor.',
  howMany: 'How many windows is that?',
  roof: 'Now choose a roof!',
  roofOn: 'Lift the roof onto the top!',
  right: 'That is right!',
  another: 'Have another look.',
  together: 'Let’s count them together.',
  done: 'Hooray! Your building is finished!',
  full: 'You have built a whole town! Here is a new place to build.',
  plot: 'You can build here soon.',
  look: 'Tap a building to go and see it.',
});
export const need = (n) => `We need ${floors(n)}.`;
export const have = (n) => `We have ${COUNT[n]}.`;
export const putOn = (n) => `Put on ${floors(n)}!`;
export const takeOff = (n) => `Take ${COUNT[n]} off the top!`;
export const liftAt = (n) => (n ? `The lift is on floor ${COUNT[n]}.` : 'The lift is at the bottom.');
export const lives = (who, n) => [`The ${FOLK_WORD[who]} wants to go home.`, `Home is on floor ${COUNT[n]}.`];
export const floorSaid = (n) => (n ? `This is floor ${COUNT[n]}.` : 'This is the bottom.');
export const bright = (n) => `${big(COUNT[n])} window${n === 1 ? ' is' : 's are'} bright.`;
export const lightUp = (n) => `Turn on ${COUNT[n]} lights!`;
export const rows = (n) => `Look at ${floors(n)}.`;
export const visit = (who, n) => [`The ${FOLK_WORD[who]} lives here.`, `It has ${floors(n)}.`];

// The jobs in between.
export const JOB_SAY = Object.freeze({
  pipes: 'Turn the pipes, so the water can run to the house!',
  pipesDone: 'The water is running! Well done!',
  homes: 'Take the animals home! Touch one to hear its floor.',
  homesYes: 'That is the right floor!',
  homesNo: 'Oh no, that is not its floor.',
  homesDone: 'Everybody is home! Well done!',
  wash: 'Oh dear, so much mud! Rub it all off!',
  washDone: 'So clean and shiny! Well done!',
  mirror: 'Make both sides the same, just like a mirror!',
  mirrorNo: 'Look at the other side.',
  mirrorDone: 'Both sides are the same! Well done!',
});
export const livesOn = (n) => `Home is on floor ${COUNT[n]}.`;
export const homeSum = ([a, op, b]) => `Home is on floor ${COUNT[a]} ${op === '+' ? 'add' : 'take away'} ${COUNT[b]}.`;

const to = (low, high, make) => Array.from({ length: high - low + 1 }, (_, i) => make(low + i));
export const TOWN_LINES = Object.freeze([
  ...new Set([
    ...Object.values(SAY),
    ...Object.values(JOB_SAY),
    ...to(1, MOST_HOMES, (n) => [
      ...ADDS.filter((b) => n - b >= 1).map((b) => homeSum([n - b, '+', b])),
      ...TAKES.filter((b) => n + b <= 10).map((b) => homeSum([n + b, '−', b])),
    ]).flat(),
    ...NUMBER.slice(1),
    ...KINDS.map((id) => `${KIND_WORD[id]}!`),
    ...Object.values(ROOF_WORD).map((word) => `${word}!`),
    ...to(2, TOP, need),
    ...to(1, TOP, have),
    ...to(2, 4, putOn),
    ...to(1, 5, takeOff),
    ...to(0, TOP, liftAt),
    ...FOLK.map((who) => lives(who, 1)[0]),
    ...to(1, TOP, (n) => lives('fox', n)[1]),
    ...to(0, TOP, floorSaid),
    ...to(1, 9, bright),
    ...to(1, 10, lightUp),
    ...to(2, 4, rows),
    ...FOLK.map((who) => visit(who, 1)[0]),
    ...to(1, TOP, (n) => visit('fox', n)[1]),
  ]),
]);
