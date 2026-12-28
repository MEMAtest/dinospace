import { RESCUE_ANIMALS } from '../../../data/littleGames.js';
import { dice } from '../../../data/dice.js';

// One street is a drive past five homes and back to the fire station. Every
// home is a rescue, and there are eight kinds of them. No street has the same kind twice.
export const KINDS = Object.freeze(['fire', 'stuck', 'ladder', 'jump', 'flood', 'torch', 'bridge', 'tree']);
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

// The kinds come out of a bag. When it is empty all eight go back in, shaken, so that
// each kind comes round again soon, but never twice in one street.
export function kindsOf(street) {
  const roll = dice(4711);
  let line = [...KINDS];
  while (line.length < street * HOMES) {
    const last = line.slice(-(line.length % HOMES || HOMES)),
      rest = HOMES - (line.length % HOMES || HOMES),
      bag = roll.mix([...KINDS]),
      fresh = bag.filter((kind) => !last.includes(kind)).slice(0, rest);
    line = [...line, ...fresh, ...bag.filter((kind) => !fresh.includes(kind))];
  }
  return line.slice((street - 1) * HOMES, street * HOMES);
}
export const levelOf = (street, big) => Math.min(big ? 4 : 2, Math.floor((street - 1) / 2));

const JOB = {
  fire({ seed, i, street, big }) {
    const count = Math.min(big ? 5 : 3, (big ? 2 : 1) + Math.floor(i / 2) + (street > 2 ? 1 : 0));
    return { fires: spread(seed, count).map((slot) => ({ slot })), cats: spread(seed + 2, 1) };
  },
  ladder({ seed, street, big, pet }) {
    const floors = big ? 4 : Math.min(3, 2 + (street > 1 ? 1 : 0)),
      targetFloor = (seed % floors) + 1,
      others = RESCUE_ANIMALS.filter(({ id }) => id !== pet.id);
    return {
      targetFloor,
      animals: Array.from({ length: floors }, (_, floor) =>
        floor === targetFloor - 1 ? pet : others[(seed + floor) % others.length],
      ),
    };
  },
  // Counting down to nothing; later in twos.
  flood: ({ level, big }) => ({ deep: big ? [5, 6, 8, 10, 10][level] : 3 + level, by: big && level > 2 ? 2 : 1 }),
  stuck: ({ level, big }) => ({ pulls: big ? [4, 5, 6, 7, 8][level] : 3 + level }),
  jump({ level, big, roll, pet }) {
    const others = roll.mix(RESCUE_ANIMALS.filter(({ id }) => id !== pet.id)),
      n = big ? (level > 1 ? 3 : 2) : 1 + (level > 0 ? 1 : 0),
      windows = roll.mix([0, 1, 2]);
    return {
      jumpers: [pet, ...others].slice(0, n).map(({ id }, j) => ({ id, slot: windows[j] })),
      sway: big ? 0.8 + level * 0.2 : 0.35,
      slow: big ? 3.6 - level * 0.2 : 4.4,
    };
  },
  torch({ level, big, roll, pet }) {
    const others = roll.mix(RESCUE_ANIMALS.filter(({ id }) => id !== pet.id)),
      n = Math.min(4, (big ? 2 : 1) + Math.ceil(level / 2)),
      places = roll.mix([0, 1, 2, 3, 4]);
    return { lost: [pet, ...others].slice(0, n).map(({ id }, j) => ({ id, place: places[j] })) };
  },
  // A number line on a tree: he is told where to cut.
  tree({ level, big, roll }) {
    const long = big ? 5 + level : 3,
      cuts = big
        ? roll.mix(Array.from({ length: long - 1 }, (_, n) => n + 1)).slice(0, level > 2 ? 3 : 2)
        : level > 0
          ? [1, 2]
          : [1 + roll.below(2)];
    return { long, cuts, strokes: big ? 4 : 3 };
  },
  // Two boards which together are as long as the gap, and some which do not fit. Askia has shapes instead.
  bridge({ level, big, roll }) {
    if (!big)
      return { shapes: roll.mix(['round', 'square', 'three', 'star']).slice(0, 2 + (level > 0 ? 1 : 0)), order: roll.below(6) };
    const gap = [5, 6, 7, 9, 10][level],
      one = 1 + roll.below(Math.floor((gap - 1) / 2)),
      right = [one, gap - one],
      others = roll.mix(
        Array.from({ length: gap - 1 }, (_, n) => n + 1).filter((n) => !right.includes(n) && !right.includes(gap - n)),
      ),
      wrong = [others[0], others.find((n) => n !== others[0] && n + others[0] !== gap)].slice(0, level > 1 ? 2 : 1);
    return { gap, boards: roll.mix([...right, ...wrong]) };
  },
};

export function planStreet(street, big = false) {
  return kindsOf(street).map((kind, i) => {
    const seed = street * 7 + i * 3,
      pet = RESCUE_ANIMALS[(street + i) % RESCUE_ANIMALS.length];
    return {
      kind,
      colour: HOME_COLOURS[(street + i) % HOME_COLOURS.length],
      pet,
      ...JOB[kind]({ seed, i, street, big, pet, level: levelOf(street, big), roll: dice(seed * 131 + (big ? 7 : 0)) }),
    };
  });
}

export const lookOf = (street) => STREET_LOOKS[(street - 1) % STREET_LOOKS.length];
export const newStreet = (street = 1) => ({ version: 1, street, stop: 0, arrived: false, out: [], safe: [] });
export const ridersAt = (homes, stop) => homes.slice(0, stop).map(({ pet }) => pet);

const listOf = (list, allowed) =>
  Array.isArray(list) && new Set(list).size === list.length && list.every((n) => allowed.includes(n));

export function readStreet(id, big, storage) {
  try {
    const saved = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    if (
      saved?.version !== 1 ||
      !Number.isSafeInteger(saved.street) ||
      saved.street < 1 ||
      !Number.isInteger(saved.stop) ||
      saved.stop < 0 ||
      saved.stop > HOMES ||
      typeof saved.arrived !== 'boolean'
    )
      return newStreet();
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
