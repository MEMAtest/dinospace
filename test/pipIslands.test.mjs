import assert from 'node:assert/strict';
import test from 'node:test';
import { apart } from '../src/components/games/pip/boxes.js';
import { ROUNDS, nextCard, runCards, runSigns, solve, solveLoop, withCount } from '../src/components/games/pip/pipRules.js';
import {
  EACH,
  ISLES,
  MOST,
  emptyPip,
  endPuzzle,
  ideaOf,
  isOpen,
  keepWork,
  makePuzzle,
  mazePuzzle,
  mendPip,
  newMaze,
  nextIsle,
  paintMaze,
  readPip,
  runs,
  startPuzzle,
  writePip,
} from '../src/components/games/pip/pipPlan.js';

const board = (rows, more = {}) => ({
  w: rows[0].length,
  h: rows.length,
  cells: rows.join(''),
  start: 0,
  dir: 1,
  goal: rows.join('').length - 1,
  battery: null,
  twin: 0,
  ...more,
});
const ends = (z, cards = z.way) =>
  z.kit === 'signs' ? runSigns(z.p, cards).end : runCards(z.p, cards, { loop: z.kit === 'loop' }).end;

test('Pip follows the cards, and falls, bumps or stops where he should', () => {
  const p = board(['..#', '~..', '...']);
  assert.equal(runCards(p, ['right', 'down', 'right', 'down']).end, 'home');
  assert.deepEqual([runCards(p, ['right', 'right']).end, runCards(p, ['right', 'right']).card], ['bonk', 1]);
  assert.equal(runCards(p, ['down']).end, 'splash');
  assert.equal(runCards(p, ['up']).end, 'splash');
  assert.equal(runCards(p, ['right']).end, 'short');
  assert.equal(runCards(p, ['right1', 'down2', 'right1']).end, 'home');
  assert.equal(runCards(p, ['step', 'rt', 'step', 'step', 'lt', 'step']).end, 'home');
  assert.equal(runCards(board(['.~.']), ['hopright']).end, 'home');
  assert.equal(runCards(board(['.#.']), ['hopright']).end, 'bonk');
  assert.equal(runCards(board(['..', '..']), ['right', 'left'], { loop: true }).end, 'round');
  assert.equal(runCards(board(['..', '..']), ['right', 'left'], { loop: true }).list.length, 2 * ROUNDS);
});
test('The battery has to be fetched first', () => {
  const p = board(['...', '...'], { start: 0, goal: 1, battery: 3 });
  assert.equal(runCards(p, ['right']).end, 'short');
  assert.equal(runCards(p, ['down', 'up', 'right']).end, 'home');
  assert.deepEqual(solve(p, 'arrows').length, 3);
});
test('Signs send him round the corner, and he never rolls for ever', () => {
  const p = board(['...', '~~.', '...'], { goal: 6 });
  const right = [
    { c: 2, dir: 2 },
    { c: 8, dir: 3 },
  ];
  assert.equal(runSigns(p, right).end, 'home');
  assert.equal(runSigns(p, [right[0], { c: 8, dir: 1 }]).end, 'splash');
  assert.equal(runSigns(p, [right[0], { c: 8, dir: 0 }]).end, 'round');
});
test('Two robots do the same, and both must arrive', () => {
  const p = board(['..~..', '..~#.'], { goal: 6, twin: 3 });
  assert.equal(runCards(p, ['down', 'right']).end, 'bonk');
  assert.equal(runCards(p, ['right', 'down']).end, 'home');
});

test('Every puzzle can be done, for both boys, on every island, at every level', () => {
  for (const little of [false, true])
    for (let isle = 0; isle < ISLES.length; isle += 1)
      for (let n = 0; n < EACH; n += 1)
        for (let mix = 0; mix < 12; mix += 1)
          for (let seed = 1; seed <= 6; seed += 1) {
            const level = mix % 3,
              round = Math.floor(mix / 3),
              at = `${little ? 'askia' : 'amari'} ${ISLES[isle]} ${n} level ${level} round ${round} seed ${seed}`,
              z = makePuzzle({ isle, n, level, seed, round }, little);
            assert.ok(z, at);
            assert.equal(ends(z), 'home', at);
            assert.notEqual(ends(z, z.kit === 'signs' ? z.signs : z.cards), 'home', `${at} is done before he begins`);
            assert.ok(z.slots <= MOST && z.way.length <= (z.kit === 'signs' ? 4 : z.slots), at);
            assert.ok(z.p.start !== z.p.goal && z.p.battery !== z.p.start && z.p.battery !== z.p.goal, at);
            assert.deepEqual(makePuzzle({ isle, n, level, seed, round }, little), z, `${at} is not the same twice`);
          }
});
test('Each island really needs its new idea', () => {
  const all = (idea) => {
    const isle = ISLES.findIndex((_, i) => ideaOf(i, false) === idea);
    return [0, 1, 2].flatMap((n) => [1, 2, 3, 4, 5, 6].map((seed) => makePuzzle({ isle, n, level: 0, seed }, false)));
  };
  all('fetch').forEach(({ p }) => assert.notEqual(p.battery, null));
  // One other card in one place is enough to mend it.
  all('fix').forEach(({ cards, way }) => assert.equal(cards.filter((card, i) => card !== way[i]).length, 1));
  all('jump').forEach(({ p }) => assert.equal(solve(p, 'arrows'), null));
  all('turns').forEach(({ way }) => assert.ok(way.some((card) => card === 'lt' || card === 'rt')));
  all('loop').forEach(({ p, slots }) => assert.ok(solve(p, 'arrows').length > slots));
  all('count').forEach(({ p, slots }) => assert.ok(solve(p, 'count').length <= slots));
  all('twin').forEach(({ p }) => assert.ok(p.twin > 0));
});
test('Coming back to an island is never the same job again', () => {
  const count = ISLES.findIndex((_, i) => ideaOf(i, false) === 'count'),
    many = [1, 2, 3, 4, 5, 6],
    make = (round, isle = count, little = false) => many.map((seed) => makePuzzle({ isle, n: 1, seed, round }, little));
  make(0).forEach(({ p }) => assert.equal(p.battery, null));
  make(1).forEach(({ p }) => assert.notEqual(p.battery, null));
  make(2).forEach(({ cards }) => assert.ok(cards.length));
  make(1, 0, true).forEach(({ p }) => assert.notEqual(p.battery, null));
});
test('Following the pointing hand always finishes the puzzle', () => {
  for (const little of [false, true])
    for (let isle = 0; isle < ISLES.length; isle += 1)
      for (let seed = 1; seed <= 4; seed += 1) {
        const z = makePuzzle({ isle, n: 2, level: 1, seed }, little);
        if (z.kit === 'signs') continue;
        // Something silly lies there already.
        let cards = z.cards.length
          ? z.cards
          : z.way.slice(0, 2).map(() => (z.kit === 'count' ? 'left5' : z.kit === 'turns' ? 'rt' : 'left'));
        let left = 40;
        for (; left; left -= 1) {
          const help = nextCard(z.p, z.kit, cards, z.slots);
          if (!help) break;
          if (help.take !== undefined) cards = cards.toSpliced(help.take, 1);
          else cards = cards.toSpliced(help.at, 0, help.put);
          assert.ok(cards.length <= z.slots);
        }
        assert.equal(ends(z, cards), 'home', `${ISLES[isle]} seed ${seed}`);
      }
});
test('A strip that goes round begins the way it is asked to', () => {
  const z = makePuzzle({ isle: 6, n: 0, level: 0, seed: 3 }, false);
  assert.deepEqual(solveLoop(z.p, z.slots, z.way.slice(0, 1)), z.way);
  assert.equal(withCount('right2', 4), 'right4');
});

test('Three batteries start a machine, and the next islands open', () => {
  let save = emptyPip();
  assert.equal(nextIsle(save), 0);
  assert.deepEqual(
    [0, 1, 2].map((i) => isOpen(save, i)),
    [true, true, false],
  );
  for (let i = 0; i < EACH; i += 1)
    save = endPuzzle(
      startPuzzle(save, 0, () => 0.3),
      0,
    );
  assert.ok(runs(save, 0));
  assert.equal(nextIsle(save), 1);
  assert.equal(save.level, 1);
  for (let i = 0; i < 2; i += 1)
    save = endPuzzle(
      startPuzzle(save, 1, () => 0.6),
      9,
    );
  assert.equal(save.level, 0);
});
test('What he was doing is still there when he comes back, and broken saves are mended', () => {
  const kept = new Map(),
    storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  let save = startPuzzle(emptyPip(), 0, () => 0.4);
  save = keepWork(save, ['right', 'up'], null);
  writePip('amari', save, storage);
  assert.deepEqual(readPip('amari', false, storage), save);
  kept.set(
    'amari_pip_islands_v1',
    '{"v":1,"won":[3,"x",-2],"level":9,"now":{"isle":0,"n":0,"round":0,"level":0,"seed":5,"cards":["fly"]},"maze":{"cells":"??"}}',
  );
  const mended = readPip('amari', false, storage);
  assert.deepEqual([mended.won[0], mended.won[1], mended.level, mended.now.cards, mended.maze], [3, 0, 0, null, null]);
  kept.set('amari_pip_islands_v1', 'nonsense');
  assert.deepEqual(readPip('amari', false, storage), emptyPip());
  assert.equal(mendPip(null), null);
});
test('His own maze: nothing stands in the sea, and only a maze that can be done is played', () => {
  let maze = newMaze();
  assert.ok(mazePuzzle(maze));
  assert.equal(paintMaze(maze, 'sea', maze.start), maze);
  maze = paintMaze(maze, 'battery', 7);
  assert.equal(maze.battery, 7);
  assert.equal(paintMaze(maze, 'sea', 7).battery, null);
  maze = paintMaze(paintMaze(maze, 'tree', 3), 'tree', 9);
  assert.equal(mazePuzzle(maze), null);
  assert.ok(mazePuzzle(paintMaze(maze, 'tree', 3)));
});
test('islands on the map never share a button, and each keeps most of its own', () => {
  const out = apart([
    { id: 'a', x: 0, y: 0, w: 100, h: 100 },
    { id: 'b', x: 10, y: 80, w: 100, h: 100 },
    { id: 'c', x: 95, y: 10, w: 100, h: 60 },
  ]);
  out.forEach((a, i) => out.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)));
  assert.ok(out.every(({ w, h }) => w > 80 && h > 50));
});
test('ground on ground changes nothing, and a long maze is not for the little one', () => {
  const p = { w: 5, h: 5, cells: '.'.repeat(25), start: 24, dir: 0, goal: 0, battery: null, twin: null };
  assert.equal(paintMaze(p, 'ground', 12), p);
  assert.ok(mazePuzzle(p));
  assert.equal(mazePuzzle(p, true), null);
  assert.ok(mazePuzzle({ ...p, goal: 4 }, true));
});
