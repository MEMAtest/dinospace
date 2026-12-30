import assert from 'node:assert/strict';
import test from 'node:test';
import { ROWS, dinoMove, emptyRow, places, result, turnOf, winning } from '../src/components/games/gamestable/threeRow.js';
import {
  GRIDS,
  clashes,
  easyGap,
  fits,
  lineOf,
  makeGrid,
  nextGap,
  onlyOne,
  simple,
} from '../src/components/games/gamestable/toyGrid.js';
import {
  emptyTable,
  endGrid,
  endRow,
  gridRange,
  mendTable,
  readTable,
  writeTable,
} from '../src/components/games/gamestable/tablePlan.js';
import { TABLE_LINES } from '../src/components/games/gamestable/tableWords.js';
import { chooseComputerMove } from '../src/data/chessGameAi.js';

const dice = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const shelf = (start = {}) => {
  const all = new Map(Object.entries(start));
  return { all, getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)) };
};

test('three in a row: every line wins, and the dinosaur always makes a move that is allowed', () => {
  for (const line of ROWS) {
    const board = emptyRow();
    line.forEach((i) => (board[i] = 2));
    assert.deepEqual(result(board), { who: 2, line: [...line] });
  }
  for (let seed = 0; seed < 240; seed += 1) {
    const random = dice(seed),
      first = 1 + (seed % 2);
    let board = emptyRow();
    for (let n = 0; !result(board); n += 1) {
      const who = turnOf(board, first),
        free = places(board),
        at = who === 2 ? dinoMove(board, seed % 3, random) : free[Math.floor(random() * free.length)];
      assert.equal(who, n % 2 === 0 ? first : 3 - first);
      assert.ok(free.includes(at));
      board = board.map((v, i) => (i === at ? who : v));
    }
  }
  assert.equal(winning([1, 1, 0, 0, 0, 0, 0, 0, 0], 1), 2);
  assert.equal(dinoMove([2, 2, 0, 1, 1, 0, 0, 0, 0], 2, dice(1)), 2, 'it finishes its own row first');
  assert.equal(dinoMove([1, 1, 0, 2, 0, 0, 0, 0, 0], 2, dice(1)), 2, 'it stops his row');
});

test('every toy puzzle has one answer, and gaps enough', () => {
  GRIDS.forEach((shape, level) => {
    for (let seed = 1; seed < 9; seed += 1) {
      const { full, cells } = makeGrid(level, dice(seed * 77)),
        gaps = cells.filter((v) => !v).length;
      assert.ok(onlyOne(shape, cells), `level ${level}`);
      assert.ok(gaps >= shape.gaps - 3 && gaps <= shape.gaps, `level ${level} has ${gaps}`);
      full.forEach((toy, i) => {
        assert.equal(clashes(shape, full, i, toy).length, 0);
        assert.equal(lineOf(shape, i).length, 2 * (shape.size - 1) + (shape.tall - 1) * (shape.wide - 1));
        if (cells[i]) assert.equal(cells[i], toy);
      });
      let at = nextGap(cells);
      for (let n = 0; n < gaps; n += 1) {
        cells[at] = full[at];
        at = nextGap(cells, at);
      }
      assert.equal(at, null);
    }
  });
});

test('the games grow with him and come back when they were hard', () => {
  let save = emptyTable(false);
  save = endRow(endRow(save, 1, false), 1, false);
  assert.equal(save.row.level, 1);
  save = endRow(endRow(save, 2, false), 2, false);
  assert.equal(save.row.level, 0);
  assert.equal(endRow({ ...save, rival: 'friend' }, 1, false).row.run, save.row.run, 'a game with his brother changes nothing');
  let small = emptyTable(true);
  for (let i = 0; i < 12; i += 1) small = endGrid(small, 0, true);
  assert.equal(small.grid.level, gridRange(true)[1], 'Askia stays with the small grids');
  for (let i = 0; i < 12; i += 1) small = endRow(small, 1, true);
  assert.equal(small.row.level, 1);
  assert.equal(small.row.first, 1);
});

test('a game half way is still there tomorrow, and a bad save never breaks the table', () => {
  const box = shelf(),
    save = emptyTable(false);
  save.grid.now = makeGrid(save.grid.level, dice(5));
  save.row.board = [1, 0, 0, 0, 2, 0, 0, 0, 0];
  save.chess.moves = [
    { from: 'e2', to: 'e4' },
    { from: 'e7', to: 'e5' },
  ];
  save.stars = { rook: 2 };
  assert.ok(writeTable('amari', save, box));
  assert.deepEqual(readTable('amari', false, box), save);
  assert.deepEqual(readTable('askia', true, box), emptyTable(true));
  for (const bad of [
    '',
    'x',
    '{}',
    '[]',
    '{"v":1}',
    '{"v":1,"row":{"board":[1,1,1,1,1,1,1,1,1]},"grid":{"now":{"level":0,"full":[],"cells":[]}},"chess":{"moves":[{"from":"e2","to":"e9"}]}}',
  ])
    assert.deepEqual(readTable('amari', false, shelf({ amari_games_table_v1: bad })), emptyTable(false), bad);
  assert.equal(mendTable({ v: 1, row: { board: [2, 2, 0, 0, 0, 0, 0, 0, 0], first: 1 } }).row.board, null);
});

test('a game of chess from before comes with him, and the old save is only read', () => {
  const old = JSON.stringify({ version: 1, match: { humanColor: 'white', history: [{ from: 'd2', to: 'd4' }], result: null } }),
    box = shelf({ amari_chess_game_v1: old });
  assert.deepEqual(readTable('amari', false, box).chess.moves, [{ from: 'd2', to: 'd4' }]);
  assert.equal(box.all.get('amari_chess_game_v1'), old);
  assert.equal(box.all.size, 1);
});

test('the other side of the chess board can always answer', () => {
  for (const difficulty of ['beginner', 'growing', 'challenge']) {
    const answer = chooseComputerMove({ history: [{ from: 'e2', to: 'e4' }], difficulty, computerColor: 'black', seed: 3 });
    assert.ok(answer.ok);
  }
});

test('the lines are short', () => {
  assert.equal(new Set(TABLE_LINES).size, TABLE_LINES.length);
  TABLE_LINES.forEach((line) => assert.ok(line.split(' ').length <= 16, line));
});

test('no toy puzzle needs a guess', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  GRIDS.forEach((shape, level) => {
    for (let go = 0; go < 40; go += 1) {
      const { cells, full } = makeGrid(level, random);
      assert.ok(simple(shape, cells), `level ${level}`);
      assert.equal(cells.filter((v) => !v).length, shape.gaps, `level ${level}`);
      const at = easyGap(shape, cells);
      assert.deepEqual(fits(shape, cells, at), [full[at] - 1]);
    }
  });
});
