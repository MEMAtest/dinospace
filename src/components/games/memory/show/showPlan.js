import { dice, takeTurns } from '../../../../data/dice.js';
import { playerStorageKey } from '../../../../data/players.js';
// The memory show: a trick on the stage between two boards of cards. Pure: which trick, and what happens in it.
// cups: follow the friend under the cup. gone: who is not there any more? song: sing it after them. doors: who lives where?
export const TRICKS = Object.freeze(['cups', 'gone', 'song', 'doors']);
export const WHO = Object.freeze([
  'cat',
  'dog',
  'cow',
  'pig',
  'duck',
  'frog',
  'sheep',
  'bear',
  'fox',
  'hen',
  'mouse',
  'panda',
  'bunny',
]);
export const SINGERS = Object.freeze(['frog', 'cat', 'pig', 'bear', 'bunny']);
export const ROUNDS = 3;
export const TOP = 2;
export const trickOf = (n, luck = 0) => takeTurns(TRICKS, n + luck, 1)[0];

// ---- cups ------------------------------------------------------------------------------------------------------------
// `swaps`: which two places change. `hidden`: who stands at which place at first.
function cups({ little, level, roll }) {
  const many = little ? 3 : level ? 4 : 3,
    two = !little && level === 2,
    friends = roll.mix(WHO);
  return Array.from({ length: ROUNDS }, (_, r) => {
    const places = roll.mix(Array.from({ length: many }, (_, i) => i)),
      hidden = Array.from({ length: two ? 2 : 1 }, (_, i) => ({ id: friends[r * 2 + i], at: places[i] })),
      long = (little ? 1 : 3) + level + r;
    let here = hidden[0].at,
      before = '';
    const swaps = Array.from({ length: long }, (_, i) => {
      let a, b;
      do {
        // The first one always takes him along, so that he never just stays where he was.
        a = i ? roll.below(many) : here;
        b = roll.below(many);
      } while (a === b || [a, b].sort().join() === before);
      before = [a, b].sort().join();
      if (a === here) here = b;
      else if (b === here) here = a;
      return [a, b];
    });
    return { many, hidden, swaps, ask: hidden[0].id };
  });
}
// Where somebody stands after the swaps.
export const endOf = ({ swaps }, at) => swaps.reduce((here, [a, b]) => (here === a ? b : here === b ? a : here), at);

// ---- gone ------------------------------------------------------------------------------------------------------------
function gone({ little, level, roll }) {
  return Array.from({ length: ROUNDS }, (_, r) => {
    const friends = roll.mix(WHO),
      many = little ? Math.min(5, 3 + level + (r > 1 ? 1 : 0)) : Math.min(7, 4 + level + r),
      all = friends.slice(0, many),
      away = roll.one(all),
      // The others in the choice were never there: only his memory knows it.
      never = friends.slice(many, many + (little ? 1 + Math.min(1, level) : 2 + Math.min(1, level))),
      left = all.map((id) => (id === away ? null : id));
    return { all, gone: away, left: !little && level ? roll.mix(left) : left, choices: roll.mix([away, ...never]) };
  });
}

// ---- song ------------------------------------------------------------------------------------------------------------
// One song. In every round it is one note longer, so that he knows the beginning already.
const SONG = { little: [1, 2, 2], big: [3, 4, 5] };
function song({ little, level, roll }) {
  const first = SONG[little ? 'little' : 'big'][level],
    many = little ? 3 : level === 2 ? 5 : 4,
    notes = [];
  while (notes.length < first + ROUNDS - 1) {
    const n = roll.below(many);
    // Never three times the same, and in a short song never twice.
    if (n === notes.at(-1) && (little || n === notes.at(-2))) continue;
    notes.push(n);
  }
  return Array.from({ length: ROUNDS }, (_, r) => ({ many, notes: notes.slice(0, first + r) }));
}

// ---- doors -----------------------------------------------------------------------------------------------------------
const HOUSE = {
  little: [
    [
      [3, 1],
      [3, 1],
      [3, 2],
    ],
    [
      [3, 2],
      [4, 2],
      [4, 2],
    ],
    [
      [4, 2],
      [4, 3],
      [6, 2],
    ],
  ],
  big: [
    [
      [4, 2],
      [4, 3],
      [6, 3],
    ],
    [
      [6, 3],
      [6, 3],
      [6, 4],
    ],
    [
      [6, 4],
      [8, 3],
      [8, 4],
    ],
  ],
};
function doors({ little, level, roll }) {
  return HOUSE[little ? 'little' : 'big'][level].map(([many, asks]) => {
    const who = roll.mix(WHO).slice(0, many);
    return { who, asks: roll.mix(who).slice(0, asks) };
  });
}
const MAKE = { cups, gone, song, doors };
export const planTrick = (kind, { little, level, seed }) => ({
  kind,
  little,
  level,
  rounds: MAKE[kind]({ little, level, roll: dice(seed) }),
});

// ---- the save --------------------------------------------------------------------------------------------------------
// `n`: tricks done. `turn`: is it a trick or cards that comes now? `streak`: easy ones, or hard ones, in a row.
export const newShow = () => ({ n: 0, level: 0, streak: 0, turn: 'cards' });
const key = (id) => playerStorageKey(id, 'memory_show_v1'),
  box = () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export function readShow(id, storage = box()) {
  const clean = newShow();
  try {
    const v = JSON.parse(storage.getItem(key(id)));
    if (whole(v?.n, 0, 999999)) clean.n = v.n;
    if (whole(v?.level, 0, TOP)) clean.level = v.level;
    if (whole(v?.streak, -1, 1)) clean.streak = v.streak;
    if (v?.turn === 'trick') clean.turn = 'trick';
  } catch {
    /* nothing kept yet */
  }
  return clean;
}
export function saveShow(id, show, storage = box()) {
  try {
    storage.setItem(key(id), JSON.stringify(show));
    return true;
  } catch {
    return false;
  }
}
// A trick is done. Two easy ones in a row make the next ones harder, two hard ones easier.
export function trickDone(show, misses) {
  const easy = misses <= 1,
    hard = misses >= 5,
    streak = easy ? Math.max(0, show.streak) + 1 : hard ? Math.min(0, show.streak) - 1 : 0,
    step = streak >= 2 ? 1 : streak <= -2 ? -1 : 0;
  return {
    n: show.n + 1,
    level: Math.min(TOP, Math.max(0, show.level + step)),
    streak: step ? 0 : streak,
    turn: 'cards',
  };
}
