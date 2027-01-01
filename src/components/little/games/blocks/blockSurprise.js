// A new thing to build every time: a house, a car, a rocket, a robot... never the same one twice.
// Each is made from a number, so the same number always gives the same build and nothing
// but its name has to be saved. Blocks come in the order they are built, from the ground up.
import { dice } from '../../../../data/dice.js';
import { PIECE } from './blockCatalog.js';

const BRIGHT = ['red', 'orange', 'yellow', 'lime', 'green', 'sky', 'blue', 'purple', 'pink'];

// The shared dice, with the few throws that are needed here.
function luckOf(seed) {
  const { next, one, mix } = dice(seed);
  return {
    one,
    upTo: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    colours: (n) => mix(BRIGHT).slice(0, n), // all different
  };
}
const b = (k, x, y, z, c = 'white', r = 0) => ({ k, x, y, z, c: PIECE[k].fixed ?? c, r });
const count = (n) => Array.from({ length: n }, (_, i) => i);
const FRIENDS = ['person', 'dog', 'cat', 'robot', 'dino', 'penguin'];

function house({ one, upTo, chance, colours }, big) {
  const [wall, top, trim] = colours(3);
  const wide = upTo(3, big ? 5 : 4),
    deep = big ? 2 : 1,
    door = upTo(1, wide - 2),
    front = deep - 1;
  const blocks = [];
  for (const y of [0, 1])
    for (const z of count(deep))
      for (const x of count(wide)) {
        if (z === front && x === door) {
          if (!y) blocks.push(b('door', x, 0, z, trim));
        } else blocks.push(b(y && (z === front || chance(0.4)) ? 'window' : 'block', x, y, z, y && z === front ? trim : wall));
      }
  const style = one(['gable', 'points', 'domes', 'flat']);
  for (const z of count(deep))
    for (const x of count(wide)) {
      const edge = x === 0 ? 0 : x === wide - 1 ? 2 : null;
      if (style === 'gable') blocks.push(edge === null ? b('block', x, 2, z, top) : b('roof', x, 2, z, top, edge));
      else if (style === 'flat') blocks.push(b(edge === null ? 'block' : 'round', x, 2, z, top));
      else blocks.push(b(style === 'points' ? 'spike' : 'dome', x, 2, z, top));
    }
  if (style === 'gable' || style === 'flat')
    blocks.push(b(one(['flag', 'lamp', 'spike', 'dome']), upTo(1, wide - 2), 3, 0, trim));
  blocks.push(b(one(['tree', 'pine', 'flower', 'bush']), wide + 1, 0, front, trim));
  blocks.push(b(one(FRIENDS), door, 0, front + 1 + Number(big), wall));
  return blocks;
}

function car({ one, upTo, chance, colours }, big) {
  const [body, cabin, load] = colours(3);
  const long = upTo(3, big ? 5 : 4),
    lanes = count(big ? 2 : 1),
    blocks = [];
  for (const z of lanes) blocks.push(b('wheel', 0, 0, z), b('wheel', long - 1, 0, z));
  for (const z of lanes) for (let x = 1; x < long - 1; x += 1) blocks.push(b('block', x, 0, z, body));
  for (const z of lanes) for (const x of count(long)) blocks.push(b('block', x, 1, z, body));
  const seat = upTo(1, long - 1);
  for (const z of lanes) blocks.push(b('window', seat, 2, z, cabin));
  for (const z of lanes) if (chance(0.7)) blocks.push(b(one(['block', 'dome', 'gift', 'round']), seat - 1, 2, z, load));
  if (long - 1 > seat) for (const z of lanes) blocks.push(b('lamp', long - 1, 2, z));
  blocks.push(b(one([...FRIENDS, 'flag', 'lamp']), seat, 3, 0, load));
  return blocks;
}

function rocket({ one, upTo, colours }, big) {
  const [body, fins, tip] = colours(3);
  const high = upTo(2, big ? 6 : 3),
    eye = upTo(1, high);
  const blocks = [
    b('jet', 1, 0, 1),
    b('roof', 0, 0, 1, fins, 0),
    b('roof', 2, 0, 1, fins, 2),
    ...(big ? [b('roof', 1, 0, 0, fins, 1), b('roof', 1, 0, 2, fins, 3)] : []),
    ...count(high).map((i) => b(i + 1 === eye ? 'window' : one(['block', 'block', 'round']), 1, i + 1, 1, i % 2 ? tip : body)),
    b(one(['spike', 'dome']), 1, high + 1, 1, fins),
  ];
  blocks.push(b('switch', 1, 0, 4), b(one(['alien', 'astro', 'robot', 'person']), 3, 0, 3, tip));
  return blocks;
}

// A creature with a face walks about by itself.
function robot({ one, upTo, chance, colours }, big) {
  const [skin, tummy, hat] = colours(3);
  const wide = big ? one([3, 5]) : 3,
    mid = (wide - 1) / 2,
    neck = upTo(0, big ? 2 : 1),
    blocks = [b('block', mid - 1, 0, 0, hat), b('block', mid + 1, 0, 0, hat)];
  for (const x of [mid - 1, mid, mid + 1]) blocks.push(b('block', x, 1, 0, x === mid ? tummy : skin));
  const arms = big ? 2 : 1;
  if (wide === 5) for (const x of count(5)) blocks.push(b('block', x, arms, 0, x === mid ? tummy : skin));
  const top = wide === 5 ? 3 : 2;
  for (const i of count(neck)) blocks.push(b('round', mid, top + i, 0, skin));
  blocks.push(b('face', mid, top + neck, 0, skin));
  blocks.push(b(one(['lamp', 'spike', 'dome', 'flag']), mid, top + neck + 1, 0, hat));
  if (chance(0.7)) for (const x of [mid - 1, mid + 1]) blocks.push(b(one(['dome', 'spike']), x, top, 0, hat));
  return blocks;
}

function plane({ one, upTo, colours }, big) {
  const [body, wing, tail] = colours(3);
  const long = upTo(3, big ? 5 : 4),
    at = upTo(1, long - 2),
    reach = big ? 2 : 1,
    mid = reach;
  const blocks = count(long - 1).map((x) => b('block', x, 0, mid, body));
  blocks.push(b('window', long - 1, 0, mid, tail));
  for (let n = 1; n <= reach; n += 1) blocks.push(b('block', at, 0, mid - n, wing), b('block', at, 0, mid + n, wing));
  blocks.push(b('roof', 0, 1, mid, tail, 2), b('prop', at, 1, mid));
  if (at !== long - 1) blocks.push(b(one(['person', 'dog', 'cat', 'robot']), long - 1, 1, mid, wing));
  return blocks;
}

function tower({ one, upTo, colours }, big) {
  const [first, second, third] = colours(3),
    high = upTo(big ? 3 : 2, big ? 6 : 4),
    blocks = [];
  const wide = big ? 3 : 1,
    shape = one(['block', 'round', 'block']);
  for (const y of count(high))
    for (const x of wide === 3 ? [0, 2] : [0])
      blocks.push(b(y % 2 ? one(['window', shape]) : shape, x, y, 0, y % 2 ? second : first));
  if (wide === 3) for (const x of count(3)) blocks.push(b('block', x, high, 0, third));
  for (const x of wide === 3 ? [0, 2] : [0])
    blocks.push(b(one(['spike', 'dome', 'lamp']), x, wide === 3 ? high + 1 : high, 0, third));
  if (wide === 3) blocks.push(b(one(['flag', 'dragon', 'king', 'cat', 'dino']), 1, high + 1, 0, second));
  blocks.push(b(one(['person', 'dog', 'knight', 'horse']), wide === 3 ? 1 : 2, 0, wide === 3 ? 1 : 0, second));
  return blocks;
}

function train({ one, upTo, colours }, big) {
  const cars = upTo(2, big ? 4 : 3),
    paints = colours(cars),
    long = cars + 2;
  const blocks = count(long).map((x) => ({ ...b('track', x, 0, 0), l: x === 0 ? 1 : x === long - 1 ? 4 : 5 }));
  for (const i of count(cars - 1)) {
    const kind = one(['coach', 'wagon', 'wagon']);
    blocks.push(b(kind, i, 0, 0, paints[i]));
    if (kind === 'wagon')
      blocks.push(b(one(['gift', 'dog', 'block', 'dino', 'cat', 'penguin']), i, 1, 0, paints[(i + 1) % cars]));
  }
  blocks.push(b('engine', cars - 1, 0, 0, paints[cars - 1]));
  blocks.push(b(one(['tree', 'pine', 'station', 'signal']), upTo(0, long - 1), 0, -1, paints[0]));
  return blocks;
}

const KINDS = { house, car, rocket, robot, plane, tower, train };
export const SURPRISES = Object.freeze(Object.keys(KINDS));

// `id` is all that is ever saved: 's-car-9x2k1'.
export function surpriseOf(id, big) {
  const [, kind, number] = /^s-([a-z]+)-([0-9a-z]+)$/.exec(id) ?? [];
  if (!KINDS[kind]) return null;
  return { id, kind, blocks: KINDS[kind](luckOf(parseInt(number, 36)), big) };
}
// So many new ones, all of a different kind, and not the kind he has just built.
export function surprises(n, big, { not, random = Math.random } = {}) {
  const kinds = SURPRISES.filter((kind) => kind !== not);
  return Array.from({ length: n }, () => {
    const [kind] = kinds.splice(Math.floor(random() * kinds.length), 1);
    return surpriseOf(`s-${kind}-${Math.floor(random() * 2 ** 31).toString(36)}`, big);
  });
}
