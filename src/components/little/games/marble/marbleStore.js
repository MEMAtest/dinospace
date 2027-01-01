import { KINDS, bare, kindsFor, part, sizeFor } from './board.js';
import { SKIN_IDS } from './marbleSkinList.js';
import { THEMES } from './walls.js';

// How the next wall is laid out. A wall from before there was luck has none, and stays as it was.
const LUCK = 900;
export const newLuck = (random = Math.random) => 1 + Math.floor(random() * LUCK);

export const MARBLES = [1, 3, 5];
const key = (id) => `${id || 'askia'}_marble_v1`;
const whole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

// `wall` is its number, `parts` is what stands on the wall he sees, `other` what stands on the one he does not see:
// `own` says whether he sees his own wall or the next puzzle. `start` is where the marble comes out on his own wall.
// `theme` is the place, when he has chosen one, `skin` his marble, and `won` waits for a new wall.
export const newRun = (big) => ({ version: 2, wall: 0, luck: 0, theme: null, parts: bare(sizeFor(big)), marbles: 1, won: false, skin: 'swirl', own: false, start: 2, other: bare(sizeFor(big, true)) });

// One damaged part means none of the picture can be trusted.
function readParts(list, big, own) {
  const size = sizeFor(big, own), can = kindsFor(big), parts = [...bare(size)];
  if (!Array.isArray(list) || list.length > parts.length) return null;
  for (const one of list) {
    if (!Array.isArray(one) || one.length !== 3 || !whole(one[0], parts.length - 1) || parts[one[0]] || !can.includes(KINDS[one[1]]) || ![1, -1].includes(one[2])) return null;
    parts[one[0]] = part(KINDS[one[1]], one[2]);
  }
  return Object.freeze(parts);
}

export function readRun(id, big, storage) {
  const fresh = newRun(big);
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    if (![1, 2].includes(v?.version) || !whole(v.wall, 999999)) return fresh;
    const same = { theme: THEMES.includes(v.theme) ? v.theme : null, marbles: big && MARBLES.includes(v.marbles) ? v.marbles : 1 };
    // The walls were made again since then: he keeps his place, and starts this wall with nothing on it.
    if (v.version === 1) return Array.isArray(v.parts) ? { ...fresh, ...same, wall: v.wall } : fresh;
    const own = v.own === true, parts = readParts(v.parts, big, own), other = readParts(v.other, big, !own);
    const luck = whole(v.luck, LUCK) ? v.luck : 0;
    if (!parts || !other) return { ...fresh, ...same, wall: v.wall, luck };
    return { version: 2, wall: v.wall, luck, ...same, parts, won: v.won === true, skin: SKIN_IDS.includes(v.skin) ? v.skin : 'swirl', own, start: whole(v.start, sizeFor(big, true).cols - 2) && v.start > 0 ? v.start : 2, other };
  } catch {
    return fresh;
  }
}

const flat = (parts) => parts.flatMap((one, cell) => (one ? [[cell, KINDS.indexOf(one.kind), one.dir]] : []));
export function writeRun(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify({ ...value, parts: flat(value.parts), other: flat(value.other) }));
    return true;
  } catch {
    return false;
  }
}
