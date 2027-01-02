import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ANIMALS_IN } from '../src/data/animalNeeds.js';
import { needAnimals } from '../src/components/games/worldquest/animals.js';
import { questKit } from '../src/components/games/worldquest/questKit.js';
import {
  addStar,
  emptyLands,
  goTo,
  isOpen,
  justOpened,
  keepNow,
  mendLands,
  missionOf,
  readLands,
  writeLands,
} from '../src/components/games/gamestable/landPlan.js';
import {
  freeOf,
  friendMove,
  newRow,
  oldest,
  playRow,
  rowOver,
  rowsOf,
  winAt,
} from '../src/components/games/gamestable/rowRules.js';
import { LANDS, MISSIONS, STARS } from '../src/components/games/gamestable/tableLands.js';
import { buildToy } from '../src/components/games/gamestable/tableToys.js';
import { GRID_SAY, ROW_SAY } from '../src/components/games/gamestable/tableWords.js';
import { GRIDS, clashes, hideSome, makeGrid, makeWrong, wrongPlaces } from '../src/components/games/gamestable/toyGrid.js';

const dice = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const shelf = (start = {}) => {
  const all = new Map(Object.entries(start));
  return { all, getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)) };
};

// Only the ones that the game itself fetches.
await needAnimals(ANIMALS_IN.GamesTable.split(' '));
test('every land has its toys, its friend, its picture and its words', () => {
  const k = questKit({ low: true });
  for (const { id, icon, row, toys, cover } of LANDS) {
    assert.equal(new Set(toys).size, 6, id);
    for (const toy of [...toys, cover, row.rival, ...[row.mine, row.other].filter((one) => one !== 'dino')])
      assert.ok(buildToy(k, toy).children.length, `${id}: ${toy}`);
    assert.notEqual(row.mine, row.other);
    assert.ok(existsSync(`public${icon}`), icon);
    assert.ok(ROW_SAY[id] && GRID_SAY[id], id);
  }
});

test('the rows of every board are right', () => {
  assert.deepEqual(
    LANDS.map(({ row }) => rowsOf(row).length),
    [8, 8, 24, 8, 28],
  );
  for (const { row } of LANDS)
    for (const line of rowsOf(row)) {
      const board = Array(row.size ** 2).fill(0);
      line.forEach((i) => (board[i] = 1));
      assert.equal(rowOver(row, { board, moves: 0 }).who, 1);
      board[line[0]] = 2;
      assert.equal(rowOver(row, { board, moves: 0 }), null, 'one of another kind breaks the row');
    }
});

test('games on every board end, with moves that are allowed, and he can win and lose', () => {
  for (const { id, row } of LANDS)
    for (const level of [0, 1, 2]) {
      const won = [0, 0, 0],
        random = dice(level * 91 + row.size);
      for (let n = 0; n < 60; n += 1) {
        let game = newRow(row, 1 + (n % 2)),
          over = null;
        while (!(over = rowOver(row, game))) {
          const free = freeOf(game),
            he = winAt(row, game, 1) ?? free[Math.floor(random() * free.length)],
            i = game.turn === 2 ? friendMove(row, game, level, random) : he;
          assert.ok(free.includes(i), `${id} ${level}`);
          game = playRow(row, game, i);
          assert.deepEqual(
            [...game.order].sort((a, b) => a - b),
            game.board.flatMap((v, j) => (v ? [j] : [])),
          );
          if (row.keep) for (const who of [1, 2]) assert.ok(game.board.filter((v) => v === who).length <= row.keep);
        }
        won[over.who] += 1;
      }
      if (level === 0) assert.ok(won[1] > won[2], `${id}: the first level is easy ${won}`);
    }
});

test('in the snow the oldest one melts, and it can still not be used at once', () => {
  const { row } = LANDS.find(({ id }) => id === 'snow');
  let game = newRow(row);
  for (const i of [0, 3, 1, 4, 8, 6]) game = playRow(row, game, i);
  assert.equal(oldest(row, game, 1), 0);
  assert.equal(winAt(row, game, 1), null, 'the first of the row would melt away');
  game = playRow(row, game, 5);
  assert.equal(game.board[0], 0);
  assert.equal(game.board.filter((v) => v === 1).length, 3);
});

test('a wrong toy can always be told, and only the wrong ones are wrong', () => {
  GRIDS.forEach((shape, level) => {
    for (let seed = 1; seed < 30; seed += 1) {
      const many = level < 1 ? 1 : level < 3 ? 2 : 3,
        { full, cells } = makeWrong(level, many, dice(seed * 31 + level)),
        bad = wrongPlaces(full, cells);
      assert.equal(bad.length, many, `level ${level}`);
      cells.forEach((toy, i) => {
        const twins = clashes(shape, cells, i, toy).length;
        assert.ok(bad.includes(i) ? twins >= 2 : twins <= 1, `level ${level}, place ${i} has ${twins}`);
      });
      for (const i of bad) {
        const gone = cells.map((v, j) => (j === i ? 0 : v));
        assert.equal(clashes(shape, gone, i, full[i]).length, 0, 'the right one always fits');
      }
    }
    const made = makeGrid(level, dice(level + 3)),
      hid = hideSome(made, 4, dice(5));
    assert.equal(new Set(hid).size, 4);
    hid.forEach((i) => assert.ok(made.cells[i]));
  });
});

test('three stars open the next land, and the missions take turns', () => {
  let save = emptyLands();
  assert.deepEqual(
    LANDS.map((_, i) => isOpen(save.row.stars, i)),
    [true, false, false, false, false],
  );
  const seen = [];
  for (let n = 0; n < STARS; n += 1) {
    seen.push(missionOf(save.grid.stars, 0));
    assert.equal(justOpened(save.grid), null);
    save = addStar(save, 'grid');
  }
  assert.deepEqual(seen, [...MISSIONS]);
  assert.equal(justOpened(save.grid), 1);
  assert.ok(isOpen(save.grid.stars, 1) && !isOpen(save.row.stars, 1), 'each game has its own way');
  assert.equal(justOpened(addStar(save, 'grid').grid), null);
  save = goTo(save, 'grid', 1);
  assert.deepEqual([save.grid.land, save.grid.now], [1, null]);
  // The board that he leaves waits for him, also tomorrow.
  const mine = { ...makeGrid(0, dice(3)), mission: 'fill', hid: [] };
  save = goTo(keepNow(save, 'grid', mine), 'grid', 0);
  assert.equal(save.grid.now, null);
  assert.deepEqual(mendLands(JSON.parse(JSON.stringify(save))).grid.kept[1], mine);
  assert.deepEqual(goTo(save, 'grid', 1).grid.now, mine);
});

test('a game half way is still there tomorrow, and a bad save never breaks it', () => {
  const box = shelf(),
    { row } = LANDS[0];
  let save = keepNow(emptyLands(), 'row', playRow(row, playRow(row, newRow(row), 4), 0));
  save = keepNow(save, 'grid', { ...makeGrid(1, dice(4)), mission: 'fill', hid: [] });
  assert.ok(writeLands('amari', save, box));
  assert.deepEqual(readLands('amari', box), save);
  assert.deepEqual(readLands('askia', box), emptyLands());
  const wrong = makeWrong(2, 2, dice(9)),
    seeking = keepNow(emptyLands(), 'grid', { ...wrong, mission: 'wrong', hid: [] });
  assert.deepEqual(mendLands(seeking), seeking);
  for (const bad of [
    null,
    [],
    'x',
    { v: 2 },
    { v: 1, row: { land: 4, stars: [0, 0, 0, 0, 0] } },
    { v: 1, row: { now: { board: [1, 1, 1, 0, 0, 0, 0, 0, 0], order: [0, 1, 2], turn: 2 } } },
    { v: 1, grid: { now: { ...makeGrid(0), mission: 'dance' } } },
    { v: 1, grid: { now: { level: 0, mission: 'fill', full: [], cells: [] } } },
  ])
    assert.deepEqual(mendLands(bad), emptyLands());
});

test('the pictures of the lands are there without the internet too', () => {
  const sw = readFileSync('public/sw.js', 'utf8'),
    things = sw.match(/const THINGS = '([^']+)'/)[1].split(' ');
  for (const { icon } of LANDS) {
    const thing = icon.match(/things\/(.+)\.webp/)?.[1],
      place = icon.match(/story\/place-(.+)\.webp/)?.[1];
    assert.ok(thing ? things.includes(thing) : new RegExp(`place: '[^']*\\b${place}\\b`).test(sw), icon);
  }
});
