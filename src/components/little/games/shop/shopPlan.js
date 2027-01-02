import { takeTurns } from '../../../../data/dice.js';
import { MONEY, coinsFor, dice, pick, shuffled, sum } from './money.js';

// Who comes shopping, and what they may wear on their heads.
export const PETS = Object.freeze(['cat', 'dog', 'bunny', 'chick', 'panda', 'fox', 'cow', 'frog', 'bear', 'pig', 'sheep', 'mouse', 'hen', 'owl', 'duck', 'dino']);
export const HATS = Object.freeze([null, 'bow', null, 'straw', 'party', null, 'cap', 'flower']);

// Six things to sell in each shop, in the order they arrive.
export const GOODS = Object.freeze({
  fruit: ['apple', 'banana', 'strawberry', 'orange', 'grapes', 'melon'],
  toys: ['ball', 'teddy', 'car', 'duck', 'drum', 'robot'],
  bakery: ['cupcake', 'loaf', 'doughnut', 'biscuit', 'pretzel', 'cake'],
  space: ['rocket', 'planet', 'star', 'saucer', 'helmet', 'alien'],
  dino: ['egg', 'bone', 'dinosaur', 'fossil', 'leaf', 'volcano'],
  ices: ['cone', 'lolly', 'shake', 'jelly', 'waffle', 'sundae'],
  garden: ['sunflower', 'cactus', 'can', 'tulip', 'windmill', 'gnome'],
});
export const SHOPS = Object.freeze(Object.keys(GOODS));
export const DECOR = Object.freeze(['bunting', 'plant', 'lamps', 'balloons', 'clock', 'fish']);
export const PAINTS = 6;
export const SHELF = 6;
export const firstStock = (big) => (big ? 4 : 3);
export const perDay = (day, big) => (day === 1 ? 3 : big ? 5 : 4);

// Askia: how many of the same thing, and how many kinds of coin to match.
export const LITTLE_COINS = Object.freeze([100, 50, 200]);
export const LITTLE_LEVELS = Object.freeze([
  { few: 1, many: 1, shapes: 1 },
  { few: 1, many: 2, shapes: 2 },
  { few: 2, many: 3, shapes: 2 },
  { few: 2, many: 4, shapes: 3 },
  { few: 3, many: 5, shapes: 3 },
]);

// Amari: real shop money. He starts with whole pounds, then prices with 50p,
// then any ten pence, then five. Finding the change is the heart of it: the
// customer hands over a note and he counts up from the price. Each level opens
// with its own new idea, and every price and coin is a multiple of `step`.
export const BIG_LEVELS = Object.freeze([
  { kinds: ['pay', 'change', 'change'], step: 100, low: 100, high: 600, coins: [100, 200], give: [500, 1000] },
  { kinds: ['change', 'cheaper', 'change', 'pay'], step: 100, low: 100, high: 900, coins: [100, 200], give: [500, 1000] },
  { kinds: ['add', 'change', 'add', 'change'], step: 100, low: 100, high: 600, coins: [100, 200, 500], give: [500, 1000] },
  { kinds: ['change', 'pay', 'change', 'cheaper'], step: 50, low: 150, high: 450, coins: [50, 100, 200], give: [500] },
  { kinds: ['afford', 'change', 'pay', 'change'], step: 50, low: 100, high: 600, coins: [50, 100, 200], give: [500, 1000] },
  { kinds: ['change', 'add', 'change', 'cheaper'], step: 50, low: 150, high: 850, coins: [50, 100, 200, 500], give: [500, 1000] },
  { kinds: ['pay', 'change', 'pay', 'change'], step: 10, low: 110, high: 490, coins: [10, 20, 50, 100, 200], give: [500] },
  { kinds: ['change', 'cheaper', 'change', 'afford'], step: 10, low: 110, high: 890, coins: [10, 20, 50, 100, 200], give: [500, 1000] },
  { kinds: ['add', 'change', 'pay', 'change'], step: 10, low: 110, high: 490, coins: [10, 20, 50, 100, 200], give: [500] },
  { kinds: ['change', 'afford', 'change', 'pay'], step: 5, low: 105, high: 895, coins: [5, 10, 50, 100, 200], give: [500, 1000] },
]);
export const levelsFor = (big) => (big ? BIG_LEVELS : LITTLE_LEVELS);

// One price for each thing on the shelf, all different, the same all day.
export function pricesFor(level, shop, day) {
  const { step, low, high } = BIG_LEVELS[level];
  const roll = dice(day * 97 + level * 13 + SHOPS.indexOf(shop) * 1009 + 5);
  const steps = Array.from({ length: (Math.floor(high / step) - Math.ceil(low / step)) + 1 }, (_, i) => (Math.ceil(low / step) + i) * step);
  // Spread along the range, so there is always something cheap and something dear.
  const size = steps.length / SHELF, spread = Array.from({ length: SHELF }, (_, i) => pick(roll, steps.slice(Math.floor(i * size), Math.floor((i + 1) * size))));
  // The things a new shop opens with get cheap and dear prices too.
  const [a, b, c, d, e, f] = spread;
  return [...shuffled(roll, [a, c, d, f]), ...shuffled(roll, [b, e])];
}

// Nobody can guess who comes next, and nobody comes back before most of the others have been.
const line = new Map();
export function petFor(served) {
  if (!line.has(served)) line.set(served, takeTurns(PETS, served, 1)[0]);
  return line.get(served);
}
export const hatFor = (served) => pick(dice(served * 211 + 17), HATS);

// The next customer. The same place in the same day always gives the same one,
// so closing the app in the middle changes nothing.
export function makeCustomer({ big, level, atLevel = 0, shop, stock, day, served }) {
  const roll = dice(served * 7919 + day * 31 + 11), all = Array.from({ length: stock }, (_, i) => i), names = GOODS[shop];
  // Everything on the shelf takes its turn, and never twice running.
  const turn = (n) => shuffled(dice(n * 613 + stock), all), block = Math.floor(served / stock), order = turn(block);
  if (block && turn(block - 1).at(-1) === order[0]) [order[0], order[1]] = [order[1], order[0]];
  const want = order[served % stock];
  const pet = petFor(served);
  if (!big) {
    const { few, many, shapes } = LITTLE_LEVELS[level], n = few + Math.floor(roll() * (many - few + 1)), coins = LITTLE_COINS.slice(0, shapes);
    return { kind: 'match', pet, wants: Array(n).fill(names[want]), coins, slots: Array(n).fill(coins[Math.floor(roll() * shapes)]) };
  }
  const plan = BIG_LEVELS[level], prices = pricesFor(level, shop, day), cost = (i) => prices[i];
  const base = { pet, coins: plan.coins, tags: Object.fromEntries(names.map((name, i) => [name, prices[i]])) };
  // A level opens with its own new idea. Once he has had them all they come mixed.
  const turn2 = Math.floor(atLevel / plan.kinds.length), kinds = turn2 ? shuffled(dice(turn2 * 53 + level), plan.kinds) : plan.kinds;
  const kind = kinds[atLevel % kinds.length];
  if (kind === 'change') {
    const can = shuffled(roll, all).filter((i) => cost(i) < Math.max(...plan.give)), i = can.includes(want) ? want : can[0];
    if (i !== undefined) { const given = plan.give.find((coin) => coin > cost(i)); return { ...base, kind, wants: [names[i]], total: cost(i), given, target: given - cost(i) }; }
  }
  if (kind === 'add') {
    const other = pick(roll, all.filter((i) => i !== want)), total = cost(want) + cost(other);
    return { ...base, kind, wants: [names[want], names[other]], total, target: total };
  }
  if (kind === 'cheaper') {
    const other = pick(roll, all.filter((i) => i !== want)), low = cost(want) < cost(other) ? want : other;
    return { ...base, kind, wants: [names[low]], options: [names[want], names[other]], total: cost(low), target: 0 };
  }
  if (kind === 'afford') {
    // Enough for at least one thing, and too little for at least one other.
    const order = [...all].sort((a, b) => cost(a) - cost(b)), k = Math.floor(roll() * (order.length - 1));
    const from = cost(order[k]), to = cost(order[k + 1]) - plan.step, money = from + Math.floor(roll() * ((to - from) / plan.step + 1)) * plan.step;
    return { ...base, kind, wants: [], money: coinsFor(money, MONEY), total: money, target: 0 };
  }
  return { ...base, kind: 'pay', wants: [names[want]], total: cost(want), target: cost(want) };
}

// ---- one customer, from "please" to "thank you" -----------------------
export const newRound = (customer) => ({ customer, bag: [], paid: [], phase: 'serve', stuck: 0, wrong: 0 });

// What may still go into the bag.
export function wanted({ customer, bag }) {
  if (customer.kind === 'afford') { const money = sum(customer.money); return bag.length ? [] : Object.keys(customer.tags).filter((name) => customer.tags[name] <= money); }
  const left = [...customer.wants];
  for (const name of bag) left.splice(left.indexOf(name), 1);
  return left;
}
const slip = (round) => ({ ...round, stuck: round.stuck + 1, wrong: round.wrong + 1 });
export function serve(round, name) {
  if (round.phase !== 'serve') return { round, ok: false, idle: true };
  if (!wanted(round).includes(name)) return { round: slip(round), ok: false };
  const next = { ...round, bag: [...round.bag, name] }, full = next.customer.kind === 'afford' || !wanted(next).length;
  if (!full) return { round: next, ok: true, full };
  return { round: { ...next, stuck: 0, phase: ['cheaper', 'afford'].includes(next.customer.kind) ? 'done' : 'pay' }, ok: true, full };
}

// The coins Askia still has to match, or the pence Amari still has to find.
export function slotsLeft({ customer, paid }) {
  const left = [...customer.slots];
  for (const coin of paid) left.splice(left.indexOf(coin), 1);
  return left;
}
export const leftToPay = (round) => round.customer.target - sum(round.paid);
export function pay(round, coin) {
  if (round.phase !== 'pay') return { round, ok: false, idle: true };
  const little = round.customer.kind === 'match', fits = little ? slotsLeft(round).includes(coin) : coin <= leftToPay(round);
  if (!fits || !round.customer.coins.includes(coin)) return { round: slip(round), ok: false };
  const next = { ...round, paid: [...round.paid, coin] }, done = little ? !slotsLeft(next).length : leftToPay(next) === 0;
  return { round: done ? { ...next, phase: 'done' } : next, ok: true, done };
}
export const takeBack = (round) => (round.phase === 'pay' && round.paid.length ? { ...round, paid: round.paid.slice(0, -1) } : round);

// The next right thing to do. Following it always finishes the round.
export function nextStep(round, stocked = null) {
  if (round.phase === 'serve') { const can = wanted(round).filter((name) => !stocked || stocked.includes(name)); return can.length ? { good: can[0] } : null; }
  if (round.phase === 'pay') return { coin: round.customer.kind === 'match' ? slotsLeft(round)[0] : Math.max(...round.customer.coins.filter((coin) => coin <= leftToPay(round))) };
  return null;
}
// What this customer has paid the shop.
export const earned = ({ customer, bag }) => (customer.kind === 'match' ? sum(customer.slots) : customer.kind === 'afford' ? customer.tags[bag[0]] : customer.total);
// Help grows with each try: 1 the customer shows what is missing, 2 the
// things that cannot be right fade, 3 the right one shines.
export const hintLevel = ({ stuck }) => Math.min(3, stuck);

// ---- getting gently harder, or easier ---------------------------------
export function learn({ level, streak, atLevel }, { wrong, helped }, big) {
  const top = levelsFor(big).length - 1, stay = { level, streak, atLevel: atLevel + 1 };
  if (helped) return stay;
  if (wrong >= 3) return streak <= -1 && level > 0 ? { level: level - 1, streak: 0, atLevel: 0 } : { ...stay, streak: -1 };
  if (wrong >= 1) return { ...stay, streak: Math.max(0, streak) };
  return streak >= 3 && level < top ? { level: level + 1, streak: 0, atLevel: 0 } : { ...stay, streak: Math.min(3, Math.max(0, streak) + 1) };
}

// ---- what the takings can buy -----------------------------------------
// Always three pictures: something to sell, something pretty, a new shop,
// and pots of paint once everything else is bought.
export function treatsFor({ shop, open, stock, decor, paint, day = 1 }) {
  const goods = GOODS[shop].slice(stock[shop], stock[shop] + 1).map((id) => ({ type: 'good', id }));
  const roll = dice(day * 41 + 9), some = (list) => shuffled(roll, list);
  const pretty = some(DECOR.filter((id) => !decor[shop].includes(id))).map((id) => ({ type: 'decor', id }));
  const shops = some(SHOPS.filter((id) => !open.includes(id))).map((id) => ({ type: 'shop', id }));
  const paints = some(Array.from({ length: PAINTS - 1 }, (_, i) => (paint[shop] + 1 + i) % PAINTS)).map((id) => ({ type: 'paint', id }));
  const out = [...goods, ...pretty.slice(0, 1), ...shops.slice(0, 1)];
  for (const more of [...pretty.slice(1), ...shops.slice(1), ...paints]) if (out.length < 3) out.push(more);
  return out;
}
