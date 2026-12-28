import { dice } from '../../../../data/dice.js';
// The park's jobs that take turns. Pure: which ones today, what is asked, and what is right.
// feed, wash, count: in the park itself. hide: listen and look. photo: a picture of just so many.
// family: each baby to its mum. vet: the right plaster on every sore spot.
export const KINDS = Object.freeze(['feed', 'hide', 'photo', 'wash', 'vet', 'family', 'count']);
export const isScene = (kind) => ['hide', 'photo', 'family', 'vet'].includes(kind);
export const FILLING = 10; // days on which somebody new moves in, so that only two other jobs fit

// All seven come by before one comes again, and any six in a row are different: never the same on two days running.
function bag(before, seed) {
  const roll = dice(seed),
    left = [...KINDS];
  return KINDS.map((_, i) => {
    const late = before.slice(i + 2),
      one = roll.one(left.filter((kind) => !late.includes(kind)));
    left.splice(left.indexOf(one), 1);
    return one;
  });
}
export function kindsOf(day, many) {
  const before = Math.min(day - 1, FILLING) * 2 + Math.max(0, day - 1 - FILLING) * 3,
    from = Math.floor(before / KINDS.length) * KINDS.length;
  let now = [...KINDS];
  for (let round = 1; round * KINDS.length <= from; round += 1) now = bag(now, round * 11 + 3);
  return [...now, ...bag(now, (from / KINDS.length + 1) * 11 + 3)].slice(before - from, before - from + many);
}
// Where a job can be: nobody hides behind a tree on the ice, and a turtle's mum does not stay with her babies.
export const fits = (kind, { ground, id }) =>
  kind === 'hide' ? !['ice', 'sea'].includes(ground) : kind === 'family' ? ground !== 'sea' && id !== 'turtle' : true;

const between = (r, low, high) => low + Math.floor(r() * (high - low + 1));

// ---- hide and seek -------------------------------------------------------------------------------------------------
export const HIDES = Object.freeze(['tree', 'rock', 'bush']);
function hide({ mix, little, level }) {
  const all = HIDES.flatMap((what) => ['big', 'small'].map((size) => ({ what, size }))),
    places = little ? mix(HIDES.map((what) => ({ what, size: 'big' }))) : level ? mix(all) : mix(all).slice(0, 5);
  const rounds = mix(places.map((_, i) => i))
    .slice(0, little ? 2 : 3)
    .map((at, i) => ({ at, clue: little ? 'what' : level === 2 || (level === 1 && i) ? 'not' : 'both' }));
  return { places, rounds };
}

// ---- photos ----------------------------------------------------------------------------------------------------------
const GROUPS = [
  [2, 3, 4],
  [2, 3, 5],
  [1, 4, 5],
];
function photo({ r, mix, little, level }) {
  const groups = mix(little ? [1, 2, 3] : GROUPS[level]);
  return {
    groups,
    asks: mix(groups).map((n) => {
      const a = level && n > 1 ? between(r, 1, n - 1) : 0;
      return { n, sum: !little && a ? [a, '+', n - a] : null };
    }),
  };
}

// ---- mums and babies ---------------------------------------------------------------------------------------------------
function family({ mix, little, level, pool }) {
  const who = mix(pool).slice(0, little || !level ? 3 : 4),
    turn = who.length > 3 ? 2 : 1;
  // Nobody starts in front of their own mum.
  return { who, babies: who.map((_, i) => who[(i + turn) % who.length]) };
}

// ---- the vet -----------------------------------------------------------------------------------------------------------
export const SHAPES = Object.freeze(['star', 'circle', 'square']);
export const sumOf = ([a, op, b]) => (op === '+' ? a + b : a - b);
function vet({ r, mix, little, level }) {
  if (little) return { spots: mix(SHAPES).map((is) => ({ is, sum: null })) };
  const top = level ? 10 : 6,
    n = level ? 4 : 3;
  return {
    spots: mix(Array.from({ length: top - 1 }, (_, i) => i + 2))
      .slice(0, n)
      .map((is, i) => {
        const less = level === 2 && i % 2 && is < 10,
          b = less ? between(r, 1, 10 - is) : between(r, 1, is - 1);
        return { is, sum: less ? [is + b, '−', b] : [is - b, '+', b] };
      }),
  };
}
export const SCENES = { hide, photo, family, vet };
