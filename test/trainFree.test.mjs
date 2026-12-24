import assert from 'node:assert/strict';
import test from 'node:test';
import { addPiece, blocks, cellOf, centre, COLS, connect, emptyBoard, erase, isEmpty, lay, lines, neighbour, ON_TRACK, PIECES, pointsAt, put, ROWS, sidesOf, SIZE, THINGS, thingsFor, trace } from '../src/components/little/games/train/freeTrack.js';
import { at, body, carsFor, exitFrom, GAP, mend, newSim, place, placeAnywhere, throwPoints, tick } from '../src/components/little/games/train/freeSim.js';
import { freeKey, newFree, readBoard, readFree, readTrains, writeBoard, writeFree } from '../src/components/little/games/train/freeStore.js';
import { LANDS } from '../src/components/little/games/train/track.js';
import { FREE, TRAIN_LINES } from '../src/components/little/games/train/trainWords.js';

const memory = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const c = cellOf;
// A line drawn through corners, one square at a time.
const route = (...corners) => corners.slice(1).reduce((cells, [row, col]) => {
  let r = Math.floor(cells.at(-1) / COLS), k = cells.at(-1) % COLS;
  while (r !== row || k !== col) { r += Math.sign(row - r); k += Math.sign(col - k); cells.push(c(r, k)); }
  return cells;
}, [c(...corners[0])]);
const draw = (board, ...corners) => lay(board, route(...corners));
const run = (board, sim, seconds, each) => { const all = { toot: 0, stopped: 0 }; for (let i = 0; i < seconds * 20; i += 1) { const h = tick(board, sim, 1 / 20, true); all.toot += h.toot.length; all.stopped += h.stopped.length; each?.(i); } return all; };
const apart = (board, sim) => {
  for (let i = 0; i < sim.trains.length; i += 1) for (let j = i + 1; j < sim.trains.length; j += 1) {
    const other = body(board, sim.trains[j]);
    for (const p of body(board, sim.trains[i])) for (const q of other) if (Math.hypot(p.x - q.x, p.z - q.z) < GAP - 0.2 && Math.abs(p.y - q.y) < 1) return false;
  }
  return true;
};
const scribble = (random) => {
  let board = emptyBoard();
  for (let stroke = 0, strokes = 1 + Math.floor(random() * 6); stroke < strokes; stroke += 1) {
    let cell = Math.floor(random() * SIZE), side = Math.floor(random() * 4);
    for (let i = 0, long = 1 + Math.floor(random() * 16); i < long; i += 1) {
      if (random() < 0.3) side = (side + (random() < 0.5 ? 1 : 3)) % 4;
      const next = neighbour(cell, side);
      if (next < 0) { side = (side + 1) % 4; continue; }
      board = connect(board, cell, next) ?? board;
      cell = next;
    }
  }
  for (let cell = 0; cell < SIZE; cell += 1) if (board.mask[cell] && random() < 0.07) board = put(board, cell, 'station') ?? board;
  return board;
};

test('a finger lays joined track, and branches and crossings appear where lines meet', () => {
  let board = draw(emptyBoard(), [2, 2], [2, 8]);
  assert.deepEqual(sidesOf(board.mask[c(2, 2)]), [1]);
  assert.deepEqual(sidesOf(board.mask[c(2, 5)]), [1, 3]);
  board = draw(board, [2, 4], [5, 4]);
  assert.deepEqual(pointsAt(board.mask[c(2, 4)]), { through: [1, 3], branch: 2 });
  board = draw(board, [0, 6], [4, 6]);
  assert.equal(sidesOf(board.mask[c(2, 6)]).length, 4);
  assert.equal(lines(board).length, 1);
  assert.equal(lines(draw(board, [8, 1], [8, 3])).length, 2);
});

test('a fast or wobbly finger still goes one side step at a time', () => {
  const from = centre(c(1, 1)), to = centre(c(5, 9));
  const cells = trace(c(1, 1), from, to);
  let last = c(1, 1);
  for (const cell of cells) { assert.ok([0, 1, 2, 3].some((side) => neighbour(last, side) === cell), `${last} -> ${cell}`); last = cell; }
  assert.equal(last, c(5, 9));
  // Running along the edge between two rows does not zigzag.
  const edge = { x: centre(c(3, 2)).x, z: centre(c(3, 2)).z + 0.96 };
  assert.deepEqual(trace(c(3, 2), edge, { x: edge.x + 6, z: edge.z + 0.1 }), [c(3, 3), c(3, 4), c(3, 5)]);
});

test('rubbing out takes the joins with it, and things block track but roads do not', () => {
  const board = draw(emptyBoard(), [2, 2], [2, 6]);
  const gap = erase(board, c(2, 4));
  assert.equal(gap.mask[c(2, 4)], 0);
  assert.equal(lines(gap).length, 2);
  assert.ok(isEmpty(erase(erase(gap, c(2, 3)), c(2, 5)) && erase(erase(erase(erase(gap, c(2, 2)), c(2, 3)), c(2, 5)), c(2, 6))));
  const house = put(emptyBoard(), c(4, 4), 'house');
  assert.ok(blocks('house'));
  assert.equal(connect(house, c(4, 3), c(4, 4)), null);
  const road = put(emptyBoard(), c(4, 4), 'road');
  assert.equal(connect(road, c(4, 3), c(4, 4)).things[c(4, 4)], 'road');
  assert.equal(put(board, c(2, 3), 'house'), null);
});

test('stations, bridges and tunnels go on the track and never grow points', () => {
  const board = draw(emptyBoard(), [2, 2], [2, 8]);
  for (const kind of ['station', 'bridge', 'tunnel']) assert.equal(put(board, c(2, 5), kind).things[c(2, 5)], kind);
  assert.equal(put(board, c(3, 5), 'station').things[c(2, 5)], 'station', 'beside the line counts');
  assert.equal(put(emptyBoard(), c(2, 5), 'bridge'), null);
  assert.equal(put(board, c(2, 2), 'tunnel'), null, 'not on a dead end');
  assert.equal(connect(put(board, c(2, 5), 'bridge'), c(3, 5), c(2, 5)), null);
});

test('every ready-made piece fits in free space and carries a train', () => {
  let board = emptyBoard();
  const sim = newSim();
  PIECES.forEach((piece, i) => {
    const made = addPiece(board, piece);
    assert.ok(made, piece.id);
    board = made.board;
    assert.ok(place(board, sim, i, made.cells[Math.floor(made.cells.length / 2)]), piece.id);
  });
  assert.equal(lines(board).length, 3);
  assert.equal(lines(board).flat().filter((cell) => sidesOf(board.mask[cell]).length === 4).length, 1, 'the figure of eight crosses itself');
  run(board, sim, 30);
  assert.ok(apart(board, sim));
});

test('ready-made pieces bring the things of the land they are in', () => {
  for (const [land, things] of Object.entries(THINGS)) {
    const found = PIECES.reduce((board, piece) => addPiece(board, piece, land).board, emptyBoard()).things;
    assert.equal(Object.keys(found).length, 13, land);
    assert.ok(Object.values(found).every((kind) => things.includes(kind) || ON_TRACK.includes(kind)), land);
  }
});

test('a train turns back at a dead end, even on two squares', () => {
  for (const long of [1, 2, 9]) {
    const board = draw(emptyBoard(), [4, 2], [4, 2 + long]), sim = newSim();
    const train = placeAnywhere(board, sim, 0);
    assert.ok(train, `${long + 1} squares`);
    let low = Infinity, high = -Infinity;
    run(board, sim, 40, () => { const x = at(board, train, train.s).x; low = Math.min(low, x); high = Math.max(high, x); assert.ok(x > centre(c(4, 2)).x - 0.4 && x < centre(c(4, 2 + long)).x + 0.4); });
    assert.ok(high - low > 0.5, `moved on ${long + 1} squares`);
  }
});

test('points send a train the way they are set, and unset points take turns', () => {
  const board = draw(draw(emptyBoard(), [2, 2], [2, 10]), [2, 6], [6, 6]), sim = newSim();
  assert.equal(exitFrom(board, sim, c(2, 6), 3), 1);
  throwPoints(sim, c(2, 6));
  assert.equal(exitFrom(board, sim, c(2, 6), 3), 2);
  const seen = new Set(), train = placeAnywhere(board, sim, 0);
  delete sim.pinned[c(2, 6)];
  run(board, sim, 120, () => seen.add(at(board, train, train.s).cell));
  for (const cell of [c(2, 2), c(2, 10), c(6, 6)]) assert.ok(seen.has(cell), `reaches ${cell}`);
});

test('a train goes straight over a crossing', () => {
  const board = draw(draw(emptyBoard(), [4, 1], [4, 9]), [1, 5], [8, 5]), sim = newSim();
  const train = place(board, sim, 0, c(4, 2));
  assert.ok(train);
  run(board, sim, 60, () => { const p = at(board, train, train.s); assert.ok(Math.abs(p.z - centre(c(4, 0)).z) < 1e-6, 'stays on its own line'); });
});

test('a train waits a moment at a station, then goes on', () => {
  const board = put(draw(emptyBoard(), [4, 1], [4, 11]), c(4, 6), 'station'), sim = newSim();
  const train = place(board, sim, 0, c(4, 2));
  let still = 0, longest = 0;
  const happened = run(board, sim, 30, () => { if (train.v === 0 && at(board, train, train.s).cell === c(4, 6)) { still += 1; longest = Math.max(longest, still); } else still = 0; });
  assert.ok(happened.stopped >= 2);
  assert.ok(longest > 20 && longest < 60, `${longest}`);
});

test('two trains meeting head on both turn back, and never overlap', () => {
  const board = draw(emptyBoard(), [4, 0], [4, 13]), sim = newSim();
  assert.ok(place(board, sim, 0, c(4, 2), 1));
  assert.ok(place(board, sim, 1, c(4, 11), 3));
  const happened = run(board, sim, 60, () => assert.ok(apart(board, sim)));
  assert.ok(happened.toot >= 2);
});

test('any scribble with any number of trains keeps running and never overlaps', () => {
  const random = dice(2024);
  for (let go = 0; go < 160; go += 1) {
    const board = scribble(random), sim = newSim();
    for (let colour = 0, want = 1 + Math.floor(random() * 4); colour < want; colour += 1) placeAnywhere(board, sim, colour);
    const far = new Map(), last = new Map();
    run(board, sim, 80, (i) => {
      for (const train of sim.trains) {
        const p = at(board, train, train.s), q = last.get(train.colour);
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
        if (i > 500 && q) far.set(train.colour, (far.get(train.colour) ?? 0) + Math.hypot(p.x - q.x, p.z - q.z));
        last.set(train.colour, p);
      }
      if (i % 10 === 0) assert.ok(apart(board, sim), `scribble ${go}`);
    });
    for (const train of sim.trains) assert.ok(far.get(train.colour) > 1, `scribble ${go}: train ${train.colour} is stuck`);
  }
});

test('rubbing out under running trains never strands or loses one', () => {
  const random = dice(77);
  for (let go = 0; go < 60; go += 1) {
    let board = scribble(random);
    const sim = newSim();
    for (let colour = 0; colour < 4; colour += 1) placeAnywhere(board, sim, colour);
    for (let step = 0; step < 30; step += 1) {
      run(board, sim, 1);
      const laid = board.mask.map((mask, i) => (mask ? i : -1)).filter((i) => i >= 0);
      if (!laid.length) break;
      board = erase(board, laid[Math.floor(random() * laid.length)]);
      const before = sim.trains.map((train) => train.colour).sort();
      const lost = mend(board, sim);
      assert.deepEqual([...sim.trains.map((train) => train.colour), ...lost].sort(), before);
      for (const train of sim.trains) for (const part of train.legs) assert.ok(board.mask[part.cell], 'on real track');
      assert.ok(apart(board, sim));
    }
  }
});

test('short lines take short trains', () => {
  assert.deepEqual([2, 4, 5, 7, 40].map(carsFor), [0, 0, 1, 2, 2]);
  assert.equal(place(emptyBoard(), newSim(), 0, 5), null);
});

test('each land is saved on its own and read back as it was', () => {
  const store = memory();
  let board = put(draw(emptyBoard(), [2, 2], [2, 8], [5, 8]), c(2, 5), 'station');
  board = put(board, c(7, 7), 'tower');
  const trains = [{ colour: 1, cell: c(2, 3), side: 1 }];
  writeFree('askia', { ...newFree(), night: true, last: { mode: 'own', land: 'city' }, lands: { city: writeBoard(board, trains) } }, store);
  const back = readFree('askia', store);
  assert.equal(back.night, true);
  assert.deepEqual(back.last, { mode: 'own', land: 'city' });
  assert.deepEqual(readBoard(back.lands.city, 'city'), board);
  assert.deepEqual(readTrains(back.lands.city), trains);
  assert.equal(freeKey('amari'), 'amari_train_own_v1');
});

test('damaged saves are repaired or left out, never trusted', () => {
  const store = memory();
  for (const bad of ['nonsense', 'null', '[]', '{"version":2}', '{"version":1,"lands":7,"last":{"mode":"x"}}']) {
    store.setItem(freeKey('amari'), bad);
    assert.deepEqual(readFree('amari', store), newFree(), bad);
  }
  const random = dice(5);
  for (let go = 0; go < 200; go += 1) {
    const track = Array.from({ length: SIZE }, () => '0123456789abcdef'[Math.floor(random() * 16)]).join('');
    const things = { 3: 'station', 4: 'bridge', 9: 'volcano', 20: 'tower', '-1': 'house', 999: 'house', abc: 'shop', 30: 7 };
    const trains = [{ colour: 0, cell: 3, side: 1 }, { colour: 0, cell: 4, side: 1 }, { colour: 9, cell: 3, side: 1 }, { colour: 2, cell: 1e9, side: 0 }, null];
    const board = readBoard({ track, things }, 'city');
    for (let cell = 0; cell < SIZE; cell += 1) for (const side of sidesOf(board.mask[cell])) assert.ok(sidesOf(board.mask[neighbour(cell, side)]).includes((side + 2) % 4));
    for (const kind of Object.values(board.things)) assert.ok(thingsFor('city').includes(kind));
    assert.equal(readTrains({ trains }).length, 1);
    const sim = newSim();
    placeAnywhere(board, sim, 0);
    run(board, sim, 3);
  }
  assert.deepEqual(readBoard({ track: 'f'.repeat(3) }, 'city'), emptyBoard());
  assert.equal(ROWS * COLS, SIZE);
});

test('every land offers about ten things, and the new lines are short and registered', () => {
  for (const { id } of LANDS) assert.ok(thingsFor(id).length >= 9 && thingsFor(id).length <= 10, id);
  const lines = Object.values(FREE);
  assert.ok(lines.length <= 14);
  for (const line of lines) { assert.ok(line.length <= 60, line); assert.ok(TRAIN_LINES.includes(line)); }
});
