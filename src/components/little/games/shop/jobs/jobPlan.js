import { dice, takeTurns } from '../../../../../data/dice.js';
import { GOODS } from '../shopPlan.js';
// The other work in a shop. Pure: when there is some, what is asked, and what is right.
// scales: make both sides weigh the same. shelf: everything to its own place.
// gift: a present just like the one in the picture. bags: the same for everybody.
// make: an ice cream, a cake or a tower from layers: Askia copies one, Amari goes on with the pattern.
export const JOBS = Object.freeze(['scales', 'gift', 'make', 'bags', 'shelf']);

// Every other visit is a job: first a customer, then a job. The very first day starts with customers only.
export const isJob = ({ day, today }) => day > 1 && today % 2 === 1;
// How many jobs there were before this one. A day of five or of four has two.
const before = ({ day, today }) => (day - 2) * 2 + (today - 1) / 2;
// `luck`: where he stands in the line of customers and jobs.
export const jobKind = (save, luck = 0) => takeTurns(JOBS, before(save) + luck, 1)[0];

// Amari's shop has ten levels, his jobs have three.
export const jobLevel = (level) => Math.min(2, Math.floor(level / 3));
const between = (roll, low, high) => low + roll.below(high - low + 1);

function scales({ little, level, roll, stock }) {
  const good = roll.one(stock);
  if (little) {
    // Sometimes there are too few on his side, and sometimes too many.
    const side = between(roll, 2, 4),
      there = roll.next() < 0.5 ? 0 : side + between(roll, 1, 2);
    return { good, side, there, have: Math.max(side + 1, there), blocks: null };
  }
  // The weights with their numbers: what is missing until both sides are the same?
  const all = level === 0 ? between(roll, 6, 10) : level === 1 ? between(roll, 11, 20) : between(roll, 14, 20),
    there = level === 0 ? between(roll, 1, 3) : between(roll, 3, Math.min(9, all - 4)),
    left = all - there,
    can = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => left - n >= 1 && left - n <= 10 && n !== left - n);
  // Two different weights make it, so that there is something to work out. One of the others is a trap.
  const a = roll.one(can),
    b = left - a;
  const others = roll.mix([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n !== a && n !== b && n !== left));
  return { good, side: all, there, blocks: roll.mix([a, b, ...others.slice(0, level === 0 ? 1 : 2)]) };
}

const PRICES = [
  { step: 100, low: 1, high: 9 },
  { step: 50, low: 1, high: 12 },
  { step: 10, low: 11, high: 49 },
];
function shelf({ little, level, roll, stock }) {
  if (little) {
    const kinds = roll.mix(stock).slice(0, 3);
    let box = roll.mix([...kinds, ...kinds]);
    // Never three lots of twins: that would be done already.
    if (box.every((one, i) => i % 2 || one === box[i + 1])) box = [box[1], box[2], box[3], box[4], box[5], box[0]];
    return { places: kinds, box };
  }
  // From cheap to dear.
  const n = level === 0 ? 3 : 4,
    { step, low, high } = PRICES[level],
    prices = roll
      .mix(Array.from({ length: high - low + 1 }, (_, i) => (low + i) * step))
      .slice(0, n)
      .sort((a, b) => a - b),
    goods = roll.mix(stock).slice(0, n);
  let order = roll.mix(prices.map((_, i) => i));
  if (order.every((one, i) => one === i)) order = order.reverse();
  return { places: prices, box: order.map((i) => ({ good: goods[i], cost: prices[i] })) };
}

export const PAPER = Object.freeze(['red', 'blue', 'yellow', 'green', 'purple']);
export const SHAPES = Object.freeze(['star', 'heart', 'circle', 'square']);
function gift({ little, roll }) {
  const many = little ? 3 : 4,
    choices = {
      paper: roll.mix([...PAPER]).slice(0, many),
      shape: roll.mix([...SHAPES]).slice(0, little ? 3 : 4),
      bow: roll.mix([...PAPER]).slice(0, many),
    };
  const paper = roll.one(choices.paper),
    can = choices.bow.filter((one) => one !== paper);
  const want = { paper, shape: roll.one(choices.shape), bow: roll.one(can) };
  // Amari sees it first, and then has to remember it.
  return { want, choices, hide: !little };
}

function bags({ little, level, roll, stock }) {
  const n = little ? between(roll, 2, 3) : level === 0 ? 3 : between(roll, 3, 4),
    each = little
      ? between(roll, 1, 2) + (n === 2 ? 1 : 0)
      : level === 0
        ? between(roll, 2, 3)
        : between(roll, 3, n === 4 ? 4 : 5);
  // `place`: where the right number stands among the three.
  return { good: roll.one(stock), n, each, ask: !little, place: roll.below(Math.min(3, each)) };
}

// Amari's patterns, one for each level and a little more: which layer is which.
export const PATTERNS = Object.freeze([
  ['01', '001'],
  ['012', '011', '001'],
  ['0121', '0012', '0112'],
]);
export const GIVEN = 5;
export const LAYERS = 8;
function make({ little, level, roll }) {
  const colours = roll.mix([...PAPER]);
  if (little) {
    // Three or four layers from three colours, and never the same one twice running.
    const n = between(roll, 3, 4),
      want = [roll.below(3)];
    while (want.length < n) want.push((want.at(-1) + 1 + roll.below(2)) % 3);
    return { want: want.map((i) => colours[i]), given: 0, choices: roll.mix(colours.slice(0, 3)) };
  }
  const part = roll.one(PATTERNS[level]),
    want = Array.from({ length: LAYERS }, (_, i) => colours[+part[i % part.length]]);
  return { want, given: GIVEN, choices: roll.mix(colours.slice(0, 3)) };
}

const MAKE = { scales, shelf, gift, bags, make };
// The same place in the same day always gives the same job.
export function planJob(save, big, kind = jobKind(save), luck = 0) {
  const roll = dice((save.served + luck) * 7919 + save.day * 131 + 17),
    stock = GOODS[save.shop].slice(0, save.stock[save.shop]);
  return { kind, plan: MAKE[kind]({ little: !big, level: big ? jobLevel(save.level) : 0, roll, stock }) };
}
// Done: the day moves on. What the customers ask for does not get harder or easier by it.
export const jobDone = (save) => ({ ...save, served: save.served + 1, today: save.today + 1 });
