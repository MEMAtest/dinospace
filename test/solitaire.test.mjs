import assert from 'node:assert/strict';
import test from 'node:test';
import { DEALS } from '../src/components/games/solitaire/cardBank.js';
import { layCards } from '../src/components/games/solitaire/cardLayout.js';
import {
  KINDS,
  canFinish,
  cardsOf,
  deal,
  dice,
  finishStep,
  goesOn,
  isTable,
  isWon,
  move,
  turn,
} from '../src/components/games/solitaire/cardRules.js';
import { solveCards } from '../src/components/games/solitaire/cardSolve.js';
import { CARD_LINES } from '../src/components/games/solitaire/cardWords.js';
import {
  DAILY,
  dayNumber,
  finishGame,
  followWay,
  hintFrom,
  hintWords,
  keepGame,
  mendCards,
  newGame,
  putCard,
  readCards,
  takeBack,
  tapCard,
  today,
  turnCards,
  waiting,
  writeCards,
} from '../src/components/games/solitaire/solitairePlan.js';

const shelf = (start = {}) => {
  const all = new Map(Object.entries(start));
  return { all, getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)) };
};
const allCards = (t) =>
  [
    ...t.down.flat(),
    ...t.up.flat(),
    ...t.stock,
    ...t.waste,
    ...t.homes.flatMap((n, s) => Array.from({ length: n }, (_, r) => s * 13 + r)),
  ].sort((a, b) => a - b);
// Does what the hints say until every card is home.
function playOn(game) {
  let way = null;
  for (let n = 0; n < 900; n += 1) {
    if (isWon(game.kind, game.table)) return n;
    way ??= solveCards(game.kind, game.table).steps ?? null;
    const hint = hintFrom(game, way);
    assert.ok(hintWords(game, hint).length > 5);
    const next = hint.turn ? turnCards(game) : hint.back ? game : putCard(game, hint.card, hint.to);
    assert.notEqual(next, game, `hint ${JSON.stringify(hint)} can be done`);
    way = followWay(way, game.table, next.table);
    game = next;
  }
  return -1;
}

test('every deal has all its cards, and the rules never lose one', () => {
  KINDS.forEach((rules, kind) => {
    const full = cardsOf(rules).sort((a, b) => a - b);
    for (let seed = 1; seed < 30; seed += 1) {
      const random = dice(seed);
      let game = { ...newGame(kind, { random }) };
      assert.deepEqual(allCards(game.table), full);
      for (let n = 0; n < 120; n += 1) {
        const free = [game.table.waste.at(-1), ...game.table.up.flat()].filter((card) => card !== undefined);
        const next = random() < 0.4 ? turnCards(game) : tapCard(game, free[Math.floor(random() * free.length)]);
        assert.deepEqual(allCards(next.table), full);
        assert.ok(isTable(kind, next.table));
        game = next;
      }
    }
  });
});

test('red goes on black and one lower, a king goes on an empty place, and any card for the juniors', () => {
  const t = { down: [[], []], up: [[7], []], stock: [], waste: [], homes: [0, 0, 0, 0] }; // the eight of spades
  assert.equal(goesOn(1, t, 13 + 6, 0), true);
  assert.equal(goesOn(1, t, 26 + 6, 0), false);
  assert.equal(goesOn(1, t, 13 + 5, 0), false);
  assert.equal(goesOn(1, t, 12, 1), true);
  assert.equal(goesOn(1, t, 11, 1), false);
  assert.equal(goesOn(0, t, 3, 1), true);
  assert.equal(move(1, t, 7, 'home') ?? null, null);
  assert.equal(turn(1, t) ?? null, null);
});

test('the deals can be won by doing what the hint says', () => {
  DEALS.forEach((store) => {
    assert.ok(store.length >= 300);
    assert.equal(new Set(store).size, store.length);
  });
  [0, 0, 0, 1, 1, 1, 2, 2].forEach((kind, i) => {
    const seed = DEALS[kind][(i * 53) % DEALS[kind].length];
    assert.ok(playOn({ ...newGame(kind), seed, table: deal(kind, seed) }) > 0, `${kind} ${seed}`);
  });
});

test('laying down the rest always ends the game', () => {
  let t = {
    down: [[], [], [], [], [], [], []],
    up: [[12, 24, 10, 22], [25, 11, 23, 9], [], [], [], [], []],
    stock: [],
    waste: [],
    homes: [9, 9, 13, 13],
  };
  assert.ok(canFinish(1, t));
  for (let n = 0; n < 60 && !isWon(1, t); n += 1) t = finishStep(1, t);
  assert.ok(isWon(1, t));
});

test('a move can be taken back, and the save keeps what is good and drops what is broken', () => {
  const storage = shelf(),
    game = turnCards(newGame(1, { random: dice(4) }));
  assert.deepEqual(takeBack(game).table, game.past[0]);
  writeCards('family', keepGame(readCards('family', storage), 1, game), storage);
  assert.deepEqual(waiting(readCards('family', storage), 1).table, game.table);
  assert.equal(readCards('amari', storage).games[1], null);
  assert.deepEqual(mendCards(null).games, [null, null, null, null]);
  const broken = structuredClone(readCards('family', storage));
  broken.games[1].table.stock.pop();
  assert.equal(mendCards(broken).games[1], null);
  storage.setItem('family_solitaire_v1', '{oops');
  assert.equal(readCards('family', storage).done[1], 0);
});

test('the cards of the day are the same for everybody and never take the place of his own game', () => {
  const day = '2027-01-02',
    own = newGame(DAILY, { random: dice(2) }),
    daily = newGame(DAILY, { day });
  assert.equal(daily.seed, newGame(DAILY, { day }).seed);
  let save = keepGame(keepGame(mendCards(null), DAILY, own), DAILY, daily);
  assert.equal(waiting(save, DAILY).seed, own.seed);
  assert.equal(waiting(save, DAILY, day).seed, daily.seed);
  save = finishGame(mendCards(structuredClone(save)), { kind: DAILY, secs: 90, day }).save;
  assert.equal(save.day, day);
  assert.equal(waiting(save, DAILY, day), null);
  assert.equal(waiting(save, DAILY).seed, own.seed);
  assert.equal(dayNumber('2027-01-02') - dayNumber('2027-01-01'), 1);
  assert.match(today(), /^\d{4}-\d\d-\d\d$/);
});

test('every card lies on the table, whatever the size of the screen', () => {
  for (const [w, h] of [
    [980, 600],
    [760, 960],
    [740, 900],
    [374, 560],
    [650, 300],
  ])
    KINDS.forEach((rules, kind) => {
      const table = deal(kind, DEALS[kind][0]),
        plan = layCards(kind, table, w, h);
      plan.at.forEach(({ x, y }) => {
        assert.ok(x >= -1 && y >= -8 && x + plan.w <= w + 1 && y + plan.h <= h + 1, `${w}x${h} kind ${kind}`);
      });
    });
});

test('even the longest column stays on the table, and every number can be read', () => {
  const down = [[0, 1, 2, 3, 4, 5], [], [], [], [], [], []],
    up = [Array.from({ length: 13 }, (_, i) => (i % 2 ? 13 : 26) + 12 - i), [], [], [], [], [], []];
  for (const [w, h] of [
    [980, 600],
    [760, 960],
    [374, 560],
    [650, 300],
  ]) {
    const plan = layCards(1, { down, up, stock: [], waste: [], homes: [0, 0, 0, 0] }, w, h),
      ys = up[0].map((card) => plan.at.get(card).y);
    assert.ok(ys.at(-1) + plan.h <= h, `${w}x${h}: ${ys.at(-1) + plan.h}`);
    ys.slice(1).forEach((y, i) => assert.ok(y - ys[i] >= plan.h * 0.2, `${w}x${h}`));
  }
});

test('what the owl says is short and said once', () => {
  assert.equal(new Set(CARD_LINES).size, CARD_LINES.length);
  CARD_LINES.forEach((line) => assert.ok(line.split(' ').length <= 17, line));
});
