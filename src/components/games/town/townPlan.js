import { isScene, jobsFor, planScene } from './jobs/jobPlan.js';

// Build the Town: what gets built, the sums on the way, and the save.
// One building is five steps: choose it, put floors on, two jobs that change every time (see jobs/), give it a roof.
export const KINDS = Object.freeze(['bakery', 'toys', 'school', 'hotel', 'music', 'clinic', 'library', 'flats']);
export const ROOFS = Object.freeze(['point', 'dome', 'garden', 'rocket', 'star', 'castle']);
export const FOLK = Object.freeze([
  'fox',
  'dog',
  'hedgehog',
  'penguin',
  'monkey',
  'cub',
  'squirrel',
  'parrot',
  'sheep',
  'elephant',
  'jaguar',
  'frog',
]);
export const LOOKS = Object.freeze(['meadow', 'beach', 'snow', 'blossom']);
export const PLOTS = 8,
  STEPS = 5,
  WINDOWS = 5,
  TOP = 15;

const roll = (seed) => {
  let n = (seed * 2654435761) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return n / 4294967296;
  };
};
const mix = (list, r) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const between = (r, low, high) => low + Math.floor(r() * (high - low + 1));
// Three numbers in order: the right one, and two that are close to it.
function near(right, r, low = 1, step = 1) {
  const others = mix(
    [-2, -1, 1, 2].map((d) => right + d * step).filter((n) => n >= low),
    r,
  ).slice(0, 2);
  return [right, ...others].sort((a, b) => a - b);
}

export const newTown = () => ({ version: 1, towns: [[]], site: null, level: 0, streak: 0, wrong: 0 });
export const builtSoFar = ({ towns }) => towns.reduce((n, town) => n + town.length, 0);

// The floors he needs, and how many are there already.
const ups = [
  (r) => {
    const have = between(r, 1, 3);
    return [have, have + between(r, 2, 3)];
  },
  (r) => {
    const have = between(r, 2, 6);
    return [have, have + between(r, 2, 4)];
  },
  (r) => {
    const have = between(r, 3, 7);
    return [have, between(r, Math.max(have + 2, 9), 10)];
  },
  (r) => {
    const have = between(r, 8, 11);
    return [have, Math.min(TOP, Math.max(11, have + between(r, 2, 5)))];
  },
];
// The same building always asks the same things, so he can stop and come back.
// `luck`: where he stands in the line of buildings.
export function planBuilding(save, little = false, luck = 0) {
  const n = builtSoFar(save) + luck,
    r = roll(n * 37 + 11),
    level = little ? 0 : save.level,
    before = n % KINDS.length,
    turn = Math.floor(n / 3) % 2 === 1, // floors off, or the lift
    kinds = mix(KINDS, roll(Math.floor(n / KINDS.length) + 5));
  const plan = {
    kinds: [0, 1, 2].map((i) => kinds[(before + i * 3) % KINDS.length]),
    roofs: mix(ROOFS, r).slice(0, 3),
    who: mix(FOLK, roll(Math.floor(n / FOLK.length) + 3))[n % FOLK.length],
  };
  // Two of the six jobs, different ones each time.
  const jobs = jobsFor(n, (list, seed) => mix(list, roll(seed))),
    steps = ['kind', 'up', ...jobs, 'roof'],
    off = jobs.includes('change'),
    // The new jobs are drawn up with their own dice, so the sums stay as they were.
    whole = (made) => {
      const floors = off ? made.floors : made.up.need,
        r2 = roll(n * 53 + 29);
      return {
        ...made,
        steps,
        floors,
        scenes: Object.fromEntries(
          jobs
            .filter(isScene)
            .map((kind) => [kind, planScene(kind, { r: r2, mix: (list) => mix(list, r2), little, level, floors })]),
        ),
      };
    };
  if (little) {
    const need = between(r, 2, 4),
      up = { do: 'up', have: 0, need, add: need, choices: null },
      less = need > 2 && turn,
      less1 = less ? between(r, 1, need - 2) : 0,
      floors = need - less1,
      lit = between(r, 3, 5);
    return whole({
      ...plan,
      up,
      change: less
        ? { do: 'off', have: need, need: floors, off: less1, choices: null }
        : { do: 'lift', from: 0, to: between(r, 1, floors), hops: null, choices: null },
      lights: { do: 'lights', on: 0, all: lit, add: lit, rows: 1, choices: null },
      floors,
    });
  }
  const [have, need] = ups[level](r),
    up = { do: 'up', have, need, add: need - have, choices: near(need - have, r) };
  let floors = need,
    change;
  if (turn) {
    const less = between(r, 1, Math.min(level ? 5 : 2, need - 2));
    floors = need - less;
    change = { do: 'off', have: need, need: floors, off: less, choices: near(less, r) };
  } else {
    const down = level > 1 && r() < 0.4,
      a = between(r, 1, Math.max(1, need - 3)),
      b = Math.min(need, a + between(r, 2, level ? 5 : 3)),
      [from, to] = down ? [b, a] : level ? [a, b] : [0, Math.min(need, between(r, 3, 5))],
      hops = Math.abs(to - from);
    change = { do: 'lift', from, to, hops, choices: level ? near(hops, r) : null };
  }
  // Five windows on every floor, so two floors make ten.
  let lights;
  if (level === 3) {
    const rows = between(r, 2, 4);
    lights = {
      do: 'lights',
      on: 0,
      all: rows * WINDOWS,
      add: rows * WINDOWS,
      rows,
      fives: true,
      choices: near(rows * WINDOWS, r, WINDOWS, WINDOWS),
    };
  } else {
    const all = level ? 10 : 5,
      on = level ? between(r, 3, 8) : between(r, 1, 3);
    lights = { do: 'lights', on, all, add: all - on, rows: all / WINDOWS, choices: near(all - on, r) };
  }
  return whole({ ...plan, up, change, lights, floors });
}
// How many floors stand there when a step begins.
export const floorsAt = ({ up, floors, steps }, at) =>
  at < 1 ? 0 : at === 1 ? up.have : steps[at] === 'change' || steps[2] !== 'change' ? up.need : floors;

// The building is finished: it stays in the town, and a full town starts a new one.
export function finishBuilding(save, plan, roof) {
  const towns = save.towns.map((town) => [...town]);
  towns.at(-1).push({ k: save.site.k, n: plan.floors, r: roof, w: plan.who });
  const full = towns.at(-1).length >= PLOTS;
  if (full) towns.push([]);
  const easy = save.wrong === 0,
    hard = save.wrong >= 4;
  let { level } = save,
    streak = easy ? Math.max(0, save.streak) + 1 : hard ? Math.min(0, save.streak) - 1 : 0;
  if (streak >= 2) {
    level = Math.min(3, level + 1);
    streak = 0;
  }
  if (streak <= -2) {
    level = Math.max(0, level - 1);
    streak = 0;
  }
  return { version: 1, towns, site: null, level, streak, wrong: 0 };
}

const key = (id) => `${id || 'amari'}_build_town_v1`,
  whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
const isBuilding = (v) => Boolean(v) && KINDS.includes(v.k) && ROOFS.includes(v.r) && FOLK.includes(v.w) && whole(v.n, 1, TOP);
export const validTown = (v) =>
  Boolean(v) &&
  typeof v === 'object' &&
  v.version === 1 &&
  Array.isArray(v.towns) &&
  v.towns.length > 0 &&
  v.towns.every(
    (town, i) =>
      Array.isArray(town) && town.every(isBuilding) && (i === v.towns.length - 1 ? town.length < PLOTS : town.length === PLOTS),
  ) &&
  (v.site === null || (KINDS.includes(v.site?.k) && whole(v.site.at, 1, STEPS - 1))) &&
  whole(v.level, 0, 3) &&
  whole(v.streak, -1, 1) &&
  whole(v.wrong, 0, 9999);
// A damaged save keeps every building that is still good.
export function mendTown(v) {
  if (validTown(v)) return v;
  if (!v || typeof v !== 'object' || !Array.isArray(v.towns)) return newTown();
  const good = v.towns
      .flat()
      .filter(isBuilding)
      .map(({ k, n, r, w }) => ({ k, n, r, w })),
    towns = [[]];
  good.forEach((one) => {
    towns.at(-1).push(one);
    if (towns.at(-1).length >= PLOTS) towns.push([]);
  });
  const site = KINDS.includes(v.site?.k) && whole(v.site.at, 1, STEPS - 1) ? { k: v.site.k, at: v.site.at } : null,
    level = Number.isInteger(v.level) ? Math.min(3, Math.max(0, v.level)) : 0;
  return { version: 1, towns, site, level, streak: 0, wrong: 0 };
}
export function readTown(id, storage) {
  try {
    return mendTown(JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))));
  } catch {
    return newTown();
  }
}
export function writeTown(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
