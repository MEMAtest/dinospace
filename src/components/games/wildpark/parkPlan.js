import { SCENES, fits, isScene, kindsOf } from './jobs/wildPlan.js';
// The wildlife park: who lives there, what each day's jobs are, and the save.
// `herd` is [model, size]. `not` is never something the animal could live on or eat.
const H = (id, herd, ground, not, food, notFood, helped = []) => Object.freeze({ id, herd, ground, not, food, notFood, helped });
export const ANIMALS = Object.freeze({
  zebra: H('zebra', [['zebra', 0.95], ['zebra', 0.95], ['zebra', 0.7]], 'grass', ['ice', 'sea'], 'grass', ['meat', 'fish'], ['zebra']),
  giraffe: H('giraffe', [['giraffe', 0.95], ['giraffe', 0.66]], 'grass', ['ice', 'sea'], 'leaves', ['meat', 'fish'], ['giraffe']),
  elephant: H('elephant', [['elephant', 1.1], ['calf', 0.72], ['calf', 0.6]], 'grass', ['ice', 'sea'], 'leaves', ['meat', 'fish'], ['elephant']),
  lion: H('lion', [['lion', 1], ['lioness', 0.95], ['cub', 0.68]], 'grass', ['ice', 'sea'], 'meat', ['leaves', 'nuts'], ['lion']),
  penguin: H('penguin', [['emperor', 1.1], ['emperor', 1], ['chick', 0.8]], 'ice', ['sand', 'jungle'], 'fish', ['leaves', 'nuts'], ['chick', 'huddle']),
  camel: H('camel', [['camel', 0.95], ['camel', 0.66]], 'sand', ['ice', 'sea'], 'grass', ['meat', 'fish'], ['camel']),
  monkey: H('monkey', [['monkey', 1.15], ['monkeysit', 1.05], ['monkey', 0.8]], 'woods', ['sand', 'sea'], 'fruit', ['meat', 'grass'], ['monkey']),
  seal: H('seal', [['seal', 1], ['seal', 0.7]], 'ice', ['sand', 'jungle'], 'fish', ['leaves', 'nuts'], ['power']),
  macaw: H('macaw', [['macaw', 1.25], ['macaw', 1.15], ['macaw', 0.85]], 'jungle', ['ice', 'sea'], 'nuts', ['meat', 'fish'], ['macaw']),
  fox: H('fox', [['redfox', 1.3], ['redfox', 1.2], ['redfox', 0.9]], 'woods', ['sea', 'sand'], 'meat', ['grass', 'leaves'], ['hedgehog']),
  jaguar: H('jaguar', [['jaguar', 1], ['jagcub', 0.7]], 'jungle', ['ice', 'sand'], 'meat', ['leaves', 'nuts'], ['jaguar']),
  turtle: H('turtle', [['turtle', 1.05], ['turtle', 0.85], ['turtle', 0.65]], 'sea', ['sand', 'woods'], 'seagrass', ['meat', 'nuts'], ['turtle']),
});
export const ORDER = Object.freeze(Object.keys(ANIMALS));
export const FENCE = 10, JOBS = 3, FIRST = Object.freeze(['zebra', 'giraffe']);
export const FOOD_LIST = Object.freeze(['grass', 'leaves', 'meat', 'fish', 'nuts', 'fruit', 'seagrass']);

const roll = (seed) => { let n = (seed * 2654435761) >>> 0; return () => { n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return n / 4294967296; }; };
const mix = (list, r) => { const out = [...list]; for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
const between = (r, low, high) => low + Math.floor(r() * (high - low + 1));
// Three numbers in order: the right one, and two that are close to it.
function near(right, r, low = 1) {
  const all = [-2, -1, 1, 2].map((d) => right + d).filter((n) => n >= low), others = mix(all, r).slice(0, 2);
  return [right, ...others].sort((a, b) => a - b);
}

export const newPark = () => ({ version: 1, homes: [...FIRST], day: 1, at: 0, level: 0, streak: 0, wrong: 0 });
// Animals he has already helped on World Quest come first.
export function nextAnimal(homes, helped = {}, luck = 0) {
  const left = (luck ? mix(ORDER, roll(luck)) : ORDER).filter((id) => !homes.includes(id));
  return left.find((id) => ANIMALS[id].helped.some((mission) => helped[mission])) ?? left[0] ?? null;
}
const makers = {
  home: (id, level, r, little) => { const a = ANIMALS[id], gaps = little ? 4 : level === 0 ? between(r, 4, 5) : level === 1 ? between(r, 3, 6) : between(r, 4, 9); return { grounds: mix([a.ground, ...a.not], r), gaps, choices: level ? near(gaps, r) : null }; },
  feed: (id, level, r, little) => {
    const a = ANIMALS[id], foods = mix([a.food, ...a.notFood], r), there = a.herd.length;
    if (level < 2) return { foods, n: little ? between(r, 3, 4) : level ? between(r, 6, 10) : between(r, 3, 6), each: null, choices: null };
    const each = between(r, 2, there === 2 ? 4 : 3), n = each * there; return { foods, n, each, choices: near(n, r) };
  },
  count: (id, level, r, little) => { const n = little ? between(r, 2, 4) : level ? between(r, 4, 7) : between(r, 3, 5); return { n, choices: near(n, r) }; },
  wash: () => ({ spots: 6 }),
  scene: (kind, r, little, level, pool) => SCENES[kind]({ r, mix: (list) => mix(list, r), little, level, pool }),
};
// Three jobs a day. The same day always has the same jobs, so he can stop and come back.
export function planDay({ homes, day, level: reached }, helped = {}, little = false, luck = 0) {
  const level = little ? 0 : reached, r = roll((day + luck) * 31 + 7), fresh = nextAnimal(homes, helped, luck), jobs = [];
  const pool = fresh ? [...homes, fresh] : homes, family = pool.filter((id) => fits('family', ANIMALS[id])); // who has a mum and a baby here
  const add = (kind, id) => jobs.push({ kind, id, ...(isScene(kind) ? makers.scene(kind, r, little, level, family) : makers[kind](id, level, r, little)) });
  if (fresh) add('home', fresh);
  const queue = mix(homes, r), used = [];
  for (const kind of kindsOf(day, fresh ? JOBS - 1 : JOBS, luck)) {
    const able = queue.filter((id) => fits(kind, ANIMALS[id])), id = able.find((one) => !used.includes(one)) ?? able[0];
    used.push(id); add(kind, id);
  }
  return jobs;
}
// Everyone who lives there now, with the home finished earlier today.
export const livingIn = (save, jobs) => (save.at > 0 && jobs[0].kind === 'home' ? [...save.homes, jobs[0].id] : save.homes);
export function finishDay(save, jobs) {
  const homes = jobs[0].kind === 'home' ? [...save.homes, jobs[0].id] : save.homes, easy = save.wrong <= 1, hard = save.wrong >= 5;
  let { level } = save, streak = easy ? Math.max(0, save.streak) + 1 : hard ? Math.min(0, save.streak) - 1 : 0;
  if (streak >= 2) { level = Math.min(2, level + 1); streak = 0; } if (streak <= -2) { level = Math.max(0, level - 1); streak = 0; }
  return { version: 1, homes, day: save.day + 1, at: 0, level, streak, wrong: 0 };
}

const key = (id) => `${id || 'amari'}_wild_park_v1`, whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
export const validPark = (v) => Boolean(v) && typeof v === 'object' && v.version === 1 && Array.isArray(v.homes) && v.homes.length >= FIRST.length && new Set(v.homes).size === v.homes.length && v.homes.every((id) => ORDER.includes(id))
  && FIRST.every((id) => v.homes.includes(id)) && whole(v.day, 1, 999999) && whole(v.at, 0, JOBS - 1) && whole(v.level, 0, 2) && whole(v.streak, -1, 1) && whole(v.wrong, 0, 9999);
export function readPark(id, storage) { try { const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))); return validPark(v) ? v : newPark(); } catch { return newPark(); } }
export function writePark(id, value, storage) { try { (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value)); return true; } catch { return false; } }
