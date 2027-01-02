import { bagOf, dice, takeTurns } from '../../../data/dice.js';

// One carnival is a march past five acts to the fairground. Every act is a pattern to
// work out with his hands, and there are eight kinds. What he makes joins the parade.
export const ACTS = Object.freeze(['line', 'drums', 'paint', 'tower', 'dance', 'lights', 'stones', 'own']);
export const STOPS = 5;
export const PLACES = Object.freeze(['day', 'sunset', 'night', 'snow', 'autumn', 'jungle', 'desert', 'crystal']);
export const FRIENDS = Object.freeze(['cat', 'panda', 'pig', 'frog', 'bunny', 'chick', 'dog', 'mouse', 'fox']);
export const PAINTS = Object.freeze(['red', 'blue', 'yellow', 'green', 'purple']);
export const MOVES = Object.freeze(['jump', 'spin', 'wave']);
export const SHAPES = Object.freeze(['star', 'circle', 'square', 'heart']);
export const OWN_SIZE = 3;
const key = (id) => `${id || 'askia'}_carnival_v1`;

// `luck`: where he stands in the line of shows.
export const actsOf = (show, luck = 0) => bagOf(ACTS, STOPS, show + luck, 2609);
export const placeOf = (show, luck = 0) => takeTurns(PLACES, show + luck - 1, 1)[0];
export const levelOf = (show, big) => Math.min(big ? 4 : 2, Math.floor((show - 1) / 2));

// The part that comes again and again. A is the first thing, B the second and so on.
const FORMS = {
  little: [['AB'], ['AB', 'AAB', 'ABB'], ['AAB', 'ABB', 'ABC']],
  big: [
    ['ABC', 'AAB', 'ABB'],
    ['ABC', 'AABB', 'ABB'],
    ['AABB', 'ABAC', 'ABCB'],
    ['ABAC', 'AABC', 'ABBC'],
    ['AABC', 'ABBC', 'ABAC', 'AABBC'],
  ],
};
const formOf = (roll, level, big, most = 3) =>
  roll.one(FORMS[big ? 'big' : 'little'][level].filter((form) => new Set(form).size <= most && form.length < 5 + (most > 3)));
export const unitOf = (form, things) => [...form].map((letter) => things[letter.charCodeAt(0) - 65]);
export const at = (unit, i) => unit[i % unit.length];
export const run = (unit, n) => Array.from({ length: n }, (_, i) => at(unit, i));

// All the patterns that a string of lamps could be meant to have, when so many lamps may be wrong.
export function repairs(seen, wrong) {
  const colours = [...new Set(seen)],
    found = new Set();
  for (let size = 2; size <= Math.min(5, seen.length / 2); size += 1)
    for (let n = 0; n < colours.length ** size; n += 1) {
      const unit = Array.from({ length: size }, (_, i) => colours[Math.floor(n / colours.length ** i) % colours.length]);
      if (new Set(unit).size > 1 && seen.filter((id, i) => id !== at(unit, i)).length <= wrong)
        found.add(run(unit, seen.length).join());
    }
  return found;
}

const ACT = {
  // Friends in a row. One or two places are empty, later in the middle too.
  line({ roll, level, big }) {
    const form = formOf(roll, level, big),
      friends = roll.mix(FRIENDS),
      unit = unitOf(form, friends),
      long = Math.max(form.length * 2 + 1, big ? 7 : 5) + roll.below(2),
      gaps = big && level > 0 ? [form.length + roll.below(long - form.length - 1), long - 1] : [long - 1],
      used = [...new Set(unit)],
      waiting = [...new Set([...gaps.map((i) => at(unit, i)), ...used, ...friends.slice(3)])].slice(0, big ? 4 : 2);
    return { unit, long, gaps, waiting: roll.mix(waiting) };
  },
  // Listen, then play it back. Each round adds one beat.
  drums({ roll, level, big }) {
    const drums = big ? 3 : 2,
      long = big ? 4 + Math.floor(level / 3) : 2 + level;
    let beat = [];
    do beat = Array.from({ length: long }, () => roll.below(drums));
    while (new Set(beat).size < 2 || new Set(beat.slice(0, 3)).size < (long > 2 ? 2 : 1));
    return { drums, beat, first: big ? 2 + Math.floor(level / 4) : 1 };
  },
  // The side of the float is painted a bit; he paints it on.
  paint({ roll, level, big }) {
    const form = formOf(roll, level, big),
      paints = roll.mix(PAINTS).slice(0, Math.max(new Set(form).size, big ? 3 : 2)),
      unit = unitOf(form, paints),
      given = form.length * 2 - (big && form.length > 2 ? 1 : 0);
    return { unit, given, long: Math.min(11, given + (big ? 4 : 3)), paints: roll.mix(paints) };
  },
  // Towers which grow or shrink. What comes next?
  tower({ roll, level, big }) {
    const [from, by] = !big
      ? [1 + Math.min(level, 1), 1]
      : roll.one(
          [
            [
              [1, 1],
              [2, 1],
            ],
            [
              [2, 1],
              [6, -1],
            ],
            [
              [1, 2],
              [2, 2],
            ],
            [
              [8, -2],
              [1, 2],
            ],
            [
              [9, -2],
              [2, 2],
            ],
          ][level],
        );
    const steps = [from];
    while (steps.length < 4) steps.push(steps.at(-1) + by);
    return { steps: steps.slice(0, 3), need: steps[3], by };
  },
  // A dance goes on: jump, spin, jump, spin ...
  dance({ roll, level, big }) {
    const form = formOf(roll, level, big),
      moves = roll.mix(MOVES),
      unit = unitOf(form, moves);
    return {
      unit,
      given: form.length * 2 - (big ? form.length - 2 : 0),
      todo: big ? 5 : 3,
      moves: big ? moves : [...new Set(unit)],
    };
  },
  // One lamp in the string has the wrong colour.
  lights({ roll, level, big }) {
    const form = formOf(roll, level, big),
      paints = roll.mix(PAINTS),
      unit = unitOf(form, paints),
      long = Math.min(12, Math.max(form.length * 3, big ? 8 : 6)),
      n = big && level > 1 ? 2 : 1,
      line = run(unit, long);
    for (let tries = 0; ; tries += 1) {
      const wrong = [];
      // Never in the first part, which shows him the pattern.
      for (const i of roll.mix(Array.from({ length: long - form.length }, (_, j) => j + form.length))) {
        if (wrong.length === (tries < 40 ? n : 1)) break;
        if (wrong.every(({ i: j }) => Math.abs(i - j) > 1))
          wrong.push({ i, colour: roll.one([...new Set(unit)].filter((c) => c !== at(unit, i))) });
      }
      const seen = line.map((id, i) => wrong.find((one) => one.i === i)?.colour ?? id);
      if (tries > 80 || repairs(seen, wrong.length).size === 1) return { unit, long, wrong };
    }
  },
  // Stepping stones: hop across on the right shapes.
  stones({ roll, level, big }) {
    const form = formOf(roll, level, big),
      shapes = roll.mix(SHAPES),
      unit = unitOf(form, shapes),
      rows = big ? 3 : 2,
      long = big ? 6 + Math.min(1, level) : 4;
    return {
      unit,
      grid: Array.from({ length: long }, (_, i) =>
        roll.mix([at(unit, i), ...roll.mix(shapes.filter((s) => s !== at(unit, i)))].slice(0, rows)),
      ),
    };
  },
  // His own: any three friends, and the parade does it again and again.
  own: ({ roll }) => ({ friends: roll.mix(FRIENDS).slice(0, 6) }),
};

export function planShow(show, big, luck = 0) {
  const level = levelOf(show, big);
  return actsOf(show, luck).map((kind, i) => ({
    kind,
    ...ACT[kind]({ roll: dice((show + luck) * 97 + i * 13 + (big ? 7 : 3)), level, big }),
  }));
}

// ---- keeping his place ---------------------------------------------------------------------
export const newShow = (show = 1, own = {}) => ({ version: 1, show, stop: 0, there: false, own });
const validOwn = (own) =>
  Object.fromEntries(
    Object.entries(own && typeof own === 'object' ? own : {}).filter(
      ([n, list]) =>
        /^[0-4]$/.test(n) && Array.isArray(list) && list.length === OWN_SIZE && list.every((id) => FRIENDS.includes(id)),
    ),
  );
export function readShow(id, storage) {
  try {
    const { version, show, stop, there, own } = JSON.parse((storage ?? globalThis.localStorage).getItem(key(id)));
    if (version !== 1 || !Number.isSafeInteger(show) || show < 1 || show > 1e6 || typeof there !== 'boolean') return newShow();
    if (!Number.isInteger(stop) || stop < 0 || stop > STOPS) return newShow(show);
    return { version, show, stop, there, own: validOwn(own) };
  } catch {
    return newShow();
  }
}
export function writeShow(id, record, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
