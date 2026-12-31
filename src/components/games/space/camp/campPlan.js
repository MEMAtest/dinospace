import { dice, takeTurns } from '../../../../data/dice.js';
// Somebody lives there! On every other trip he meets the aliens, and does something with them. Pure: what, and what is right.
// make: an alien friend, part by part. dots: join the stars to a picture. light: turn the mirrors until the light
// reaches the crystal. who: find the one who is asked for (Askia listens, Amari reads their names).
export const MISSIONS = Object.freeze(['make', 'dots', 'light', 'who']);
export const TOP = 2;
// Where they live: beside the rocket, so that it never stands behind their game.
export const CAMP = Object.freeze([-10.5, 3]);
// The first trip is as it always was; from then on they take turns with the work of the place itself.
export const missionOf = ({ trips }, luck = 0) => (trips % 2 ? takeTurns(MISSIONS, (trips - 1) / 2 + luck, 1)[0] : null);

const between = (roll, low, high) => low + roll.below(high - low + 1);
export const COLOURS = Object.freeze(['green', 'blue', 'purple', 'orange', 'pink', 'yellow']);
export const PARTS = Object.freeze(['eyes', 'legs', 'horns']);

// ---- make ------------------------------------------------------------------------------------------------------------
// `have` are on him already, `want` is what he needs. One of the `choices` is just right. Boots come in pairs for Amari.
const MOST = { little: [3, 4, 5], big: [7, 9, 10] };
function make({ little, level, roll }) {
  const most = MOST[little ? 'little' : 'big'][level],
    colours = roll.mix(COLOURS);
  return Array.from({ length: little ? 1 : 2 }, (_, i) => {
    let before = 0;
    const steps = PARTS.map((part) => {
      let want, have, right, near;
      if (little) {
        do want = between(roll, 1, most);
        while (want === before);
        [have, right] = [0, want];
        near = [1, 2, 3, 4, 5].filter((n) => n <= most && n !== right);
      } else if (part === 'legs') {
        // Counting in twos.
        want = between(roll, 2, Math.min(5, 3 + level)) * 2;
        [have, right] = [0, want];
        near = [2, 4, 6, 8, 10].filter((n) => Math.abs(n - right) <= 4 && n !== right);
      } else {
        do want = between(roll, 5, most);
        while (want === before);
        right = between(roll, 1, Math.min(5, want - 2));
        have = want - right;
        near = [1, 2, 3, 4, 5].filter((n) => n !== right);
      }
      before = want;
      return { part, have, want, choices: roll.mix([right, ...roll.mix(near).slice(0, 2)]) };
    });
    return { colour: colours[i], steps };
  });
}

// ---- dots ------------------------------------------------------------------------------------------------------------
// Pictures in the sky: [across, up], from -1 to 1. The last star joins the first one again.
export const SKY = Object.freeze({
  house: [[-0.7, -0.8], [-0.7, 0.2], [0, 0.95], [0.7, 0.2], [0.7, -0.8]], // prettier-ignore
  boat: [[-1, -0.2], [-0.05, -0.2], [0.05, 0.95], [0.6, -0.2], [1, -0.2], [0.55, -0.85], [-0.55, -0.85]], // prettier-ignore
  fish: [[-0.95, 0], [-0.25, 0.6], [0.45, 0.2], [0.95, 0.65], [0.95, -0.65], [0.45, -0.2], [-0.25, -0.6]], // prettier-ignore
  crown: [[-0.8, -0.7], [-0.95, 0.6], [-0.4, 0], [0, 0.9], [0.4, 0], [0.95, 0.6], [0.8, -0.7]], // prettier-ignore
  rocket: [[-0.4, -0.5], [-0.4, 0.35], [0, 0.98], [0.4, 0.35], [0.4, -0.5], [0.85, -0.95], [0, -0.7], [-0.85, -0.95]], // prettier-ignore
  tree: [[-0.2, -0.95], [-0.2, -0.45], [-0.85, -0.45], [0, 0.95], [0.85, -0.45], [0.2, -0.45], [0.2, -0.95]], // prettier-ignore
  heart: [[0, -0.95], [-0.8, -0.1], [-0.85, 0.5], [-0.4, 0.85], [0, 0.45], [0.4, 0.85], [0.85, 0.5], [0.8, -0.1]], // prettier-ignore
  star: [[0, 0.98], [0.26, 0.32], [0.95, 0.3], [0.42, -0.14], [0.6, -0.85], [0, -0.42], [-0.6, -0.85], [-0.42, -0.14], [-0.95, 0.3], [-0.26, 0.32]], // prettier-ignore
});
const FIT = { little: [[5, 7], [7, 8], [7, 10]], big: [[7, 10], [7, 10], [8, 10]] }; // prettier-ignore
function dots({ little, level, roll }) {
  const [few, many] = FIT[little ? 'little' : 'big'][level],
    list = roll.mix(Object.keys(SKY).filter((id) => SKY[id].length >= few && SKY[id].length <= many)).slice(0, 2);
  return list.map((id) => {
    const n = SKY[id].length;
    let first = 1,
      by = 1;
    if (!little && level === 0) first = between(roll, 4, 11);
    if (!little && level === 1) {
      by = roll.one([2, 10]);
      first = by;
    }
    if (!little && level === 2) {
      by = roll.one([5, 2, -1]);
      first = by === 5 ? 5 : by === 2 ? between(roll, 2, 5) * 2 : between(roll, n, 20);
    }
    return { id, numbers: Array.from({ length: n }, (_, i) => first + i * by) };
  });
}

// ---- light -----------------------------------------------------------------------------------------------------------
// A lamp shines in from the left. A mirror stands like / (true) or like \ (false), and a tap turns it.
const EAST = [1, 0];
const bounce = ([dx, dy], up) => (up ? [dy, dx] : [-dy, -dx]);
const at = (list, x, y) => list.findIndex((one) => one.x === x && one.y === y);
// Where the light goes: its corners, and whether it reaches the crystal.
export function shine({ wide, high, row, mirrors, goal }, turned) {
  let [x, y, way] = [-1, row, EAST];
  const path = [[x, y]];
  for (let i = 0; i < 60; i += 1) {
    x += way[0];
    y += way[1];
    if (x < 0 || y < 0 || x >= wide || y >= high) {
      path.push([x, y]);
      return { path, lit: false };
    }
    if (x === goal.x && y === goal.y) {
      path.push([x, y]);
      return { path, lit: true };
    }
    const m = at(mirrors, x, y);
    if (m < 0) continue;
    path.push([x, y]);
    way = bounce(way, turned[m]);
  }
  return { path, lit: false };
}
const GRID = { little: [[3, 2, [1, 1, 2]], [3, 3, [1, 2, 2]], [4, 3, [2, 2, 3]]], big: [[4, 3, [2, 2, 3]], [4, 3, [2, 3, 3]], [5, 3, [3, 3, 4]]] }; // prettier-ignore
// One puzzle with so many corners, or nothing when the light ran out of room.
function maze(wide, high, corners, more, roll) {
  const row = roll.below(high),
    mirrors = [],
    right = [],
    used = new Set([`-1,${row}`]);
  let [x, y, way] = [-1, row, EAST];
  // Straight on for a few steps, over free ground only.
  const walk = () => {
    const free = [];
    for (let i = 1; i < 6; i += 1) {
      const [u, v] = [x + way[0] * i, y + way[1] * i];
      if (u < 0 || v < 0 || u >= wide || v >= high || used.has(`${u},${v}`)) break;
      free.push([u, v]);
    }
    if (!free.length) return false;
    const n = 1 + roll.below(free.length);
    free.slice(0, n).forEach((p) => used.add(p.join()));
    [x, y] = free[n - 1];
    return true;
  };
  for (let i = 0; i < corners; i += 1) {
    if (!walk()) return null;
    const up = roll.next() < 0.5;
    mirrors.push({ x, y });
    right.push(up);
    way = bounce(way, up);
  }
  if (!walk()) return null;
  const goal = { x, y },
    empty = [];
  for (let u = 0; u < wide; u += 1) for (let v = 0; v < high; v += 1) if (!used.has(`${u},${v}`)) empty.push({ x: u, y: v });
  roll
    .mix(empty)
    .slice(0, more)
    .forEach((one) => {
      mirrors.push(one);
      right.push(roll.next() < 0.5);
    });
  return { wide, high, row, mirrors, goal, right };
}
function light({ little, level, roll }) {
  const [wide, high, corners] = GRID[little ? 'little' : 'big'][level],
    before = new Set();
  return corners.map((many) => {
    for (;;) {
      const one = maze(wide, high, many, little ? 0 : 1 + Math.min(1, level), roll);
      if (!one) continue;
      // Turned wrongly at first: one of them at least, and never lit already.
      const start = one.right.map((up, i) => (i < many && (i === 0 || roll.next() < 0.6) ? !up : up)),
        id = JSON.stringify([one.mirrors.slice(0, many), one.goal]);
      if (shine(one, start).lit || before.has(id)) continue;
      before.add(id);
      return { ...one, start };
    }
  });
}

// ---- who -------------------------------------------------------------------------------------------------------------
// Names that are no real words, so that Amari has to read them sound by sound.
export const NAMES = Object.freeze([
  Object.freeze([['zog', 'mip', 'vun', 'keb', 'daf', 'lub']]),
  Object.freeze([['zab', 'zib', 'zep', 'zom'], ['mep', 'mup', 'mig', 'mon'], ['tav', 'tiv', 'tob', 'tez']]), // prettier-ignore
  Object.freeze([['shup', 'chab', 'quib', 'ning', 'voop', 'zeep'], ['blim', 'snop', 'glub', 'trev', 'frap', 'clop']]), // prettier-ignore
]);
export const SIZES = Object.freeze([0.78, 1, 1.24, 1.12]);
function who({ little, level, roll }) {
  const many = little ? (level === 2 ? 4 : 3) : 4,
    colours = roll.mix(COLOURS),
    names = little ? [] : roll.mix(roll.one(NAMES[level])),
    eyes = roll.mix([1, 2, 3, 4].slice(0, many)),
    sizes = roll.mix(SIZES.slice(0, many));
  const all = Array.from({ length: many }, (_, i) => ({
    i,
    colour: colours[i],
    eyes: eyes[i],
    legs: between(roll, 2, 4),
    horns: between(roll, 0, 3),
    big: little ? sizes[i] : 1,
    name: names[i] ?? null,
  }));
  if (!little) return { all, asks: roll.mix(all.map(({ i }) => i)).slice(0, 3).map((i) => ({ i, by: 'name' })) }; // prettier-ignore
  const big = Math.max(...sizes),
    small = Math.min(...sizes);
  // Three questions, each about something else, and never the same one twice running.
  const asks = [];
  let last = -1;
  roll.mix(['colour', 'eyes', 'size']).forEach((by) => {
    let can = all.filter((one) => one.i !== last);
    if (by === 'size') can = can.filter((one) => one.big === big || one.big === small);
    const one = roll.one(can);
    last = one.i;
    asks.push({ i: last, by: by === 'size' ? (one.big === big ? 'biggest' : 'smallest') : by });
  });
  return { all, asks };
}

const MAKE = { make, dots, light, who };
export const planMission = (kind, { little, level, seed }) => ({
  kind,
  little,
  level,
  [kind]: MAKE[kind]({ little, level, roll: dice(seed) }),
});

// ---- how well it goes ------------------------------------------------------------------------------------------------
export const newSkill = () => ({ level: 0, streak: 0 });
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export const goodSkill = (v) => Boolean(v) && whole(v.level, 0, TOP) && whole(v.streak, -1, 1);
// Two easy ones in a row make the next ones harder, two hard ones easier.
export function learn({ level, streak }, misses) {
  const next = misses <= 1 ? Math.max(0, streak) + 1 : misses >= 5 ? Math.min(0, streak) - 1 : 0,
    step = next >= 2 ? 1 : next <= -2 ? -1 : 0;
  return { level: Math.min(TOP, Math.max(0, level + step)), streak: step ? 0 : next };
}
