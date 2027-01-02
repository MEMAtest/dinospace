import assert from 'node:assert/strict';
import test from 'node:test';
import { apart } from '../src/components/games/pip/boxes.js';
import { simulate } from '../src/components/games/pip/cadetRun.js';
import {
  EACH,
  emptyPip,
  mazePuzzle,
  mendPip,
  newMaze,
  nextIsle,
  paintMaze,
  readPip,
  runs,
  writePip,
} from '../src/components/games/pip/pipPlan.js';

const memory = () => {
  const kept = new Map();
  return { kept, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
};

test('what a boy had done on the islands is all still there: machines, hat and maze', () => {
  const storage = memory();
  // As the game before this one wrote it, with a puzzle half done.
  storage.kept.set(
    'amari_pip_islands_v1',
    JSON.stringify({
      v: 1,
      won: [4, 3, 2, 0, 0, 0, 0, 0],
      level: 1,
      run: 2,
      games: 9,
      now: { isle: 2, n: 2, round: 0, level: 1, seed: 5, cards: ['right'], signs: null },
      maze: paintMaze(newMaze(), 'tree', 7),
      mazeOk: true,
      hat: 2,
    }),
  );
  const save = readPip('amari', storage);
  assert.deepEqual(save.won, [4, 3, 2, 0, 0, 0, 0, 0]);
  assert.equal(save.hat, 2);
  assert.equal(save.mazeOk, true);
  assert.equal(save.maze.cells[7], '#');
  assert.deepEqual([runs(save, 0), runs(save, 2), nextIsle(save)], [true, false, 2]);
  writePip('amari', save, storage);
  assert.deepEqual(readPip('amari', storage), save);
});
test('broken saves are mended', () => {
  const storage = memory();
  storage.kept.set('amari_pip_islands_v1', `{"v":1,"won":[${EACH},"x",-2],"hat":5,"maze":{"cells":"??"}}`);
  const mended = readPip('amari', storage);
  assert.deepEqual([mended.won[0], mended.won[1], mended.hat, mended.maze, mended.mazeOk], [3, 0, 0, null, false]);
  storage.kept.set('amari_pip_islands_v1', 'nonsense');
  assert.deepEqual(readPip('amari', storage), emptyPip());
  assert.equal(mendPip(null), null);
});
test('his own maze: nothing stands in the sea, and only a maze that can be done is played', () => {
  let maze = newMaze();
  assert.ok(mazePuzzle(maze));
  assert.equal(paintMaze(maze, 'sea', maze.start), maze);
  maze = paintMaze(maze, 'battery', 7);
  assert.equal(maze.battery, 7);
  const made = mazePuzzle(maze);
  assert.equal(simulate(made.board, made.way).end, 'home');
  assert.equal(made.board.gem, 7);
  assert.equal(paintMaze(maze, 'sea', 7).battery, null);
  maze = paintMaze(paintMaze(maze, 'tree', 3), 'tree', 9);
  assert.equal(mazePuzzle(maze), null);
  assert.ok(mazePuzzle(paintMaze(maze, 'tree', 3)));
});
test('ground on ground changes nothing, and a long maze is not for the little one', () => {
  const p = { w: 5, h: 5, cells: '.'.repeat(25), start: 24, dir: 0, goal: 0, battery: null, twin: null };
  assert.equal(paintMaze(p, 'ground', 12), p);
  assert.ok(mazePuzzle(p));
  assert.equal(mazePuzzle(p, true), null);
  assert.ok(mazePuzzle({ ...p, goal: 4 }, true));
});
test('islands on the map never share a button, and each keeps most of its own', () => {
  const out = apart([
    { id: 'a', x: 0, y: 0, w: 100, h: 100 },
    { id: 'b', x: 10, y: 80, w: 100, h: 100 },
    { id: 'c', x: 95, y: 10, w: 100, h: 60 },
  ]);
  out.forEach((a, i) =>
    out.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)),
  );
  assert.ok(out.every(({ w, h }) => w > 80 && h > 50));
});
