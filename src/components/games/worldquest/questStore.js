import { oneSoon } from '../../../data/soon.js';
import { MISSIONS, PLACE_IDS, QUESTIONS, homeOf, missionsIn } from './questPlan.js';

const key = (id) => `${id || 'amari'}_world_quest_v1`;
const none = () => Object.fromEntries(PLACE_IDS.map((place) => [place, 0]));
export const newQuest = () => ({ version: 1, done: {}, level: none(), streak: none(), right: {}, missed: [], visits: 0, last: null });

const plain = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
const places = (v, low, high) => plain(v) && Object.keys(v).length === PLACE_IDS.length && PLACE_IDS.every((id) => whole(v[id], low, high));
const counts = (v, from) => plain(v) && Object.entries(v).every(([id, n]) => Object.hasOwn(from, id) && whole(n, 1, 99999));
export const validQuest = (v) => plain(v) && Object.keys(v).length === Object.keys(newQuest()).length && v.version === 1 && counts(v.done, MISSIONS) && places(v.level, 0, 2) && places(v.streak, -1, 2) && counts(v.right, QUESTIONS)
  && Array.isArray(v.missed) && new Set(v.missed).size === v.missed.length && v.missed.every((q) => Object.hasOwn(QUESTIONS, q)) && whole(v.visits, 0, 999999) && (v.last === null || Object.hasOwn(MISSIONS, v.last));

// A save from before a place was added keeps everything, and that place starts new.
const grown = (v) => (plain(v) && plain(v.level) && plain(v.streak) ? { ...v, level: { ...none(), ...v.level }, streak: { ...none(), ...v.streak } } : v);
export function readQuest(id, storage) {
  try { const v = grown(JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)))); return validQuest(v) ? v : newQuest(); } catch { return newQuest(); }
}
export function writeQuest(id, value, storage) {
  try { (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value)); return true; } catch { return false; }
}

export const doneIn = (save, place) => missionsIn(place).filter(({ id }) => save.done[id]).length;
// New missions first, one of the next three; after that, one of those played least.
export function nextIn(save, place) {
  const all = missionsIn(place), fresh = all.filter(({ id }) => !save.done[id]), turn = doneIn(save, place) ? save.visits : 0;
  if (fresh.length) return oneSoon(fresh, turn).id;
  const least = Math.min(...all.map(({ id }) => save.done[id])), old = all.filter(({ id }) => save.done[id] === least && (id !== save.last || all.length === 1));
  return oneSoon(old.length ? old : all, turn, all.length).id;
}
// The alarm rings where he has helped least, and not twice in the same place.
export function alarmAt(save) {
  const last = save.last && MISSIONS[save.last].place, load = (place) => missionsIn(place).reduce((n, { id }) => n + (save.done[id] ?? 0), 0);
  return [...PLACE_IDS].filter((place) => place !== last).sort((a, b) => load(a) - load(b))[0];
}
// A question to bring back: one he missed, or else one he has not seen lately.
export function reviewFor(save, mission) {
  const old = (q) => homeOf(q) !== mission, missed = save.missed.find(old);
  if (missed) return missed;
  if (Object.keys(save.done).length < 3) return null;
  const known = Object.keys(save.right).filter(old).sort((a, b) => save.right[a] - save.right[b]);
  return known.length ? known[save.visits % Math.min(3, known.length)] : null;
}

// `answers` is every question asked, and whether the first tap was right.
export function finishMission(save, id, { wrong = 0, helped = false, answers = [] } = {}) {
  const { place } = MISSIONS[id], easy = !helped && wrong <= 1, hard = helped || wrong >= 5;
  let level = save.level[place], streak = easy ? Math.max(0, save.streak[place]) + 1 : hard ? Math.min(0, save.streak[place]) - 1 : 0;
  if (streak >= 2) { level = Math.min(2, level + 1); streak = 0; }
  if (streak <= -2) { level = Math.max(0, level - 1); streak = 0; }
  const right = { ...save.right }; let missed = [...save.missed];
  for (const { q, ok } of answers) { missed = missed.filter((one) => one !== q); if (ok) right[q] = (right[q] ?? 0) + 1; else missed.push(q); }
  return { ...save, done: { ...save.done, [id]: (save.done[id] ?? 0) + 1 }, level: { ...save.level, [place]: level }, streak: { ...save.streak, [place]: streak }, right, missed, visits: save.visits + 1, last: id };
}
