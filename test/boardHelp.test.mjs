import { isCross } from '../src/components/games/gamestable/fineRow.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { LANDS } from '../src/components/games/gamestable/tableLands.js';
import { bestRow, freeOf, friendMove, newRow, playRow, rowOver, winAt } from '../src/components/games/gamestable/rowRules.js';
import { emptyLands, keepNow, mendLands } from '../src/components/games/gamestable/landPlan.js';
import { OWL_ROW } from '../src/components/games/gamestable/tableWords.js';
import { freshModes, mendModes, readModes, writeMode } from '../src/components/games/gamestable/playModes.js';

const dice = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const at = (text) => {
  const board = [...text].map(Number);
  return { board, order: board.flatMap((v, i) => (v ? [i] : [])), turn: 1, moves: 0 };
};
test('the owl sees a win, a danger and two ways at once', () => {
  const rules = LANDS[0].row;
  assert.deepEqual(bestRow(rules, at('110220000')), { cell: 2, why: 'win' });
  assert.deepEqual(bestRow(rules, at('100220000')), { cell: 5, why: 'stop' });
  assert.equal(bestRow(rules, newRow(rules)).why, 'middle');
  const two = bestRow(rules, at('200010002')),
    next = playRow(rules, at('120010002'), bestRow(rules, at('120010002')).cell);
  assert.ok(two.cell % 2 === 1, 'with two corners against her she stays at the side');
  assert.equal(freeOf(next).filter((i) => rowOver(rules, playRow(rules, { ...next, turn: 1 }, i))?.who === 1).length, 2);
});
test('who follows the owl never loses in three by three, and seldom elsewhere', () => {
  for (const { id, row } of LANDS)
    for (const level of [0, 1, 2]) {
      const won = [0, 0, 0],
        random = dice(level * 17 + row.size),
        many = row.size === 3 ? 24 : 8;
      for (let n = 0; n < many; n += 1) {
        let game = newRow(row, row.begins ? 1 : 1 + (n % 2)),
          over = null;
        while (!(over = rowOver(row, game))) {
          const { cell, why } = game.turn === 1 ? bestRow(row, game, random) : { cell: friendMove(row, game, level, random), why: 'safe' };
          assert.ok(freeOf(game).includes(cell) && OWL_ROW[why], `${id} ${cell} ${why}`);
          game = playRow(row, game, cell);
        }
        won[over.who] += 1;
      }
      if (row.size === 3 && !row.keep) assert.equal(won[2], 0, `${id} ${level}: ${won}`);
      else if (level < 2) assert.ok(won[1] > won[2], `${id} ${level}: ${won}`);
    }
});
test('the hard one always stops a row', () => {
  const rules = LANDS[0].row,
    game = { ...at('110020000'), turn: 2 };
  assert.equal(friendMove(rules, game, 2), 2);
  assert.equal(winAt(rules, at('110020000'), 1), 2);
});
test('how he likes to play is remembered, and nonsense is not', () => {
  const all = new Map(),
    box = { getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, value) };
  assert.equal(readModes('askia', true, box).chess.who, 'learn');
  assert.deepEqual(writeMode('amari', false, 'grid', { who: 'big', level: 3 }, box), { who: 'big', level: 3, help: true });
  assert.equal(readModes('amari', false, box).grid.who, 'big');
  assert.deepEqual(mendModes({ v: 1, row: { who: 'big', level: 9, help: 1 }, chess: { look: 'gold' } }, false), freshModes(false));
});
test('Tic-Tac-Toe is slate and brass for the big ones and toys for the little ones, and each can choose', () => {
  assert.equal(freshModes(false).row.look, 'classic');
  assert.equal(freshModes(true).row.look, 'toy');
  // What was saved before there were two looks stays as it was.
  const old = { v: 1, row: { who: 'friend', level: 2, help: false } };
  assert.deepEqual(mendModes(old, true).row, { who: 'friend', level: 2, help: false, look: 'toy' });
  assert.equal(mendModes({ v: 1, row: { look: 'classic' } }, true).row.look, 'classic');
});
test('a question that the owl has asked is still there when he comes back', () => {
  const rules = LANDS[0].row,
    was = { board: [1, 0, 0, 2, 2, 0, 0, 0, 0], order: [0, 3, 4], turn: 1, moves: 3 },
    now = playRow(rules, was, 8),
    lands = emptyLands();
  assert.deepEqual(mendLands(keepNow(lands, 'row', { ...now, was })).row.now, { ...now, was });
  assert.deepEqual(mendLands(keepNow(lands, 'row', { ...now, was: { board: 'no' } })).row.now, now);
});
test('in every land his marks are crosses and the other ones are rings, and the other one has a name', () => {
  for (const { row } of LANDS) {
    assert.ok(isCross(row.mine, row.mine) && isCross(`toy-${row.mine}`, row.mine));
    assert.ok(!isCross(row.other, row.mine) && !isCross(`toy-${row.other}`, row.mine));
    assert.ok(row.name);
  }
});
