import { takeTurns } from '../../../data/dice.js';
import { mix, recipeFor, hexOf } from '../art/paintMixer.js';

// The paint shop: a white toy comes in and wishes for a colour. Two paints make it. Pure.
export const ROUND = 5; // toys in one round; the last one may have any colour
export const TOY_IDS = Object.freeze([
  ...['trex', 'sports', 'trike', 'bus', 'cat', 'stego', 'jeep', 'rocket', 'brachio', 'tractor'],
  ...['frog', 'para', 'tipper', 'ankylo', 'mini', 'fox', 'ptero', 'icecream', 'raptor', 'pig'],
]);
export const CARS = Object.freeze(['sports', 'bus', 'jeep', 'tractor', 'tipper', 'mini', 'icecream']);
const EASY = ['Orange', 'Green', 'Purple'],
  LIGHT = ['Pink', 'Light blue', 'Grey'],
  MORE = ['Light green', 'Lime', 'Turquoise', 'Lilac', 'Peach', 'Brown'],
  HARD = ['Dark red', 'Dark blue', 'Dark green', 'Gold', 'Berry', 'Violet'];
// What each of the two is asked for, one step after another.
export const LEVELS = Object.freeze({
  little: [EASY, [...EASY, 'Pink'], [...EASY, ...LIGHT]],
  big: [
    [...EASY, 'Pink'],
    [...EASY, ...LIGHT],
    [...LIGHT, ...MORE],
    [...MORE, ...HARD],
  ],
});
const FIRST = ['Red', 'Yellow', 'Blue'],
  ALL = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'White', 'Black'];
export const levelOf = (n, big) => Math.min(LEVELS[big ? 'big' : 'little'].length - 1, Math.floor(n / ROUND));

// The paints on the table: always the two that are needed, and some that are not.
function potsFor(wishes, want, big, level) {
  const needed = new Set(wishes.flatMap((name) => recipeFor(name)));
  if (!big && want) {
    // For the smallest: the two that are right, and one more.
    const mine = recipeFor(want),
      other = [...FIRST, 'White'].filter((name) => !mine.includes(name))[level % 2];
    return ALL.filter((name) => mine.includes(name) || name === other);
  }
  return ALL.filter((name) => needed.has(name) || FIRST.includes(name) || name === 'White');
}
// Toy number `n`. `luck`: where he stands in the line of toys.
export function jobOf(n, big, luck = 0) {
  const level = levelOf(n, big),
    wishes = LEVELS[big ? 'big' : 'little'][level],
    free = n % ROUND === ROUND - 1,
    want = free ? null : takeTurns(wishes, n + luck, 1)[0];
  return {
    n,
    toy: takeTurns(TOY_IDS, n + luck, 1)[0],
    free,
    want,
    hex: want && hexOf(want),
    pots: potsFor(wishes, want, big, level),
  };
}
export const made = (a, b) => mix(a, b);
// Is this what the toy wished for? Any colour will do in the last round, but white on a white toy is no colour at all.
export const fits = (job, name) => (job.free ? name !== 'White' : job.want === name);
// The paint he still needs, when `drops` are in the bowl. Null: with this paint it can never be right.
export function needed(job, drops) {
  if (job.free) return job.pots[drops.length * 2] ?? job.pots[0];
  const left = recipeFor(job.want);
  for (const name of drops) {
    if (!left.includes(name)) return null;
    left.splice(left.indexOf(name), 1);
  }
  return left[0];
}

// ---- what is kept -------------------------------------------------------------------------------------
const MOST = 8, // toys on the shelf
  key = (id) => `${id || 'askia'}_paint_shop_v1`,
  box = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  };
const isHex = (hex) => typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex);
export function mendShop(raw) {
  const n = Number.isInteger(raw?.n) && raw.n >= 0 && raw.n < 1e6 ? raw.n : 0,
    shelf = Array.isArray(raw?.shelf) ? raw.shelf : [];
  return {
    version: 1,
    n,
    shelf: shelf.filter((one) => Array.isArray(one) && TOY_IDS.includes(one[0]) && isHex(one[1])).slice(-MOST),
  };
}
export function readShop(id, storage = box()) {
  try {
    return mendShop(JSON.parse(storage?.getItem(key(id)) ?? 'null'));
  } catch {
    return mendShop(null);
  }
}
export function writeShop(id, shop, storage = box()) {
  try {
    storage.setItem(key(id), JSON.stringify(shop));
    return true;
  } catch {
    return false;
  }
}
export const withToy = (shop, toy, hex) => ({ ...shop, n: shop.n + 1, shelf: [...shop.shelf, [toy, hex]].slice(-MOST) });
