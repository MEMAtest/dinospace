import { dice, takeTurns } from '../../../../data/dice.js';
import { KINDS, choices, factsOf, isNew, learn } from '../garagePlan.js';

// The German Garage helps the town: which job comes next, and what happens in it. Pure.
// load: so many bananas for the lorry. drive: links, rechts, geradeaus to the zoo.
// balloons: a red one for the cat. call: the cars with these numbers may go.
export const JOBS = Object.freeze(['load', 'drive', 'balloons', 'call']);
export const ROUNDS = 3;
export const TOP = 2;
export const jobOf = (n, luck = 0) => takeTurns(JOBS, n + luck, 1)[0];

const wordsOf = (kind) => Object.keys(KINDS[kind]);
// Words for one job: at most `fresh` new ones, and of the others the ones he knows least.
function deck(words, kind, many, roll, { fresh = 1, from = wordsOf(kind) } = {}) {
  const known = roll.mix(from.filter((word) => words[word])).sort((a, b) => words[a] - words[b]),
    news = from.filter((word) => !words[word]),
    few = known.length + fresh < many ? many - known.length : fresh;
  return roll.mix([...news.slice(0, few), ...known].slice(0, many));
}
const numbers = (low, high) => wordsOf('number').slice(low - 1, high);

// ---- load ------------------------------------------------------------------------------------------------------------
// The little one hears a few; the big one says himself when it is enough, and at the top there are two things on the list.
const HEAPS = { little: [[1, 3], [1, 4], [2, 5]], big: [[2, 5], [4, 8], [2, 5]] }; // prettier-ignore
function load({ little, level, roll, words }) {
  const [low, high] = HEAPS[little ? 'little' : 'big'][level],
    two = !little && level === TOP ? 2 : 1,
    foods = deck(words, 'food', ROUNDS * two, roll),
    many = roll.mix(numbers(low, high)),
    crates = little ? 2 + Math.min(1, level) : 3 + Math.min(1, level);
  return Array.from({ length: ROUNDS }, (_, r) => {
    const orders = Array.from({ length: two }, (__, i) => ({
        food: foods[r * two + i],
        number: many[(r * two + i) % many.length],
      })),
      asked = orders.map(({ food }) => food),
      rest = roll.mix(wordsOf('food').filter((food) => !asked.includes(food)));
    // The little one has nothing to decide but the food: his lorry goes by itself when it is full.
    return { orders, crates: roll.mix([...asked, ...rest].slice(0, crates)), stops: !little };
  });
}

// ---- drive -----------------------------------------------------------------------------------------------------------
export const WAYS = Object.freeze(['Links', 'Geradeaus', 'Rechts']);
const TURN = { Links: 1, Geradeaus: 0, Rechts: -1 };
// Four ways the car can look: away from him, then each time a quarter to the left.
const STEP = [[0, -1], [-1, 0], [0, 1], [1, 0]]; // prettier-ignore
export const turned = (look, way) => (look + TURN[way] + 4) % 4;
export const stepOf = (look) => STEP[look];
// Where he passes. The car starts below the crossing [0, 0].
export function placesOf(ways) {
  let look = 0,
    at = [0, 0];
  const out = [at];
  for (const way of ways) {
    look = turned(look, way);
    at = [at[0] + STEP[look][0], at[1] + STEP[look][1]];
    out.push(at);
  }
  return out;
}
const free = (ways) => {
  const all = [[0, 1], ...placesOf(ways)].map(String);
  return new Set(all).size === all.length;
};
function drive({ little, level, roll, words }) {
  const many = little ? 2 + (level === TOP) : 3 + (level > 0),
    places = deck(words, 'place', ROUNDS, roll);
  return places.map((to) => {
    let ways;
    do ways = Array.from({ length: many }, () => roll.one(WAYS));
    while (!free(ways) || new Set(ways).size < 2);
    return {
      to,
      ways,
      // For the little one a way that is closed makes it easier at first.
      open: ways.map((way) => {
        if (!little || level) return [...WAYS];
        const other = closeTo(way, roll);
        return WAYS.filter((one) => one === way || one === other);
      }),
      // At the top he hears two at once.
      at: !little && level === TOP ? 2 : 1,
    };
  });
}
const closeTo = (way, roll) => (way === 'Geradeaus' ? roll.one(['Links', 'Rechts']) : way === 'Links' ? 'Rechts' : 'Links');

// ---- balloons --------------------------------------------------------------------------------------------------------
function balloons({ little, level, roll, words }) {
  const friends = little ? 3 : 3 + Math.min(1, level),
    tints = little ? 2 + Math.min(1, level) : 3 + Math.min(1, level),
    whos = deck(words, 'friend', ROUNDS, roll),
    colours = deck(words, 'colour', ROUNDS, roll);
  return whos.map((who, i) => ({
    who,
    colour: colours[i],
    friends: choices(who, friends, roll.next),
    colours: choices(colours[i], tints, roll.next),
    // The big one hears both at once, the little one first the colour and then the friend.
    both: !little,
  }));
}

// ---- call ------------------------------------------------------------------------------------------------------------
const CARS = {
  little: [{ cars: 3, top: 3, calls: 2, at: 1 }, { cars: 3, top: 4, calls: 2, at: 1 }, { cars: 4, top: 5, calls: 2, at: 1 }], // prettier-ignore
  big: [{ cars: 4, top: 6, calls: 2, at: 2 }, { cars: 5, top: 10, calls: 3, at: 3 }, { cars: 5, top: 10, calls: 4, at: 4 }], // prettier-ignore
};
function call({ little, level, roll, words }) {
  const { cars, top, calls, at } = CARS[little ? 'little' : 'big'][level];
  return Array.from({ length: ROUNDS }, () => {
    const called = deck(words, 'number', calls, roll, { from: numbers(1, top) }),
      rest = roll.mix(numbers(1, top).filter((word) => !called.includes(word))).slice(0, cars - calls),
      paint = roll.mix(['Rot', 'Blau', 'Gelb', 'Grün', 'Lila', 'Orange']);
    return { called, at, cars: roll.mix([...called, ...rest]).map((number, i) => ({ number, colour: paint[i] })) };
  });
}

const MAKE = { load, drive, balloons, call };
export const planJob = (kind, { little, level, seed, words = {} }) => ({
  kind,
  little,
  level,
  rounds: MAKE[kind]({ little, level, words, roll: dice(seed) }),
});
export const countOf = (word) => factsOf(word).n;

// ---- the save, inside the save of the garage ------------------------------------------------------------------------
// `jobs`: how many he has done. `skill`: 0 to 2. `run`: easy ones, or hard ones, in a row. `learned`: { word: right at once }.
export function finishJob(save, misses, learned = {}) {
  const good = misses < 2,
    was = save.run ?? 0,
    run = good ? Math.max(0, was) + 1 : misses > 4 ? Math.min(0, was) - 1 : 0,
    up = run >= 2 ? 1 : run <= -2 ? -1 : 0;
  return {
    ...save,
    words: Object.entries(learned).reduce((words, [word, ok]) => learn(words, word, ok && !isNew(save, word)), save.words),
    jobs: (save.jobs ?? 0) + 1,
    skill: Math.max(0, Math.min(TOP, (save.skill ?? 0) + up)),
    run: up ? 0 : run,
  };
}
