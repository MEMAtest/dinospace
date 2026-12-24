import { playerStorageKey } from '../../../data/players.js';
import { PATTERN_SHAPES } from '../../../data/patternAdventure.js';

// "Make your own": the child fills up to three wagons, and the parade repeats
// that little group. Saved under the child's own key.
export const OWN_SIZE = 3;
export const OWN_TOKENS = Object.freeze(Object.keys(PATTERN_SHAPES));
const key = (player) => playerStorageKey(player, 'parade_own_v1');
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export const cleanUnit = (value) => (Array.isArray(value) ? value.filter((token) => Object.hasOwn(PATTERN_SHAPES, token)).slice(0, OWN_SIZE) : []);
export const canMarch = (unit) => unit.length >= 2 && new Set(unit).size >= 2;
export const paradeFrom = (unit, turns = 3) => (unit.length ? Array.from({ length: unit.length * turns }, (_, i) => unit[i % unit.length]) : []);

export function readOwn(player, storage = store()) {
  try { return cleanUnit(JSON.parse(storage.getItem(key(player)))); } catch { return []; }
}
export function saveOwn(player, unit, storage = store()) {
  try { storage.setItem(key(player), JSON.stringify(cleanUnit(unit))); return true; } catch { return false; }
}
