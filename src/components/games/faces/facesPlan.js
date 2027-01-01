// Funny Faces: who he can be, and what the two games ask. Nothing here draws.
import { luckOf } from '../../../data/luck.js';

// `kind`: 'head' is a whole head over his own; with 'face' his own face looks out; 'silly' pulls his own face into a shape.
// `food` is what he eats at snack time, `call` the sound when he opens his mouth wide. They stand here as in the row that
// he pushes along: animals, characters and silly faces mixed, so that there is something of everything to see at once.
const one = (kind, id, food, call) => Object.freeze({ id, kind, food, call });
export const EVERYONE = Object.freeze([
  one('head', 'lion', 'meat', 'roar'),
  one('face', 'hero', 'apple', 'whoosh'),
  one('head', 'dino', 'meat', 'roar'),
  one('face', 'pirate', 'fish', 'boing'),
  one('silly', 'eyes', 'carrot', 'boing'),
  one('head', 'tiger', 'fish', 'roar'),
  one('face', 'astro', 'berries', 'sparkle'),
  one('head', 'unicorn', 'apple', 'neigh'),
  one('head', 'robot', 'banana', 'robot'),
  one('head', 'panda', 'bamboo', 'squeak'),
  one('face', 'knight', 'meat', 'chime'),
  one('silly', 'mouth', 'banana', 'boing'),
  one('head', 'shark', 'fish', 'roar'),
  one('face', 'wizard', 'berries', 'swirl'),
  one('head', 'dog', 'bone', 'woof'),
  one('face', 'king', 'apple', 'trumpet'),
  one('head', 'monster', 'worm', 'roar'),
  one('head', 'elephant', 'banana', 'trumpet'),
  one('silly', 'balloon', 'apple', 'boing'),
  one('face', 'pharaoh', 'banana', 'sparkle'),
  one('head', 'fox', 'berries', 'woof'),
  one('head', 'bunny', 'carrot', 'squeak'),
  one('head', 'owl', 'worm', 'hoot'),
  one('silly', 'tiny', 'berries', 'squeak'),
  one('head', 'frog', 'fly', 'croak'),
]);
// Without a prototype, so that a damaged save cannot name somebody who does not exist.
export const WHO = Object.freeze(Object.assign(Object.create(null), Object.fromEntries(EVERYONE.map((who) => [who.id, who]))));
// Without a camera there is no face to pull.
export const rowOf = (toy) => (toy ? EVERYONE.filter(({ kind }) => kind !== 'silly') : EVERYONE);
// A surprise: never who he is already, nor who his brother is.
export function surprise(taken = [], { toy = false, random = Math.random } = {}) {
  const free = rowOf(toy).filter(({ id }) => !taken.includes(id));
  return free[Math.floor(random() * free.length)].id;
}

// ---- what is kept --------------------------------------------------------------------------------------------
const keyOf = (player) => `${player}_faces_v1`,
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export const emptyFaces = () => ({ version: 1, who: ['lion', 'hero'], copy: 0, snack: 0 });
export function mendFaces(raw) {
  const save = emptyFaces();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return save;
  if (Array.isArray(raw.who)) save.who = save.who.map((was, i) => (WHO[raw.who[i]] ? raw.who[i] : was));
  for (const game of ['copy', 'snack']) if (whole(raw[game], 0, 1e6)) save[game] = raw[game];
  // The creatures of the first Funny Faces cannot be worn any more, but what he has made is not thrown away.
  if (Array.isArray(raw.mine) && raw.mine.length) save.mine = raw.mine.slice(0, 6);
  return save;
}
const box = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
export function readFaces(player, storage = box()) {
  try {
    return mendFaces(JSON.parse(storage.getItem(keyOf(player))));
  } catch {
    return emptyFaces();
  }
}
export function writeFaces(player, save, storage = box()) {
  try {
    storage.setItem(keyOf(player), JSON.stringify(save));
  } catch {
    // Then it lasts until the game is closed.
  }
}
// ---- dice that can be thrown again -----------------------------------------------------------------------------
export function dice(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (list, random) => list[Math.floor(random() * list.length)];
const shuffled = (list, random) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
};

// ---- "Do what I do" ----------------------------------------------------------------------------------------------
export const LOOKS = Object.freeze(['roar', 'smile', 'wow', 'sleep', 'left', 'right', 'lean']);
// The first is always the big roar, because it is the funniest. Left and right are for the older one.
export function planCopy({ big = false, n = 0, luck = 0 } = {}) {
  const random = dice(1 + n * 7 + luck * 131),
    rest = LOOKS.slice(1).filter((look) => big || (look !== 'left' && look !== 'right'));
  return ['roar', ...shuffled(rest, random).slice(0, big ? 4 : 3)];
}

// ---- "Snack time" ------------------------------------------------------------------------------------------------
export const FOODS = Object.freeze([
  'meat',
  'carrot',
  'fish',
  'leaf',
  'banana',
  'bamboo',
  'bone',
  'berries',
  'worm',
  'fly',
  'apple',
]);
export const SILLY = Object.freeze(['boot', 'sock']);
export const SNACKS = Object.freeze(['food', 'count', 'sum']);
const STEPS = Object.freeze([2, 5, 10, 1]);
const twoOf = (list, i) => {
  const first = list[i % list.length];
  return [
    first,
    list
      .slice((i % list.length) + 1)
      .concat(list)
      .find((one) => one !== first),
  ];
};
export const foodOf = (who) => WHO[who]?.food ?? 'apple';
// { kind, need, food, steps } - `steps` has for every bite what is right and what is there besides it.
export function planSnack({ who = 'lion', big = false, n = 0, luck = 0 } = {}) {
  const random = dice(3 + n * 11 + luck * 97),
    kind = big ? SNACKS[(n + luck) % SNACKS.length] : 'food',
    need = big ? 6 : 3 + (n % 3),
    food = foodOf(who);
  if (kind === 'food') {
    const others = shuffled([...FOODS.filter((id) => id !== food), ...SILLY, ...SILLY], random);
    return { kind, need, food, steps: Array.from({ length: need }, (_, i) => ({ good: food, others: twoOf(others, i) })) };
  }
  if (kind === 'count') {
    const step = STEPS[(Math.floor(n / 3) + luck) % STEPS.length],
      // Two numbers are always there to look at, so that he can see the steps.
      from = step === 1 ? 4 + Math.floor(random() * 12) : step;
    return {
      kind,
      need,
      food,
      step,
      steps: Array.from({ length: need }, (_, i) => {
        const good = from + step * (i + 1);
        return {
          good,
          ask: [good - step * 2, good - step],
          others: [good + step, good + (step === 1 ? 3 : 1)],
        };
      }),
    };
  }
  return {
    kind,
    need,
    food,
    steps: Array.from({ length: need }, () => {
      const a = 1 + Math.floor(random() * 9),
        b = 1 + Math.floor(random() * Math.min(9, 14 - a)),
        minus = random() < 0.35,
        good = minus ? a : a + b,
        near = shuffled(
          [good + 1, good + 2, good - 1, good - 2].filter((v) => v >= 0 && v !== good),
          random,
        );
      return { good, ask: minus ? [a + b, '−', b] : [a, '+', b], others: near.slice(0, 2) };
    }),
  };
}
// What falls next. There is never a long wait for the right one: at the latest every third is right.
export function nextDrop(step, sinceGood, random = Math.random) {
  const good = sinceGood >= 2 || random() < 0.46;
  return { good, what: good ? step.good : pick(step.others, random) };
}
export const luckOfFaces = (player) => luckOf(player, 'faces');
