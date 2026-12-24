import { PATTERN_SHAPES } from '../../../data/patternAdventure.js';

// Every kind of wagon has its own note, so a pattern can be heard as well as
// seen. All of these are sounds the app already makes.
const NOTES = Object.fromEntries(Object.keys(PATTERN_SHAPES).map((token, i) => [token, `bell${[0, 4, 2, 1, 5, 7, 3][i]}`]));
export const noteFor = (value) => (typeof value === 'number' ? `bell${Math.min(7, value - 1)}` : NOTES[value] ?? 'tap');
export const MARCH_STEP_MS = 190;
export const marchTime = (count) => Math.min(3400, 900 + count * MARCH_STEP_MS);

// Play the wagons one after another. Returns a function that stops it.
export function playMarch(values, playSfx, onStep) {
  const timers = values.map((value, i) => setTimeout(() => { playSfx?.(noteFor(value)); onStep?.(i); }, i * MARCH_STEP_MS));
  return () => timers.forEach(clearTimeout);
}
