// What First Sounds asks next, and what it remembers. Nothing here can be failed.
import { playerStorageKey } from '../../../../data/players.js';
import { seededShuffle } from '../../littleKit.js';
import { LETTERS, getLetter, soundsAlike } from './letterData.js';

export const ROUND_LETTERS = 5;
const NEW_PER_SET = 2;

export const emptySounds = () => ({ v: 1, sets: 0, met: {} });
const whole = (value) => (Number.isInteger(value) && value >= 0 ? value : 0);
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const soundsKey = (playerId) => playerStorageKey(playerId, 'firstletters_v1');

export function readSounds(playerId, storage = store()) {
  try {
    const saved = JSON.parse(storage?.getItem(soundsKey(playerId)) ?? 'null');
    if (saved?.v !== 1 || !saved.met || typeof saved.met !== 'object') return emptySounds();
    const met = Object.fromEntries(Object.entries(saved.met).filter(([letter]) => getLetter(letter)).map(([letter, n]) => [letter, whole(n)]));
    return { v: 1, sets: whole(saved.sets), met };
  } catch { return emptySounds(); }
}
export function writeSounds(playerId, save, storage = store()) {
  try { storage.setItem(soundsKey(playerId), JSON.stringify(save)); return true; } catch { return false; }
}
export const meet = (save, letter) => ({ ...save, met: { ...save.met, [letter]: (save.met[letter] ?? 0) + 1 } });

// Five letters: at the start the next five in order; later two new ones among
// the three he has practised least.
export function planSet(save, seed = 1) {
  const known = LETTERS.filter(({ letter }) => letter in save.met).map(({ letter }) => letter);
  const unmet = LETTERS.filter(({ letter }) => !(letter in save.met)).map(({ letter }) => letter);
  if (known.length < ROUND_LETTERS - NEW_PER_SET) return [...known, ...unmet].slice(0, ROUND_LETTERS);
  const fresh = unmet.slice(0, NEW_PER_SET);
  const review = seededShuffle(known, seed).sort((a, b) => save.met[a] - save.met[b]).slice(0, ROUND_LETTERS - fresh.length);
  return seededShuffle([...fresh, ...review], seed + 1);
}

export const choiceCount = (save) => (save.sets >= 2 ? 3 : 2);

export function choicesFor(letter, count, seed) {
  const others = seededShuffle(LETTERS.filter((item) => !soundsAlike(item.letter, letter)), seed).slice(0, count - 1);
  return seededShuffle([getLetter(letter), ...others], seed * 31 + 7).map((item) => item.letter);
}
