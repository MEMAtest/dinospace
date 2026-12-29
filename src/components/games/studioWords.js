// Everything the Art Studio says. Colour names use clips that already exist.
import { COLOURING_PICTURES } from '../../data/colouringPictures.js';
import { WISHES } from './art/artWishes.js';
import { MIXED, PAINTS } from './art/paintMixer.js';

export const STUDIO_SAY = Object.freeze({
  hello: 'Pick a colour, then tap the picture!',
  clean: 'All clean! Undo brings it back.',
  stamp: 'Stamp, stamp!',
  wand: 'Tap the magic wand to wake it up!',
  alive: 'It’s alive! Tap your friend, or give them a toy!',
  yours: 'Hello! You made me!',
  empty: 'Draw something first, then wake it up!',
  wishes: 'Your friends have wishes! Tap one.',
  thanks: 'Thank you! It is just what I wished for!',
  mix: 'Tap two paints to mix them!',
  ball: 'Catch the ball!',
  food: 'Yum, yum!',
  dance: 'Let’s dance!',
  night: 'Time to sleep. Good night!',
  morning: 'Good morning!',
});
export const HELLO_LINE = STUDIO_SAY.hello;
export const CLEAN_LINE = STUDIO_SAY.clean;
export const STAMP_LINE = STUDIO_SAY.stamp;
const NAMES = Object.freeze({ trex: 'T-rex', stegosaurus: 'Stegosaurus', 'shape-garden': 'little house', hexagons: 'honeycomb', 'shape-mosaic': 'mosaic' });
export const nameLine = (id) => (id === 'blank' ? STUDIO_SAY.yours : `Hello! I am your ${NAMES[id] ?? COLOURING_PICTURES[id].label.toLowerCase()}!`);
export const MATERIAL_LINES = Object.freeze({
  smooth: 'Smooth!', fur: 'Furry!', scales: 'Scaly!', shiny: 'Shiny!', spots: 'Spotty!', grain: 'Wood!', metal: 'Metal!',
});
export { PAINTS };
export const SIZES = Object.freeze([
  { label: 'Small', brush: 7, eraser: 18 },
  { label: 'Medium', brush: 16, eraser: 34 },
  { label: 'Big', brush: 32, eraser: 60 },
]);
export const STUDIO_LINES = Object.freeze([
  ...Object.values(STUDIO_SAY),
  ...Object.values(MATERIAL_LINES),
  ...Object.keys(COLOURING_PICTURES).map(nameLine),
  ...[...WISHES.little, ...WISHES.big].map(({ say }) => say),
  ...[...MIXED.keys()].map((name) => `${name}!`),
]);
