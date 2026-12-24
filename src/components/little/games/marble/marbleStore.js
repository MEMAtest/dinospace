import { KINDS, bare, kindsFor, part, sizeFor } from './board.js';
import { THEMES } from './walls.js';

export const MARBLES = [1, 3, 5];
const key = (id) => `${id || 'askia'}_marble_v1`;
const whole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

// `wall` is its number, `parts` is what has been built on it, `theme` is the
// place it is in when the child has chosen one, and `won` waits for a new wall.
export const newRun = (big) => ({ version: 1, wall: 0, theme: null, parts: bare(sizeFor(big)), marbles: 1, won: false });

export function readRun(id, big, storage) {
  const fresh = newRun(big);
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))), size = sizeFor(big), can = kindsFor(big);
    if (v?.version !== 1 || !whole(v.wall, 999999) || !Array.isArray(v.parts) || v.parts.length > size.cols * size.rows) return fresh;
    const parts = [...fresh.parts];
    for (const one of v.parts) {
      // One damaged part means none of the picture can be trusted.
      if (!Array.isArray(one) || one.length !== 3 || !whole(one[0], parts.length - 1) || parts[one[0]] || !can.includes(KINDS[one[1]]) || ![1, -1].includes(one[2])) return fresh;
      parts[one[0]] = part(KINDS[one[1]], one[2]);
    }
    return { version: 1, wall: v.wall, theme: THEMES.includes(v.theme) ? v.theme : null, parts: Object.freeze(parts), marbles: big && MARBLES.includes(v.marbles) ? v.marbles : 1, won: v.won === true };
  } catch {
    return fresh;
  }
}

export function writeRun(id, value, storage) {
  try {
    const parts = value.parts.flatMap((one, cell) => (one ? [[cell, KINDS.indexOf(one.kind), one.dir]] : []));
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify({ ...value, parts }));
    return true;
  } catch {
    return false;
  }
}
