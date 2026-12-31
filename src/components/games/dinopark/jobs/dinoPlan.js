import { takeTurns } from '../../../../data/dice.js';
// The jobs of Dino Park that take turns. Pure: which ones today, what is asked, and what is right.
// find, feed, dig: the first three. babies: ride round and fetch them. eggs, bridge, line: in a place of their own.
export const OTHERS = Object.freeze(['eggs', 'babies', 'feed', 'bridge', 'dig', 'line']);
export const ALL = Object.freeze(['find', ...OTHERS]);
export const isScene = (kind) => ['eggs', 'bridge', 'line'].includes(kind);
// While somebody is still lost, every day begins with a search. After that all seven take turns.
export const kindsOf = (day, away, many, luck = 0) =>
  away
    ? ['find', ...takeTurns(OTHERS, (day - 1) * (many - 1) + luck, many - 1)]
    : takeTurns(ALL, (day - 1) * many + luck, many);

const between = (random, low, high) => low + Math.floor(random() * (high - low + 1));
const some = (mix, low, high, n) => mix(Array.from({ length: high - low + 1 }, (_, i) => low + i)).slice(0, n);

// ---- eggs: each one to its own nest ----------------------------------------------------------------------------------
export const COATS = Object.freeze(['red', 'blue', 'yellow', 'green']);
export const WORDS = Object.freeze('zero one two three four five six seven eight nine ten eleven twelve'.split(' '));
function eggs({ little, level, mix }) {
  const nests = little
      ? mix(COATS).slice(0, 3)
      : level === 0
        ? some(mix, 1, 6, 3)
        : some(mix, level === 1 ? 2 : 4, level === 1 ? 10 : 12, 4),
    turn = nests.length > 3 ? 2 : 1;
  // No egg lies in front of its own nest.
  return { nests, eggs: nests.map((_, i) => nests[(i + turn) % nests.length]) };
}

// ---- the bridge: a log for every gap ---------------------------------------------------------------------------------
// `laid`: how long the part is that is there still. The gap is what is missing to `long`.
const GAPS = [
  [2, 4, 6],
  [2, 5, 7],
  [3, 5, 8],
  [3, 6, 8],
  [2, 5, 8],
];
function bridge({ little, level, mix }) {
  const long = little ? 6 : 10,
    gaps = little ? mix([1, 3, 5]) : level === 0 ? mix(mix(GAPS)[0]) : some(mix, 1, 9, 3),
    spare = !little && level === 2 ? some(mix, 1, 9, 9).find((n) => !gaps.includes(n)) : null;
  return { long, laid: gaps.map((gap) => long - gap), logs: mix(spare ? [...gaps, spare] : gaps) };
}

// ---- in a line: from small to big, or from big to small --------------------------------------------------------------
function line({ little, level, mix, random }) {
  const n = little ? 3 : level === 0 ? 4 : 5;
  let sizes = mix(Array.from({ length: n }, (_, i) => i));
  if (sizes.every((one, i) => !i || one > sizes[i - 1])) sizes = sizes.reverse();
  return { sizes, down: !little && level > 0 && random() < 0.5 };
}

// ---- the babies that ran away ----------------------------------------------------------------------------------------
function babies({ little, level, mix, random }) {
  const n = little ? between(random, 3, 4) : level === 0 ? 4 : 5;
  if (little) return { want: n, tags: null };
  if (level === 0) return { want: n, tags: some(mix, 1, 10, n) };
  if (level === 1) return { want: n, tags: some(mix, 5, 20, n) };
  // Numbers that are easy to mix up: 24 and 42.
  const a = between(random, 1, 4),
    b = between(random, a + 1, 9),
    pair = [a * 10 + b, b * 10 + a];
  return {
    want: n,
    tags: mix([
      ...pair,
      ...some(mix, 11, 99, 9)
        .filter((one) => !pair.includes(one))
        .slice(0, n - 2),
    ]),
  };
}
export const MAKE = Object.freeze({ eggs, bridge, line, babies });

// ---- a saved job that makes no sense is not used ---------------------------------------------------------------------
const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high,
  list = (v, low, high, ok) => Array.isArray(v) && whole(v.length, low, high) && v.every(ok) && new Set(v).size === v.length,
  same = (a, b) => a.length === b.length && a.every((one) => b.includes(one));
// How far he had come in one of them (`keep()`).
const inside = (v, all) => Array.isArray(v) && new Set(v).size === v.length && v.every((one) => all.includes(one));
export const KEPT = Object.freeze({
  eggs: (j, part) => inside(part?.safe, j.nests) && inside(part.open, part.safe) && part.open.length < j.nests.length,
  bridge: (j, part) => whole(part, 1, j.laid.length - 1),
  line: (j, part) => whole(part, 1, j.sizes.length - 1),
  babies: (j, part) => whole(part, 1, j.want),
});
export const GOOD = Object.freeze({
  eggs: (j) =>
    (list(j.nests, 3, 4, (one) => COATS.includes(one)) || list(j.nests, 3, 4, (one) => whole(one, 1, 12))) &&
    list(j.eggs, 3, 4, () => true) &&
    same(j.eggs, j.nests),
  bridge: (j) =>
    [6, 10].includes(j.long) &&
    list(j.laid, 3, 3, (n) => whole(n, 1, j.long - 1)) &&
    list(j.logs, 3, 4, (n) => whole(n, 1, j.long - 1)) &&
    j.laid.every((n) => j.logs.includes(j.long - n)),
  line: (j) => list(j.sizes, 3, 5, (n) => whole(n, 0, j.sizes.length - 1)) && typeof j.down === 'boolean',
  babies: (j) => whole(j.want, 3, 5) && (j.tags === null || list(j.tags, j.want, j.want, (n) => whole(n, 1, 99))),
});
