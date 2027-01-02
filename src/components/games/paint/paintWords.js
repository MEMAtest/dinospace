// What is said in the paint shop. All of it was recorded before, for the Art Studio and the garage.
import { PAINTS } from '../art/paintMixer.js';
import { CARS, LEVELS } from './paintPlan.js';

const TWO = 'Tap two paints to mix them!';
export const askFor = (job) => (job.free ? ['Pick a colour!', TWO] : [`${job.want}!`, ...(job.n < 3 ? [TWO] : [])]);
export const STIR = 'Mix it all in the bowl!';
export const AGAIN = 'Try again.';
// Black was only ever recorded in a calm voice.
export const named = (name) => (name === 'Black' ? name : `${name}!`);
export const paintLine = (toy) => (CARS.includes(toy) ? 'Now paint the car! Rub it with your finger.' : null);
export const THANKS = 'Thank you! It is just what I wished for!';
export const THANKS_FREE = 'Thank you!';
export const PAINT_SHOP_LINES = Object.freeze([
  ...PAINTS.map(([, name]) => name),
  ...[...new Set(Object.values(LEVELS).flat(2))].map(named),
  'Pick a colour!',
  TWO,
  STIR,
  AGAIN,
  paintLine(CARS[0]),
  THANKS,
  THANKS_FREE,
]);
