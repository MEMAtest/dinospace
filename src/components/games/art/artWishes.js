// Little wishes: a friend asks for a painted picture. Pure, so every one can be tested.
import { oneSoon } from '../../../data/soon.js';
import { hexOf, MIXED } from './paintMixer.js';

// [who asks, picture, what is said, { paint: its parts }]
const SMALL = [
  ['bear', 'kite', 'Can you paint me a red kite?', { Red: ['upper', 'left', 'right'] }],
  ['cat', 'fish', 'I would love a yellow fish!', { Yellow: ['body'] }],
  ['dog', 'car', 'Please paint me a blue car!', { Blue: ['body'] }],
  ['frog', 'turtle', 'Can you make a green turtle?', { Green: ['flippers', 'head', 'shell', 'tiles'] }],
  [
    'robot',
    'colour-star',
    'I wish for a yellow star!',
    { Yellow: ['top', 'left', 'right', 'bottom-left', 'bottom-right', 'centre'] },
  ],
  ['mouse', 'whale', 'Please paint a big blue whale!', { Blue: ['body', 'tail'] }],
  ['fox', 'rocket', 'A red rocket with a yellow nose, please!', { Red: ['body'], Yellow: ['nose'] }],
  ['dragon', 'dragon', 'Paint a purple dragon, just like me!', { Purple: ['body', 'head', 'tail'] }],
  ['pig', 'truck', 'An orange truck with a blue cab, please!', { Orange: ['box'], Blue: ['cab'] }],
  [
    'bunny',
    'balloon',
    'Can you paint my balloon red and yellow?',
    { Red: ['left', 'middle', 'right'], Yellow: ['left-middle', 'right-middle'] },
  ],
  ['lion', 'unicorn', 'A unicorn with purple hair, please!', { Purple: ['mane', 'tail'] }],
  [
    'alien',
    'octopus',
    'Please make me an orange octopus!',
    { Orange: ['head', 'left-arm', 'right-arm', 'middle-arm', 'back-arms'] },
  ],
];
const BIG = [
  [
    'bunny',
    'butterfly',
    'Make both sides of my butterfly match!',
    { Orange: ['upper-left', 'upper-right'], Blue: ['lower-left', 'lower-right'], Yellow: ['spots-left', 'spots-right'] },
  ],
  ['pig', 'octopus', 'I wish for a pink octopus!', { Pink: ['head', 'left-arm', 'right-arm', 'middle-arm', 'back-arms'] }],
  ['mouse', 'elephant', 'Please paint a grey elephant with pink ears!', { Grey: ['body', 'head'], Pink: ['ear'] }],
  [
    'robot',
    'submarine',
    'A turquoise submarine with a yellow tower, please!',
    { Turquoise: ['body'], Yellow: ['tower', 'scope'], Red: ['fin'] },
  ],
  [
    'lion',
    'tiger',
    'Paint a tiger with a white tummy!',
    { Orange: ['coat', 'face', 'tail'], White: ['chest', 'muzzle'], Pink: ['nose'] },
  ],
  [
    'bear',
    'owl',
    'Can you make a brown owl with golden eyes?',
    { Brown: ['body', 'head', 'wings'], Cream: ['belly'], Gold: ['left-eye', 'right-eye'] },
  ],
  [
    'dinosaur',
    'stegosaurus',
    'Red, yellow, red, yellow! Finish the pattern on my back!',
    { Red: ['plate-one', 'plate-three', 'plate-five'], Yellow: ['plate-two', 'plate-four'], 'Light green': ['body', 'head'] },
  ],
  [
    'frog',
    'dragon',
    'A dark green dragon with a lime tummy, please!',
    { 'Dark green': ['body', 'head', 'tail'], Lime: ['belly'], Orange: ['spikes', 'wing'] },
  ],
  [
    'cat',
    'unicorn',
    'I wish for a unicorn with lilac hair!',
    { White: ['body'], Lilac: ['mane', 'tail'], Gold: ['horn', 'hooves'] },
  ],
  [
    'fox',
    'balloon',
    'Light, dark, light, dark! Make my balloon blue!',
    { 'Light blue': ['left', 'middle', 'right'], 'Dark blue': ['left-middle', 'right-middle'], Brown: ['basket'] },
  ],
  [
    'alien',
    'robot',
    'Build me a grey robot with red buttons!',
    { Grey: ['body', 'head', 'arms', 'legs'], Red: ['buttons', 'aerial'], 'Light blue': ['face'] },
  ],
  [
    'dragon',
    'fish',
    'Can you paint a rainbow fish?',
    {
      Red: ['tail'],
      Orange: ['stripe-one'],
      Yellow: ['body'],
      Green: ['stripe-two'],
      Blue: ['top-fin', 'low-fin'],
      Purple: ['side-fin'],
    },
  ],
];
const made = (list, size) =>
  Object.freeze(
    list.map(([who, picture, say, want], i) =>
      Object.freeze({
        id: `${size}-${i + 1}`,
        who,
        picture,
        say,
        want: Object.freeze(
          Object.fromEntries(Object.entries(want).flatMap(([name, parts]) => parts.map((part) => [part, hexOf(name)]))),
        ),
        mixes: Object.keys(want).filter((name) => MIXED.has(name)),
      }),
    ),
  );
export const WISHES = Object.freeze({ little: made(SMALL, 'small'), big: made(BIG, 'big') });
export const wishesFor = (little) => (little ? WISHES.little : WISHES.big);
export const wishOf = (id) => [...WISHES.little, ...WISHES.big].find((one) => one.id === id) ?? null;

// What is right already, and what is still to do.
export function wishState(wish, sheet) {
  const parts = Object.entries(wish.want),
    right = parts.filter(([part, hex]) => sheet.colours[part] === hex).map(([part]) => part),
    left = parts.filter(([part]) => !right.includes(part)).map(([part]) => part);
  return { right, left, all: parts.length, done: left.length === 0 };
}
export const nextWish = (list, done) => oneSoon(list.filter(({ id }) => !done.includes(id)), done.length, 4) ?? null;
