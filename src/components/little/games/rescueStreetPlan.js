import { RESCUE_ANIMALS } from '../../../data/littleGames.js';

// One street is a drive past five homes and back to the fire station. Every
// home is a rescue: fires to put out, or an animal waiting for the ladder.
export const STREET_LOOKS = Object.freeze(['day', 'sunset', 'snow', 'night']);
export const HOMES = 5;
const key = (id) => `${id || 'askia'}_rescue_street_v1`;
const HOME_COLOURS = ['#fca5a5', '#fde68a', '#bfdbfe', '#c4b5fd', '#bbf7d0'];
const WINDOW_COUNT = 6;

const spread = (seed, count) => {
  // Coprime step, so the windows never repeat inside one home.
  const step = seed % 2 ? 5 : 1;
  return Array.from({ length: count }, (_, i) => (seed + i * step) % WINDOW_COUNT);
};

export function planStreet(street, big = false) {
  return Array.from({ length: HOMES }, (_, i) => {
    const seed = street * 7 + i * 3;
    const colour = HOME_COLOURS[(street + i) % HOME_COLOURS.length];
    const pet = RESCUE_ANIMALS[(street + i) % RESCUE_ANIMALS.length];
    if (i % 2 === 0) {
      const count = Math.min(big ? 5 : 3, (big ? 2 : 1) + Math.floor(i / 2) + (street > 2 ? 1 : 0));
      return { kind: 'fire', colour, pet, fires: spread(seed, count).map((slot) => ({ slot })), cats: spread(seed + 2, 1) };
    }
    const floors = big ? 4 : Math.min(3, 2 + (street > 1 ? 1 : 0));
    const targetFloor = (seed % floors) + 1;
    const others = RESCUE_ANIMALS.filter(({ id }) => id !== pet.id);
    const animals = Array.from({ length: floors }, (_, floor) => (floor === targetFloor - 1 ? pet : others[(seed + floor) % others.length]));
    return { kind: 'ladder', colour, pet, animals, targetFloor };
  });
}

export const lookOf = (street) => STREET_LOOKS[(street - 1) % STREET_LOOKS.length];
export const newStreet = (street = 1) => ({ version: 1, street, stop: 0, arrived: false, out: [], safe: [] });
export const ridersAt = (homes, stop) => homes.slice(0, stop).map(({ pet }) => pet);

const listOf = (list, allowed) => Array.isArray(list) && new Set(list).size === list.length && list.every((n) => allowed.includes(n));

export function readStreet(id, big, storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    if (saved?.version !== 1 || !Number.isSafeInteger(saved.street) || saved.street < 1
      || !Number.isInteger(saved.stop) || saved.stop < 0 || saved.stop > HOMES || typeof saved.arrived !== 'boolean') return newStreet();
    const home = planStreet(saved.street, big)[saved.stop];
    const fires = home?.fires?.map(({ slot }) => slot) ?? [];
    const cats = home?.cats ?? [];
    if (!listOf(saved.out, fires) || !listOf(saved.safe, cats) || (saved.safe.length && saved.out.length !== fires.length)) {
      return { ...newStreet(saved.street), stop: saved.stop };
    }
    return { version: 1, street: saved.street, stop: saved.stop, arrived: saved.arrived, out: saved.out, safe: saved.safe };
  } catch {
    return newStreet();
  }
}

export function writeStreet(id, record, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

// Driving: pull away gently, roll on after a tap, and brake before the kerb.
export function rollOn(speed, position, held, dt, reduced = false) {
  if (reduced) return held ? 0.9 : 0;
  const wanted = held ? 0.46 * Math.min(1, 0.3 + (1 - position) / 0.16) : 0;
  return speed + (wanted - speed) * Math.min(1, dt * (held ? 4.2 : 2.1));
}
