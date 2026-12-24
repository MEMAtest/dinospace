import assert from 'node:assert/strict';
import test from 'node:test';
import { BIG_LEVELS, GOODS, LITTLE_LEVELS, SHOPS, nextStep } from '../src/components/little/games/shop/shopPlan.js';
import { MOST, ROUND, activeOf, choose, coinsForPay, money, newTurn, nextTurn, notesFor, priceList, ready, roundWon, scan, unchoose, wantedNow } from '../src/components/little/games/shop/togetherPlan.js';
import { PAIR_SAY, TOGETHER_LINES, TURN_SAY } from '../src/components/little/together/togetherWords.js';
import { SPOKEN_LINES } from '../src/data/spokenLines.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const boys = (a = 0, b = 0) => ({ amari: { level: a, day: 3 }, askia: { level: b, day: 2 } });
const listFor = (state, who, shop = 'fruit', stock = 4) => priceList({ keeper: state.keeper, shop, stock, ...who });

// One whole customer, always doing the right thing.
function serveOne(state, who, names, shop = 'fruit') {
  const tags = listFor(state, who, shop, 6), turns = [activeOf(state)];
  let at = state;
  for (const name of names) at = choose(at, name);
  at = ready(at);
  turns.push(activeOf(at));
  while (at.phase === 'find') { const made = scan(at, wantedNow(at)[0], tags, coinsForPay(at, who.amari)); assert.ok(made.ok); at = made.state; }
  let change = 0, steps = 0;
  while (at.phase !== 'done') {
    if (turns.at(-1) !== activeOf(at)) turns.push(activeOf(at));
    if (at.phase === 'change') change = at.round.customer.target;
    const made = money(at, nextStep(at.round).coin, who.amari);
    assert.ok(made.ok, `refused ${JSON.stringify(at.round)}`); at = made.state;
    assert.ok((steps += 1) < 80);
  }
  return { at, turns, change };
}

test('Askia asks and pays notes; Amari finds, then counts back the change', () => {
  const { at, turns, change } = serveOne(newTurn(), boys(), ['apple', 'banana']);
  assert.deepEqual(turns, ['askia', 'amari', 'askia', 'amari']);
  assert.ok(change > 0 && change <= 500);
  assert.equal(at.served, 1);
  assert.equal(activeOf(at), null);
});

test('swapped, Amari asks and pays exactly, and Askia finds', () => {
  const start = newTurn({ keeper: 'askia' });
  const { turns, change } = serveOne(start, boys(), ['apple', 'apple', 'banana']);
  assert.deepEqual(turns, ['amari', 'askia', 'amari']);
  assert.equal(change, 0);
});

test('every level, shop and order can always be finished', () => {
  const orders = [['apple'], ['banana', 'banana', 'banana'], ['melon', 'orange', 'grapes']];
  for (let level = 0; level < BIG_LEVELS.length; level += 1) for (const shop of SHOPS) for (const keeper of ['amari', 'askia']) for (const order of orders) {
    const names = order.map((name) => GOODS[shop][GOODS.fruit.indexOf(name)]);
    serveOne(newTurn({ keeper }), boys(level, level % LITTLE_LEVELS.length), names, shop);
  }
});

test('Amari reads prices at his level; Askia’s are one coin he knows', () => {
  for (let level = 0; level < BIG_LEVELS.length; level += 1) {
    const { low, high, step } = BIG_LEVELS[level];
    for (const value of Object.values(listFor({ keeper: 'amari' }, boys(level), 'toys', 6))) assert.ok(value >= low && value <= high && value % step === 0);
  }
  for (let level = 0; level < LITTLE_LEVELS.length; level += 1) for (const value of Object.values(listFor({ keeper: 'askia' }, boys(0, level), 'toys', 6))) assert.ok([100, 50, 200].slice(0, LITTLE_LEVELS[level].shapes).includes(value));
});

test('notes are always more than the price, by five pounds at most', () => {
  for (let total = 5; total <= 2900; total += 5) {
    const notes = notesFor(total), given = sum(notes);
    assert.ok(given > total && given - total <= 500, `${total}`);
    assert.ok(notes.length <= 3 && notes.every((n) => n === 500 || n === 1000));
  }
});

test('the order holds three, wrong moves change nothing but the help', () => {
  let at = newTurn();
  assert.equal(ready(at), at);
  at = choose(choose(at, 'apple'), 'banana');
  assert.deepEqual(unchoose(at, 0).order, ['banana']);
  at = choose(at, 'apple');
  assert.equal(at.order.length, MOST);
  assert.equal(at.phase, 'find');
  assert.equal(choose(at, 'apple'), at);
  const tags = listFor(at, boys()), bad = scan(at, 'orange', tags, []);
  assert.equal(bad.ok, false);
  assert.equal(bad.state.stuck, 1);
  assert.deepEqual(bad.state.bag, []);
  assert.equal(money(at, 100, boys().amari).idle, true);
});

test('a round is three customers, and swapping keeps the count', () => {
  let at = newTurn(), wins = 0;
  for (let i = 1; i <= ROUND * 2; i += 1) {
    at = serveOne(at, boys(), ['apple']).at;
    if (roundWon(at)) wins += 1;
    at = nextTurn(at, i % 2 === 0);
    assert.equal(at.served, i);
    assert.equal(at.phase, 'choose');
  }
  assert.equal(wins, 2);
});

test('the new lines are few, short and on the recording list', () => {
  const mine = [...Object.values(TURN_SAY), ...Object.values(PAIR_SAY)];
  assert.ok(mine.length <= 12 && sum(mine.map((l) => l.length)) <= 300);
  for (const line of TOGETHER_LINES) assert.ok(SPOKEN_LINES.includes(line));
});
