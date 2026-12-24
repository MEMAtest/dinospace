import { levelsFor, newLearn } from './bandPlan.js';
import { SLOTS, emptySong, beatsFor, topOf } from './song.js';
import { IDS } from './bandPlan.js';

const key = (id) => `${id || 'askia'}_band_v1`;

export const newBand = (big) => ({ version: 1, ...newLearn(), rounds: 0, slot: 0, songs: SLOTS.map(() => emptySong(big)) });

const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;

// Every part is checked. One wrong part and the band starts again, whole.
export function validBand(v, big) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
    && Object.keys(v).sort().join() === Object.keys(newBand(big)).sort().join()
    && v.version === 1 && whole(v.level, 0, levelsFor(big).length - 1) && whole(v.streak, -1, 3)
    && whole(v.rounds, 0, 9999999) && whole(v.slot, 0, SLOTS.length - 1)
    && Array.isArray(v.songs) && v.songs.length === SLOTS.length
    && v.songs.every((song) => Array.isArray(song) && song.length === IDS.length
      && song.every((row, r) => Array.isArray(row) && row.length === beatsFor(big) && row.every((cell) => whole(cell, 0, topOf(IDS[r])))));
}

export function readBand(id, big, storage) {
  try {
    const v = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    return validBand(v, big) ? v : newBand(big);
  } catch {
    return newBand(big);
  }
}
export function writeBand(id, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
