// Funny Faces: who he can be, what a creature of his own is made of, and what the two games ask. Nothing here draws.
import { luckOf } from '../../../data/luck.js';

const animal = (id, top, nose, paint, extra, colour, food) => Object.freeze({ id, top, nose, paint, extra, colour, food });
export const ANIMALS = Object.freeze([
  animal('lion', 'lion', 'lion', 'lion', 'mane', 'gold', 'meat'),
  animal('bunny', 'bunny', 'bunny', 'bunny', 'none', 'snow', 'carrot'),
  animal('tiger', 'tiger', 'lion', 'tiger', 'none', 'orange', 'fish'),
  animal('dino', 'dino', 'dino', 'dino', 'none', 'green', 'leaf'),
  animal('elephant', 'elephant', 'elephant', 'elephant', 'none', 'grey', 'banana'),
  animal('panda', 'panda', 'panda', 'panda', 'none', 'snow', 'bamboo'),
  animal('dog', 'dog', 'dog', 'dog', 'none', 'brown', 'bone'),
  animal('fox', 'fox', 'fox', 'fox', 'none', 'red', 'berries'),
  animal('shark', 'shark', 'shark', 'shark', 'none', 'blue', 'fish'),
  animal('owl', 'owl', 'owl', 'owl', 'none', 'brown', 'worm'),
  animal('frog', 'frog', 'frog', 'frog', 'none', 'lime', 'fly'),
  animal('unicorn', 'unicorn', 'unicorn', 'unicorn', 'none', 'pink', 'apple'),
]);
// Without a prototype, so that a damaged save cannot name something that is not an animal.
export const ANIMAL = Object.freeze(Object.assign(Object.create(null), Object.fromEntries(ANIMALS.map((one) => [one.id, one]))));
const ids = ANIMALS.map(({ id }) => id);

// main, light and dark: all parts of a creature take their colours from here.
export const COLOURS = Object.freeze({
  gold: ['#f3ae3d', '#fff0cf', '#a4551c'],
  orange: ['#f98a2b', '#fff6e6', '#3b2a33'],
  red: ['#f0682c', '#fff7ee', '#54372f'],
  pink: ['#ff9fcb', '#fff2f9', '#b565e0'],
  green: ['#58bb52', '#e4f7a8', '#2d7d4c'],
  lime: ['#8bd43c', '#f4ffc9', '#3f8f2f'],
  blue: ['#5a94d8', '#f2f9ff', '#2c5592'],
  grey: ['#9aa9c0', '#ffc4d2', '#69778f'],
  brown: ['#b0713f', '#fbe5c6', '#6b3e23'],
  snow: ['#fbf8f4', '#ffb3c8', '#2f3140'],
});
export const PARTS = Object.freeze({
  top: Object.freeze([...ids]),
  nose: Object.freeze(['lion', 'bunny', 'panda', 'fox', 'dog', 'elephant', 'owl', 'frog', 'dino', 'unicorn', 'shark']),
  paint: Object.freeze([...ids]),
  extra: Object.freeze(['none', 'mane', 'crown', 'party', 'stars', 'flowers', 'bow', 'phones']),
  colour: Object.freeze(Object.keys(COLOURS)),
});
export const PART_IDS = Object.freeze(Object.keys(PARTS));
export const MINE = 6; // so many creatures of his own are kept

export const isMix = (mix) => Boolean(mix) && PART_IDS.every((part) => PARTS[part].includes(mix[part]));
const clean = (mix) => Object.fromEntries(PART_IDS.map((part) => [part, mix[part]]));
// `who` is the name of an animal or a creature of his own ('mine-2').
export const mixOf = (who, mine = []) =>
  ANIMAL[who] ? clean(ANIMAL[who]) : (mine[Number(who?.slice?.(5))] ?? clean(ANIMAL.lion));
export const foodOf = (mix) => ANIMAL[mix.nose]?.food ?? 'apple';
const pick = (list, random) => list[Math.floor(random() * list.length)];
// A surprise: never the creature that is there already, and never all from one animal.
export function surprise(now, random = Math.random) {
  for (let i = 0; i < 40; i += 1) {
    const mix = Object.fromEntries(PART_IDS.map((part) => [part, pick(PARTS[part], random)]));
    if (mix.top !== mix.paint && mix.top !== now?.top && mix.colour !== now?.colour) return mix;
  }
  return { top: 'bunny', nose: 'elephant', paint: 'tiger', extra: 'crown', colour: 'blue' };
}

// ---- what is kept --------------------------------------------------------------------------------------------
const keyOf = (player) => `${player}_faces_v1`,
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export const emptyFaces = () => ({ version: 1, who: ['lion', 'bunny'], mine: [], copy: 0, snack: 0 });
export function mendFaces(raw) {
  const save = emptyFaces();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return save;
  if (Array.isArray(raw.mine)) save.mine = raw.mine.filter(isMix).slice(0, MINE).map(clean);
  const known = (who) => Boolean(ANIMAL[who]) || save.mine.some((_, i) => who === `mine-${i}`);
  if (Array.isArray(raw.who)) save.who = save.who.map((was, i) => (known(raw.who[i]) ? raw.who[i] : was));
  for (const game of ['copy', 'snack']) if (whole(raw[game], 0, 1e6)) save[game] = raw[game];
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
// The newest one takes the place of the oldest when the shelf is full. Returns [save, his name].
export function keepMix(save, mix) {
  const at = save.mine.length < MINE ? save.mine.length : 0,
    mine = save.mine.length < MINE ? [...save.mine, clean(mix)] : [...save.mine.slice(1), clean(mix)],
    // Whoever was wearing one of them goes on wearing the same one.
    follow = (who) =>
      at || !who.startsWith('mine-') || save.mine.length < MINE
        ? who
        : who === 'mine-0'
          ? 'lion'
          : `mine-${Number(who.slice(5)) - 1}`;
  return [{ ...save, who: save.who.map(follow), mine }, `mine-${mine.length - 1}`];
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
// { kind, need, food, steps } - `steps` has for every bite what is right and what is there besides it.
export function planSnack({ mix, big = false, n = 0, luck = 0 } = {}) {
  const random = dice(3 + n * 11 + luck * 97),
    kind = big ? SNACKS[(n + luck) % SNACKS.length] : 'food',
    need = big ? 6 : 3 + (n % 3),
    food = foodOf(mix);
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
