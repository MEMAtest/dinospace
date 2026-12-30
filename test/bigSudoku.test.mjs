import assert from 'node:assert/strict';
import test from 'node:test';
import { BANK } from '../src/components/games/sudoku/sudokuBank.js';
import { SEES, clashesIn, gradeOf, nextStep, notesFor, solve, takeStep } from '../src/components/games/sudoku/sudokuSolve.js';
import {
  allNotes,
  answerOf,
  clock,
  finishGame,
  followTip,
  isDone,
  keepGame,
  mendBig,
  newGame,
  putNote,
  putNumber,
  readBig,
  shuffled,
  takeBack,
  tipFor,
  writeBig,
} from '../src/components/games/sudoku/sudokuPlan.js';

const dice = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  },
  shelf = () => {
    const all = new Map();
    return { getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, value) };
  };

test('every puzzle has one answer and is as hard as it says, in any dress', () => {
  assert.deepEqual(
    BANK.map((one) => one.length >= 50 && new Set(one).size === one.length),
    [true, true, true, true],
  );
  BANK.forEach((all, level) =>
    all.forEach((text, n) => {
      const cells = shuffled(text, dice(n * 7 + level));
      assert.equal(solve(cells).found, 1);
      assert.equal(gradeOf(cells).rank, level + 1);
      assert.equal(cells.filter(Boolean).length, text.replaceAll('.', '').length);
    }),
  );
});
test('every step that the owl explains is true', () => {
  const kinds = new Set();
  BANK.flat().forEach((text) => {
    let cells = shuffled(text, dice(text.length)),
      notes = notesFor(cells);
    const { first } = solve(cells, 1);
    while (cells.includes(0)) {
      const step = nextStep(cells, notes);
      assert.ok(step.words && step.at.length && step.look.length);
      kinds.add(step.words.replace(/\d/g, ''));
      if (step.put) assert.equal(first[step.put.i], step.put.n, step.words);
      else step.drop.forEach(([i, mask]) => assert.ok(!(mask & (1 << (first[i] - 1))), step.words));
      ({ cells, notes } = takeStep(cells, notes, step));
    }
    assert.deepEqual(cells, first);
  });
  assert.ok(kinds.size > 12, `${kinds.size} kinds of steps`);
});
test('numbers, notes and taking back', () => {
  const start = newGame(1, dice(4)),
    answer = answerOf(start),
    i = start.cells.indexOf(0),
    friend = SEES[i].find((j) => !start.cells[j]);
  let game = putNote(putNote(start, friend, answer[i]), friend, 9);
  assert.equal(putNumber(start, start.cells.findIndex(Boolean), 3, answer), start, 'what was there stays');
  game = putNumber(game, i, answer[i], answer);
  assert.equal(game.cells[i], answer[i]);
  assert.equal(game.notes[friend] & (1 << (answer[i] - 1)), 0, 'the notes tidy themselves');
  assert.equal(game.slips, 0);
  assert.deepEqual(takeBack(takeBack(takeBack(game))).notes, start.notes);
  assert.deepEqual(takeBack(game).cells, start.cells);
  const wrong = putNumber(game, friend, (answer[friend] % 9) + 1, answer);
  assert.equal(wrong.slips, 1);
  assert.deepEqual(tipFor(wrong, answer).at, [friend], 'a wrong number comes first');
  assert.equal(followTip(wrong, tipFor(wrong, answer), answer).cells[friend], 0);
  assert.equal(clashesIn([5, 5, ...Array(79).fill(0)]).size, 2);
  assert.ok(allNotes(start).notes[i] & (1 << (answer[i] - 1)));
});
test('who follows the owl comes to the end, at every level', () => {
  for (const level of [0, 1, 2, 3])
    for (let seed = 0; seed < 6; seed += 1) {
      let game = newGame(level, dice(seed * 5 + level));
      const answer = answerOf(game);
      for (let n = 0; !isDone(game, answer); n += 1) {
        assert.ok(n < 300);
        game = followTip(game, tipFor(game, answer), answer);
      }
      assert.equal(game.slips, 0);
    }
});
test('each level keeps its own game, and a bad save never breaks it', () => {
  const box = shelf(),
    game = putNumber(newGame(2, dice(9)), 0, 1, []),
    save = keepGame(readBig('amari', box), 2, game);
  writeBig('amari', save, box);
  assert.deepEqual(readBig('amari', box).games[2], game);
  assert.equal(readBig('askia', box).games[2], null);
  const { save: after, record } = finishGame(save, { level: 2, secs: 90 });
  assert.deepEqual([after.games[2], after.done, after.best[2], record], [null, [0, 0, 1, 0], 90, false]);
  assert.equal(finishGame(after, { level: 2, secs: 60 }).record, true);
  for (const bad of [null, 5, { v: 1, games: 'no' }, { v: 1, games: [{ given: [1], cells: [] }], best: ['x'] }])
    assert.deepEqual(mendBig(bad).games, [null, null, null, null]);
  assert.deepEqual([clock(5), clock(605), clock(3725)], ['0:05', '10:05', '1:02:05']);
});
