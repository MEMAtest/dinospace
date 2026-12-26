import { PLACE_IDS } from './questPlan.js';
import { LITTLE, littleIn } from './littlePlan.js';

// The youngest explorer's stickers: how often each one was earned.
const key = (id) => `${id || 'askia'}_little_quest_v1`;
export const newLittle = () => ({ version: 1, done: {}, visits: 0, last: null });
const whole = (v, low) => Number.isInteger(v) && v >= low && v <= 999999;
export const validLittle = (v) => Boolean(v) && typeof v === 'object' && Object.keys(v).length === 4 && v.version === 1 && Boolean(v.done) && typeof v.done === 'object' && !Array.isArray(v.done)
  && Object.entries(v.done).every(([id, n]) => Object.hasOwn(LITTLE, id) && whole(n, 1)) && whole(v.visits, 0) && (v.last === null || Object.hasOwn(LITTLE, v.last));

export function readLittle(id, storage) {
  try { const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))); return validLittle(v) ? v : newLittle(); } catch { return newLittle(); }
}
export function writeLittle(id, value, storage) {
  try { (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value)); return true; } catch { return false; }
}
// Whoever he has helped least comes next, and the bell moves round the world.
const times = (save, { id }) => save.done[id] ?? 0;
export const nextLittle = (save, place) => littleIn(place).reduce((a, b) => (times(save, b) < times(save, a) ? b : a)).id;
export function bellAt(save) {
  const last = save.last && LITTLE[save.last].place, load = (place) => littleIn(place).reduce((n, one) => n + times(save, one), 0);
  return PLACE_IDS.filter((place) => place !== last).sort((a, b) => load(a) - load(b))[0];
}
export const finishLittle = (save, id) => ({ ...save, done: { ...save.done, [id]: (save.done[id] ?? 0) + 1 }, visits: save.visits + 1, last: id });
